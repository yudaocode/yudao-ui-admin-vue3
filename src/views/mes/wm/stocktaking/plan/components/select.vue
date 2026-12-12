<!--
  MES 盘点方案选择器：只读输入框 + 点击弹窗选择

  交互：显示为只读 el-input，点击打开弹窗（单选模式）进行选择
  Props:
    modelValue  — 绑定的盘点方案 ID（v-model）
    disabled    — 是否禁用
    clearable   — 是否允许清空（鼠标悬停时显示清除图标）
    placeholder — 占位文字
  Events:
    update:modelValue — v-model 更新
    change(item)      — 选中盘点方案变化时触发，传递完整 StockTakingPlanApi.MesWmStockTakingPlanRespVO（清空时为 undefined）
-->
<script lang="ts" setup>
import { CircleClose, Search } from '@element-plus/icons-vue'

import type { MesWmStockTakingPlanRespVO } from '@/api/mes/wm/stocktaking/plan'

import { getStockTakingPlan } from '@/api/mes/wm/stocktaking/plan'
import { DICT_TYPE } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

import StockTakingPlanSelectDialog from './select-dialog.vue'

// 组件有两个根节点（div + Dialog），Vue 不会自动继承 attrs；
// 手动透传到外层 div，确保父组件传入的 class / style 等生效
const attrs = useAttrs()

defineOptions({ name: 'StockTakingPlanSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number // 绑定的盘点方案 ID
    disabled?: boolean // 是否禁用
    clearable?: boolean // 是否允许清空
    placeholder?: string // 占位文字
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择盘点方案'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesWmStockTakingPlanRespVO | undefined]
}>()

const dialogRef = ref<InstanceType<typeof StockTakingPlanSelectDialog>>()
const hovering = ref(false)

const selectedItem = ref<MesWmStockTakingPlanRespVO | undefined>()

const displayLabel = computed(() => {
  return selectedItem.value?.name ?? ''
}) // 输入框显示文本：只展示方案名称，保持简洁

const showClear = computed(() => {
  return props.clearable && !props.disabled && hovering.value && props.modelValue != null
})

const suffixIcon = computed(() => {
  return showClear.value ? CircleClose : Search
}) // 后缀图标：悬停且有值时显示清除，否则显示搜索

/** 根据 ID 单条查询盘点方案信息（用于编辑回显） */
async function resolveItemById(id: number | undefined) {
  if (id == null) {
    selectedItem.value = undefined
    return
  }
  if (selectedItem.value?.id === id) {
    return
  }
  try {
    selectedItem.value = await getStockTakingPlan(id)
  } catch (e) {
    console.error('[StockTakingPlanSelect] resolveItemById failed:', e)
  }
}

/** 监听 modelValue 变化，触发回显 */
watch(
  () => props.modelValue,
  (val) => {
    resolveItemById(val)
  },
  { immediate: true }
)

/** 点击组件：清除或打开弹窗 */
function handleClick(e: MouseEvent) {
  if (props.disabled) {
    return
  }
  // 点击清除图标：清空选中
  const target = e.target as HTMLElement
  if (showClear.value && target.closest('.el-input__suffix')) {
    e.stopPropagation()
    selectedItem.value = undefined
    emit('update:modelValue', undefined)
    emit('change', undefined)
    return
  }
  // 打开弹窗，传入当前选中 ID 用于预选高亮
  const selectedIds = props.modelValue != null ? [props.modelValue] : []
  dialogRef.value?.open(selectedIds)
}

/** 弹窗选中回调 */
function handleSelected(rows: MesWmStockTakingPlanRespVO[]) {
  if (!rows || rows.length === 0) {
    return
  }
  const item = rows[0]
  selectedItem.value = item
  emit('update:modelValue', item.id)
  emit('change', item)
}
</script>

<template>
  <div
    v-bind="attrs"
    class="w-full"
    :class="disabled ? 'cursor-not-allowed' : 'cursor-pointer'"
    @click="handleClick"
    @mouseenter="hovering = true"
    @mouseleave="hovering = false"
  >
    <el-tooltip :disabled="!selectedItem" placement="top" :show-after="500">
      <template #content>
        <div v-if="selectedItem" class="leading-6">
          <div>编码：{{ selectedItem.code }}</div>
          <div>名称：{{ selectedItem.name }}</div>
          <div>
            盘点类型：{{
              selectedItem.type != null
                ? getDictLabel(DICT_TYPE.MES_WM_STOCK_TAKING_TYPE, selectedItem.type)
                : '-'
            }}
          </div>
          <div>是否盲盘：{{ selectedItem.blindFlag ? '是' : '否' }}</div>
          <div>是否冻结库存：{{ selectedItem.frozen ? '是' : '否' }}</div>
        </div>
      </template>
      <el-input
        :model-value="displayLabel"
        :placeholder="placeholder"
        :disabled="disabled"
        readonly
        :suffix-icon="suffixIcon"
        :class="disabled ? 'is-select-disabled' : 'is-select-clickable'"
      />
    </el-tooltip>
  </div>
  <!-- 弹窗必须放在 div 外部，否则弹窗内的点击事件会冒泡到 div 触发 handleClick -->
  <StockTakingPlanSelectDialog ref="dialogRef" :multiple="false" @selected="handleSelected" />
</template>

<style lang="scss" scoped>
/* :deep 用于穿透 el-input 内部元素的 cursor 样式，UnoCSS 无法直接处理组件内部 DOM */
.is-select-clickable {
  :deep(.el-input__wrapper),
  :deep(.el-input__inner) {
    cursor: pointer;
  }
}

.is-select-disabled {
  :deep(.el-input__wrapper),
  :deep(.el-input__inner) {
    cursor: not-allowed;
  }
}
</style>
