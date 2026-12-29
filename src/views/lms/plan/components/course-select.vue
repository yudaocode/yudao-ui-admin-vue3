<!-- 培训计划课程选择器：仅可选择计划内的课程 -->
<script lang="ts" setup>
import type { LmsPlanCourseRespVO } from '@/api/lms/plan/course'

import { getPlanCourseList } from '@/api/lms/plan/course'

defineOptions({ name: 'LmsPlanCourseSelect' })

const props = withDefaults(
  defineProps<{
    placeholder?: string // 占位文字
    planId?: number // 计划编号，为空时没有选项
  }>(),
  { placeholder: '请选择课程', planId: undefined }
)
const modelValue = defineModel<number>() // 课程编号

const loading = ref(false)
const list = ref<LmsPlanCourseRespVO[]>([])

/** 加载计划课程 */
async function getList() {
  list.value = []
  if (!props.planId) {
    return
  }
  loading.value = true
  try {
    list.value = await getPlanCourseList(props.planId)
  } finally {
    loading.value = false
  }
}

/** 计划变化时，重新加载课程 */
watch(() => props.planId, getList, { immediate: true })
</script>

<template>
  <ElSelect v-model="modelValue" :loading="loading" :placeholder="placeholder" clearable filterable>
    <ElOption
      v-for="item in list"
      :key="item.courseId"
      :label="item.courseName"
      :value="item.courseId"
    />
  </ElSelect>
</template>
