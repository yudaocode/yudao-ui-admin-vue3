<script lang="ts" setup>
import { CSSProperties } from 'vue'
import { cloneDeep } from 'lodash-es'
import { IconJson } from '@/components/icon/data'
import { useConfigGlobal } from '@/hooks/web/useConfigGlobal'
import { useAppStoreWithOut } from '@/store/modules/app'

defineOptions({ name: 'IconSelect' })

type ParameterCSSProperties = (item?: string) => CSSProperties | undefined

const props = defineProps({
  modelValue: {
    require: false,
    type: String
  },
  clearable: {
    require: false,
    type: Boolean
  }
})
const emit = defineEmits<{ (e: 'update:modelValue', v: string) }>()

const visible = ref(false)
const inputValue = computed({
  get: () => props.modelValue,
  set: (val) => emit('update:modelValue', val ?? '')
}) // 输入框手动输入时经 emit 同步绑定值
const iconList = ref(IconJson)
const previewIcon = computed(() => props.modelValue || 'ep:add-location') // 未选择时预览默认图标
const currentActiveType = ref('ep:')
const copyIconList = cloneDeep(iconList.value) // 深拷贝图标数据，前端做搜索

const pageSize = ref(96)
const currentPage = ref(1)
const filterValue = ref('') // 搜索关键字

const tabsList = [
  {
    label: 'Element Plus',
    name: 'ep:'
  },
  {
    label: 'Font Awesome 4',
    name: 'fa:'
  },
  {
    label: 'Font Awesome 5 Solid',
    name: 'fa-solid:'
  }
]

const filterIconList = computed<string[]>(() => {
  const keyword = filterValue.value.trim().toLowerCase()
  return (copyIconList[currentActiveType.value] ?? []).filter((v) => v.includes(keyword))
}) // 当前分类下按搜索条件过滤后的图标
const pageList = computed(() => {
  const start = pageSize.value * (currentPage.value - 1)
  return filterIconList.value.slice(start, start + pageSize.value)
})
const iconCount = computed(() => filterIconList.value.length) // 用过滤后的数量，避免搜索后出现空白页

const { configGlobal } = useConfigGlobal()

const iconSize = computed(() => {
  const size = configGlobal?.size ?? useAppStoreWithOut().getCurrentSize
  return size === 'small'
    ? 'var(--el-component-size-small)'
    : size === 'large'
      ? 'var(--el-component-size-large)'
      : 'var(--el-component-size)'
}) // 预览框与单元格尺寸跟随全局组件尺寸：优先 ConfigGlobal 注入，其次 app store，默认 default

const iconWrapStyle = computed((): CSSProperties => {
  return {
    width: iconSize.value,
    height: iconSize.value
  }
})

const iconCellStyle = computed((): CSSProperties => {
  return {
    width: iconSize.value,
    height: iconSize.value,
    boxSizing: 'border-box'
  }
}) // border-box：1px 边框计入宽高，small 下单元格不被撑大

const iconItemStyle = computed((): ParameterCSSProperties => {
  return (item) => {
    if (inputValue.value === currentActiveType.value + item) {
      return {
        borderColor: 'var(--el-color-primary)',
        color: 'var(--el-color-primary)'
      }
    }
  }
})

/** 切换分类；只切换展示的图标，不修改绑定值 */
function handleClick({ props }) {
  currentPage.value = 1
  currentActiveType.value = props.name
}

/** 选择图标 */
function onChangeIcon(item) {
  const icon = currentActiveType.value + item
  // 开启 clearable 时，再次点击已选中的图标视为清空
  emit('update:modelValue', props.clearable && icon === props.modelValue ? '' : icon)
  visible.value = false
}

/** 切换页码 */
function onCurrentChange(page) {
  currentPage.value = page
}

/** 清空图标 */
function clearIcon() {
  emit('update:modelValue', '')
  visible.value = false
}

/** 解析绑定值的分类及图标名，前缀不属于已知分类时返回 undefined */
function parseModelValue() {
  const index = props.modelValue ? props.modelValue.indexOf(':') : -1
  if (index < 0) {
    return
  }
  const type = props.modelValue!.substring(0, index + 1)
  if (!tabsList.some((tab) => tab.name === type)) {
    return
  }
  return { type, name: props.modelValue!.substring(index + 1) }
}

/** 计算图标在当前过滤后列表中的页码，不存在时为第 1 页 */
function getIconPage(name: string) {
  const iconIndex = filterIconList.value.indexOf(name)
  return iconIndex >= 0 ? Math.floor(iconIndex / pageSize.value) + 1 : 1
}

/**
 * 定位到绑定图标所属分类及所在页；空值或未知前缀时保持当前浏览位置
 *
 * 页码按当前搜索过滤后的列表计算，选中图标不在过滤结果中时回到第 1 页
 */
function locateSelected() {
  const selected = parseModelValue()
  if (!selected) {
    return
  }
  currentActiveType.value = selected.type
  currentPage.value = getIconPage(selected.name)
}

// 绑定值变化（含编辑回显）时定位
watch(
  () => {
    return props.modelValue
  },
  () => {
    locateSelected()
  },
  { immediate: true }
)
// 每次打开弹层时重新定位，浏览其它分类/页后未选择而关闭，再次打开仍回到选中图标
watch(visible, (value) => {
  if (value) {
    locateSelected()
  }
})
// 搜索时回到第 1 页；清空搜索时，若选中图标属于当前分类，则回到其所在页
watch(
  () => {
    return filterValue.value
  },
  (value) => {
    const selected = value.trim() ? undefined : parseModelValue()
    currentPage.value = selected?.type === currentActiveType.value ? getIconPage(selected.name) : 1
  }
)
</script>

<template>
  <div class="selector">
    <ElInput
      v-model="inputValue"
      @click="visible = !visible"
      :clearable="props.clearable"
      @clear="clearIcon"
    >
      <template #append>
        <ElPopover
          :persistent="false"
          :popper-options="{
            placement: 'auto'
          }"
          :visible="visible"
          :width="355"
          popper-class="pure-popper"
          trigger="click"
        >
          <template #reference>
            <div
              :style="iconWrapStyle"
              class="flex cursor-pointer items-center justify-center"
              @click="visible = !visible"
            >
              <Icon :icon="previewIcon" />
            </div>
          </template>

          <ElInput v-model="filterValue" class="p-2" clearable placeholder="搜索图标" />
          <ElDivider border-style="dashed" />

          <ElTabs v-model="currentActiveType" @tab-click="handleClick">
            <ElTabPane
              v-for="(pane, index) in tabsList"
              :key="index"
              :label="pane.label"
              :name="pane.name"
            >
              <!-- 各 tab 共用同一份分页数据，只渲染当前 tab，避免重复渲染图标 -->
              <template v-if="pane.name === currentActiveType">
                <ElDivider border-style="dashed" class="tab-divider" />
                <ElScrollbar height="220px">
                  <ul class="ml-2 flex flex-wrap">
                    <li
                      v-for="(item, key) in pageList"
                      :key="key"
                      :style="[iconCellStyle, iconItemStyle(item)]"
                      :title="item"
                      class="mr-2 mt-1 flex cursor-pointer items-center justify-center border border-solid hover:scale-x-105 hover:border-[var(--el-color-primary)] hover:text-[var(--el-color-primary)] hover:transition-all hover:duration-400 hover:ease-[ease]"
                      @click="onChangeIcon(item)"
                    >
                      <Icon :icon="currentActiveType + item" />
                    </li>
                  </ul>
                </ElScrollbar>
              </template>
            </ElTabPane>
          </ElTabs>
          <ElDivider border-style="dashed" />

          <ElPagination
            :current-page="currentPage"
            :page-size="pageSize"
            :total="iconCount"
            background
            class="h-10 flex items-center justify-center"
            layout="prev, pager, next"
            size="small"
            @current-change="onCurrentChange"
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
