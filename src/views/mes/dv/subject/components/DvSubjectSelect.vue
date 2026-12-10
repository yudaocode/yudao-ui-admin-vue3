<!--
  MES 点检保养项目选择器：只读输入框 + 点击弹窗选择

  交互：显示为只读 el-input，点击打开弹窗（单选模式）进行选择
  Props:
    modelValue  — 绑定的项目 ID（v-model）
    disabled    — 是否禁用
    clearable   — 是否允许清空（鼠标悬停时显示清除图标）
    placeholder — 占位文字
    subjectType — 可选，过滤指定项目类型
  Events:
    update:modelValue — v-model 更新
    change(item)      — 选中项目变化时触发，传递完整 MesDvSubjectRespVO（清空时为 undefined）
-->
<script lang="ts" setup>
import { CircleClose, Search } from '@element-plus/icons-vue'

import type { MesDvSubjectRespVO } from '@/api/mes/dv/subject'

import { getSubject } from '@/api/mes/dv/subject'

import DvSubjectSelectDialog from './DvSubjectSelectDialog.vue'

// 组件有两个根节点（div + Dialog），Vue 不会自动继承 attrs；
// 手动透传到外层 div，确保父组件传入的 class / style 等生效
const attrs = useAttrs()

defineOptions({ name: 'DvSubjectSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number // 绑定的项目 ID
    disabled?: boolean // 是否禁用
    clearable?: boolean // 是否允许清空
    placeholder?: string // 占位文字
    subjectType?: number // 可选：过滤指定项目类型
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择项目'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [item: MesDvSubjectRespVO | undefined]
}>()

const dialogRef = ref<InstanceType<typeof DvSubjectSelectDialog>>()
const hovering = ref(false)

const selectedItem = ref<MesDvSubjectRespVO | undefined>()

const displayLabel = computed(() => {
  return selectedItem.value?.name ?? ''
}) // 输入框显示文本：只展示项目名称，保持简洁

const showClear = computed(() => {
  return props.clearable && !props.disabled && hovering.value && props.modelValue != null
})

const suffixIcon = computed(() => {
  return showClear.value ? CircleClose : Search
}) // 后缀图标：悬停且有值时显示清除，否则显示搜索

/** 根据 ID 单条查询项目信息（用于编辑回显） */
async function resolveItemById(id: number | undefined) {
  if (id == null) {
    selectedItem.value = undefined
    return
  }
  if (selectedItem.value?.id === id) {
    return
  }
  try {
    selectedItem.value = await getSubject(id)
  } catch (e) {
    console.error('[DvSubjectSelect] resolveItemById failed:', e)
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
function handleSelected(rows: MesDvSubjectRespVO[]) {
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
          <div>内容：{{ selectedItem.content || '-' }}</div>
          <div>标准：{{ selectedItem.standard || '-' }}</div>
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
  <DvSubjectSelectDialog
    ref="dialogRef"
    :multiple="false"
    :subject-type="subjectType"
    @selected="handleSelected"
  />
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
