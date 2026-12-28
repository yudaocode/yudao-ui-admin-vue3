<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { parseId } from '@/utils'
import { treeToList } from '@/utils/tree'
import { useFmsStore } from '@/views/fms/store/fms'
import { FMS_SUBJECT_STATUS } from '@/utils/constants'

defineOptions({ name: 'FmsSubjectSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    options?: FmsSubjectRespVO[]
    disabled?: boolean
    clearable?: boolean
    filterable?: boolean
    placeholder?: string
  }>(),
  {
    disabled: false,
    clearable: false,
    filterable: true,
    placeholder: '请选择科目'
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  change: [value: number | undefined]
}>()

const fmsStore = useFmsStore()
const accountSetId = computed(() => fmsStore.getAccountSetId)
const loading = ref(false)
const subjectList = ref<FmsSubjectRespVO[]>([]) // 自动加载的会计科目列表
const subjectOptions = computed(() =>
  treeToList<FmsSubjectRespVO[]>(props.options || subjectList.value)
) // 平铺会计科目列表

/** 格式化会计科目选项 */
function formatSubjectOption(subject: FmsSubjectRespVO) {
  const indent = '　'.repeat(Math.max((subject.level || 1) - 1, 0))
  const statusLabel = subject.status === FMS_SUBJECT_STATUS.DISABLED ? '（已停用）' : ''
  return `${indent}${subject.code} ${subject.name}${statusLabel}`
}

/** 选中变化 */
function handleChange(value: unknown) {
  const subjectId = parseId(value)
  emit('update:modelValue', subjectId)
  emit('change', subjectId)
}

/** 加载会计科目列表 */
async function loadSubjectList() {
  if (props.options) {
    return
  }
  if (!accountSetId.value) {
    subjectList.value = []
    return
  }
  loading.value = true
  try {
    subjectList.value = await getSimpleSubjectList({ accountSetId: accountSetId.value })
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  const subject = subjectOptions.value.find((item) => item.id === id)
  return subject ? formatSubjectOption(subject) : ''
}

/** 未传入选项时，监听账套切换并自动加载 */
watch(accountSetId, loadSubjectList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :clearable="clearable"
    :disabled="disabled"
    :filterable="filterable"
    :loading="loading"
    :model-value="modelValue"
    :placeholder="placeholder"
    @update:model-value="handleChange"
  >
    <ElOption
      v-for="subject in subjectOptions"
      :key="subject.id"
      :label="formatSubjectOption(subject)"
      :value="subject.id"
    />
  </ElSelect>
</template>
