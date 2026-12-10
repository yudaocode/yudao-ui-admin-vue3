<!-- 项目成员选择器 -->
<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'

import { getProjectMemberList } from '@/api/pms/pm/project/member'

defineOptions({ name: 'PmsProjectMemberSelect' })

const props = withDefaults(
  defineProps<{
    modelValue?: number | number[]
    projectId: number
    placeholder?: string
    multiple?: boolean
  }>(),
  { placeholder: '请选择项目成员', multiple: false }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  loaded: [memberList: PmsProjectMemberRespVO[]]
}>()

const loading = ref(false)
const memberList = ref<PmsProjectMemberRespVO[]>([])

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

watch(() => props.projectId, loadMemberList, { immediate: true })
</script>

<template>
  <el-select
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
    <el-option
      v-for="member in memberList"
      :key="member.userId"
      :label="member.nickname"
      :value="member.userId"
    />
  </el-select>
</template>
