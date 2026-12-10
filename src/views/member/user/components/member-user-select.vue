<script lang="ts" setup>
import type { MemberUserRespVO } from '@/api/member/user'

import { CircleClose, Search } from '@element-plus/icons-vue'

import { getUserSelectList } from '@/api/member/user'

import MemberUserSelectDialog from './member-user-select-dialog.vue'

defineOptions({ name: 'MemberUserSelect', inheritAttrs: false })

const attrs = useAttrs()
const props = withDefaults(
  defineProps<{
    modelValue?: number | number[] // 绑定的会员 ID
    multiple?: boolean // 是否多选
    disabled?: boolean // 是否禁用
    clearable?: boolean // 是否允许清空
    placeholder?: string // 占位文字
  }>(),
  {
    disabled: false,
    clearable: true,
    placeholder: '请选择会员'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const dialogRef = ref<InstanceType<typeof MemberUserSelectDialog>>()
const hovering = ref(false)
const selectedItems = ref<MemberUserRespVO[]>([])
let requestId = 0

const selectedIds = computed(() => {
  if (props.modelValue == null) {
    return []
  }
  return Array.isArray(props.modelValue) ? props.modelValue : [props.modelValue]
})

const displayLabel = computed(() => {
  return selectedIds.value
    .map((id) => selectedItems.value.find((item) => item.id === id)?.nickname || `会员 ${id}`)
    .join('、')
})

const showClear = computed(() => {
  return props.clearable && !props.disabled && hovering.value && selectedIds.value.length > 0
})

const suffixIcon = computed(() => {
  return showClear.value ? CircleClose : Search
})

/** 根据编号查询会员信息，用于编辑回显 */
async function resolveItemById(ids: number[]) {
  const current = ++requestId
  if (ids.length === 0) {
    selectedItems.value = []
    return
  }
  // 已全部缓存时，按当前编号同步缓存，剔除已移除的会员，避免打开弹窗时仍勾选
  const cachedItems = ids
    .map((id) => selectedItems.value.find((item) => item.id === id))
    .filter((item): item is MemberUserRespVO => !!item)
  if (cachedItems.length === ids.length) {
    selectedItems.value = cachedItems
    return
  }
  try {
    const rows = await getUserSelectList(ids)
    if (current === requestId) {
      selectedItems.value = rows
    }
  } catch (e) {
    console.error('[MemberUserSelect] resolveItemById failed:', e)
  }
}

/** 清空已选会员 */
function reset() {
  requestId++
  selectedItems.value = []
  emit('update:modelValue', props.multiple ? [] : undefined)
}

/** 点击组件：清除或打开弹窗 */
async function handleClick(e: MouseEvent) {
  if (props.disabled) {
    return
  }
  const target = e.target as HTMLElement
  if (showClear.value && target.closest('.el-input__suffix')) {
    e.stopPropagation()
    reset()
    return
  }
  await resolveItemById(selectedIds.value)
  dialogRef.value?.open(selectedItems.value)
}

/** 接收选中的会员 */
function handleSelected(rows: MemberUserRespVO[]) {
  if (rows.length === 0) {
    return
  }
  selectedItems.value = rows
  emit('update:modelValue', props.multiple ? rows.map((item) => item.id!) : rows[0].id)
}

/** modelValue 变化时回显会员信息 */
watch(selectedIds, (ids) => resolveItemById(ids), { immediate: true })

defineExpose({ reset })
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
    <el-input
      :model-value="displayLabel"
      :placeholder="placeholder"
      :disabled="disabled"
      readonly
      :suffix-icon="suffixIcon"
    />
  </div>
  <!-- 弹窗放在输入框外，避免弹窗点击事件触发选择器 -->
  <MemberUserSelectDialog ref="dialogRef" :multiple="multiple" @selected="handleSelected" />
</template>
