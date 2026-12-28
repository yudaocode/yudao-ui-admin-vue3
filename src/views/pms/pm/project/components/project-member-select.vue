<!-- 项目成员选择器 -->
<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'

import { getProjectMemberList } from '@/api/pms/pm/project/member'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'PmsProjectMemberSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    projectId: number
    placeholder?: string
    multiple?: boolean
    disableInactive?: boolean // 是否禁选停用成员，保存表单时开启
  }>(),
  { placeholder: '请选择项目成员', multiple: false, disableInactive: false }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  loaded: [memberList: PmsProjectMemberRespVO[]]
}>()

const loading = ref(false)
const memberList = ref<PmsProjectMemberRespVO[]>([])
const memberOptions = computed<(PmsProjectMemberRespVO & { disabled?: boolean })[]>(() =>
  props.disableInactive ? buildStatusOptions(memberList.value) : memberList.value
)

/** 加载项目成员选项 */
async function loadMemberList() {
  loading.value = true
  try {
    memberList.value = await getProjectMemberList(props.projectId)
    emit('loaded', memberList.value)
  } finally {
    loading.value = false
  }
}

/** 判断成员是否禁选，多选时已选中的停用成员仍可取消 */
function isMemberDisabled(member: PmsProjectMemberRespVO & { disabled?: boolean }) {
  const selected = Array.isArray(props.modelValue) && props.modelValue.includes(member.userId)
  return Boolean(member.disabled) && !selected
}

/** 格式化选中值 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : props.modelValue
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => memberList.value.find((item) => item.userId === id)?.nickname)
    .filter(Boolean)
    .join('、')
}

watch(() => props.projectId, loadMemberList, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    :model-value="modelValue"
    clearable
    :collapse-tags="multiple"
    collapse-tags-tooltip
    filterable
    :loading="loading"
    :multiple="multiple"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  >
    <ElOption
      v-for="member in memberOptions"
      :key="member.userId"
      :disabled="isMemberDisabled(member)"
      :label="member.nickname"
      :value="member.userId"
    />
  </ElSelect>
</template>
