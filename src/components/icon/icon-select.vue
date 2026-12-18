<script lang="ts" setup>
import type { CSSProperties } from 'vue'
import type { TabsPaneContext } from 'element-plus'
import type { IconSet, OnlineIconSet } from './data'

import { onClickOutside } from '@vueuse/core'

import { useConfigGlobal } from '@/hooks/web/useConfigGlobal'
import { isOfflineIcon } from '@/plugins/svg-icon'
import { useAppStoreWithOut } from '@/store/modules/app'

import { fetchOnlineIconSet, ICON_SETS } from './data'

defineOptions({ name: 'IconSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: string // 完整图标名，如 ep:edit；也可手动输入其它 Iconify 图标或 svg-icon:xxx
    clearable?: boolean // 可清空；开启时再次点击已选中的图标也视为清空
    placeholder?: string
    pageSize?: number // 每页图标数
    prefix?: string // 追加在本地图标集之后的在线图标集，如 carbon；与本地图标集重复时不追加
    autoFetchApi?: boolean // 是否通过 Iconify API 加载 prefix 图标集；离线图标模式下始终不加载
  }>(),
  {
    modelValue: undefined,
    clearable: false,
    placeholder: '请选择图标',
    pageSize: 96,
    prefix: 'ant-design',
    autoFetchApi: true
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: string]
  change: [value: string]
}>()

const POPPER_CLASS = 'icon-select-popper' // 弹层挂在 body 下，点击外部关闭时按该类名排除弹层内部
const PLACEHOLDER_ICON = 'ep:grid' // 未选择时的占位预览，不代表绑定值

const selectorRef = ref<HTMLElement>()
const visible = ref(false)
const inputValue = computed({
  get: () => props.modelValue,
  set: (value) => updateValue(value ?? '')
}) // 输入框手动输入、清空时同步绑定值
const previewIcon = computed(() => props.modelValue || PLACEHOLDER_ICON)
const currentPrefix = ref(ICON_SETS[0].prefix) // 当前浏览的图标集
const currentPage = ref(1)
const keyword = ref('')

const onlinePrefix = computed(() => {
  const { prefix, autoFetchApi } = props
  if (isOfflineIcon || !autoFetchApi || !prefix) {
    return
  }
  return ICON_SETS.some((set) => set.prefix === prefix) ? undefined : prefix
}) // 启用的在线图标集前缀
const onlineIconSet = ref<OnlineIconSet>()
const onlineLoading = ref(false)
const onlineError = ref(false) // 在线图标集加载失败，再次切到该分类或重新打开时重试
const iconSets = computed<IconSet[]>(() => {
  const prefix = onlinePrefix.value
  if (!prefix) {
    return ICON_SETS
  }
  const online = onlineIconSet.value
  return [
    ...ICON_SETS,
    { label: `${online?.title ?? prefix}（在线）`, prefix, icons: online?.icons ?? [] }
  ]
}) // 本地图标集在前，在线图标集在后

const filterIconList = computed<string[]>(() => {
  const value = keyword.value.trim().toLowerCase()
  const icons = iconSets.value.find((set) => set.prefix === currentPrefix.value)?.icons ?? []
  return value ? icons.filter((icon) => icon.includes(value)) : icons
}) // 当前图标集按关键字过滤后的完整图标名，关键字可带前缀
const emptyText = computed(() => {
  if (currentPrefix.value === onlinePrefix.value) {
    if (onlineLoading.value) {
      return '正在加载在线图标…'
    }
    if (onlineError.value) {
      return '在线图标加载失败，可切换其它分类或手动输入'
    }
  }
  return '暂无图标'
})
const pageList = computed(() => {
  const start = props.pageSize * (currentPage.value - 1)
  return filterIconList.value.slice(start, start + props.pageSize)
})

const { configGlobal } = useConfigGlobal()

const iconSize = computed(() => {
  const size = configGlobal?.size ?? useAppStoreWithOut().getCurrentSize
  return size === 'small'
    ? 'var(--el-component-size-small)'
    : size === 'large'
      ? 'var(--el-component-size-large)'
      : 'var(--el-component-size)'
}) // 预览框与单元格尺寸跟随全局组件尺寸：优先 ConfigGlobal 注入，其次 app store，默认 default
const iconWrapStyle = computed<CSSProperties>(() => ({
  width: iconSize.value,
  height: iconSize.value
}))
const iconCellStyle = computed<CSSProperties>(() => ({
  width: iconSize.value,
  height: iconSize.value,
  boxSizing: 'border-box'
})) // border-box：1px 边框计入宽高，small 下单元格不被撑大

/** 获得图标单元格的选中样式 */
function getIconItemStyle(icon: string): CSSProperties | undefined {
  if (icon !== props.modelValue) {
    return
  }
  return {
    borderColor: 'var(--el-color-primary)',
    color: 'var(--el-color-primary)'
  }
}

/** 更新绑定值，值变化时触发 change */
function updateValue(value: string) {
  const changed = value !== (props.modelValue ?? '')
  emit('update:modelValue', value)
  if (changed) {
    emit('change', value)
  }
}

/** 切换图标集；只切换展示的图标，不修改绑定值 */
function handleTabClick(pane: TabsPaneContext) {
  currentPage.value = 1
  currentPrefix.value = String(pane.paneName)
}

/** 选择图标 */
function handleSelect(icon: string) {
  // 开启 clearable 时，再次点击已选中的图标视为清空
  updateValue(props.clearable && icon === props.modelValue ? '' : icon)
  visible.value = false
}

/** 切换页码 */
function handlePageChange(page: number) {
  currentPage.value = page
}

/** 解析绑定值所属的图标集，前缀不属于可浏览的图标集时返回 undefined */
function getSelectedPrefix() {
  const prefix = props.modelValue?.split(':')[0]
  return iconSets.value.some((set) => set.prefix === prefix) ? prefix : undefined
}

/** 加载在线图标集；成功后若选中图标属于该图标集，定位到其所在页 */
async function loadOnlineIconSet() {
  const prefix = onlinePrefix.value
  if (!prefix || onlineIconSet.value || onlineLoading.value) {
    return
  }
  onlineLoading.value = true
  onlineError.value = false
  try {
    const iconSet = await fetchOnlineIconSet(prefix)
    // 请求期间 prefix 已变化时丢弃结果
    if (prefix !== onlinePrefix.value) {
      return
    }
    onlineIconSet.value = iconSet
    if (currentPrefix.value === prefix && !keyword.value.trim()) {
      currentPage.value = getIconPage(props.modelValue)
    }
  } catch (error) {
    onlineError.value = true
    console.warn(error)
  } finally {
    onlineLoading.value = false
  }
}

/** 计算图标在当前过滤后列表中的页码，不存在时为第 1 页 */
function getIconPage(icon?: string) {
  const index = icon ? filterIconList.value.indexOf(icon) : -1
  return index >= 0 ? Math.floor(index / props.pageSize) + 1 : 1
}

/**
 * 定位到绑定图标所属图标集及所在页；空值或其它前缀时保持当前浏览位置
 *
 * 页码按当前搜索过滤后的列表计算，选中图标不在过滤结果中时回到第 1 页
 */
function locateSelected() {
  const prefix = getSelectedPrefix()
  if (!prefix) {
    return
  }
  currentPrefix.value = prefix
  currentPage.value = getIconPage(props.modelValue)
}

onClickOutside(selectorRef, () => (visible.value = false), { ignore: [`.${POPPER_CLASS}`] })

/** 绑定值变化（含编辑回显）时定位 */
watch(() => props.modelValue, locateSelected, { immediate: true })
/** 每次打开弹层时重新定位，浏览其它图标集或页后未选择而关闭，再次打开仍回到选中图标 */
watch(visible, (value) => {
  if (value) {
    locateSelected()
  }
})
/** 搜索时回到第 1 页；清空搜索时，若选中图标属于当前图标集，则回到其所在页 */
watch(keyword, (value) => {
  const selected = !value.trim() && getSelectedPrefix() === currentPrefix.value
  currentPage.value = selected ? getIconPage(props.modelValue) : 1
})
/** 在线图标集变化时清空已加载的结果，回到第一个本地图标集 */
watch(onlinePrefix, () => {
  onlineIconSet.value = undefined
  onlineError.value = false
  if (!iconSets.value.some((set) => set.prefix === currentPrefix.value)) {
    currentPrefix.value = ICON_SETS[0].prefix
  }
})
/** 弹层打开且浏览在线图标集时才请求，未打开弹层不产生网络请求 */
watch([visible, currentPrefix], ([value, prefix]) => {
  if (value && prefix === onlinePrefix.value) {
    loadOnlineIconSet()
  }
})
</script>

<template>
  <div ref="selectorRef" class="selector">
    <ElInput
      v-model="inputValue"
      :clearable="props.clearable"
      :placeholder="props.placeholder"
      @click="visible = !visible"
      @clear="visible = false"
    >
      <template #append>
        <ElPopover
          :persistent="false"
          :popper-class="POPPER_CLASS"
          :popper-options="{
            placement: 'auto'
          }"
          :visible="visible"
          :width="355"
          trigger="click"
        >
          <template #reference>
            <div
              :style="iconWrapStyle"
              :class="{ 'text-[var(--el-text-color-placeholder)]': !props.modelValue }"
              class="flex cursor-pointer items-center justify-center"
              @click="visible = !visible"
            >
              <Icon :icon="previewIcon" />
            </div>
          </template>

          <ElInput v-model="keyword" class="p-2" clearable placeholder="搜索图标" />
          <ElDivider border-style="dashed" />

          <ElTabs v-model="currentPrefix" @tab-click="handleTabClick">
            <ElTabPane
              v-for="set in iconSets"
              :key="set.prefix"
              :label="set.label"
              :name="set.prefix"
            >
              <!-- 各 tab 共用同一份分页数据，只渲染当前 tab，避免重复渲染图标 -->
              <template v-if="set.prefix === currentPrefix">
                <ElDivider border-style="dashed" class="tab-divider" />
                <ElScrollbar
                  v-loading="onlineLoading && set.prefix === onlinePrefix"
                  height="220px"
                >
                  <ul v-if="pageList.length" class="ml-2 flex flex-wrap">
                    <li
                      v-for="icon in pageList"
                      :key="icon"
                      :style="[iconCellStyle, getIconItemStyle(icon)]"
                      :title="icon"
                      class="mr-2 mt-1 flex cursor-pointer items-center justify-center border border-solid hover:scale-x-105 hover:border-[var(--el-color-primary)] hover:text-[var(--el-color-primary)] hover:transition-all hover:duration-400 hover:ease-[ease]"
                      @click="handleSelect(icon)"
                    >
                      <Icon :icon="icon" />
                    </li>
                  </ul>
                  <ElEmpty v-else :image-size="60" :description="emptyText" />
                </ElScrollbar>
              </template>
            </ElTabPane>
          </ElTabs>
          <ElDivider border-style="dashed" />

          <ElPagination
            :current-page="currentPage"
            :page-size="props.pageSize"
            :total="filterIconList.length"
            background
            class="h-10 flex items-center justify-center"
            layout="prev, pager, next"
            size="small"
            @current-change="handlePageChange"
          />
        </ElPopover>
      </template>
    </ElInput>
  </div>
</template>

<style lang="scss" scoped>
.el-divider--horizontal {
  margin: 1px auto !important;
}

.tab-divider.el-divider--horizontal {
  margin: 0 !important;
}

:deep(.el-tabs__nav-next) {
  font-size: 15px;
  line-height: 32px;
  box-shadow: -5px 0 5px -6px #ccc;
}

:deep(.el-tabs__nav-prev) {
  font-size: 15px;
  line-height: 32px;
  box-shadow: 5px 0 5px -6px #ccc;
}

:deep(.el-input-group__append) {
  padding: 0;
}

:deep(.el-tabs__item) {
  height: 30px;
  font-size: 12px;
  font-weight: normal;
  line-height: 30px;
}

:deep(.el-tabs__header),
:deep(.el-tabs__nav-wrap) {
  position: static;
  margin: 0;
}
</style>
