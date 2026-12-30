<!-- 课时选择器：按课程加载大纲，课时按章节分组 -->
<script lang="ts" setup>
import type { LmsCourseChapterRespVO } from '@/api/lms/course/chapter'

import { getChapterList } from '@/api/lms/course/chapter'

defineOptions({ name: 'LmsCourseLessonSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    courseId?: number // 课程编号，为空时禁用
    placeholder?: string // 占位文字
  }>(),
  { clearable: true, courseId: undefined, placeholder: '请选择课时' }
)
const modelValue = defineModel<number>() // 课时编号

const loading = ref(false)
const chapterList = ref<LmsCourseChapterRespVO[]>([]) // 课程的章节与课时

/** 加载课程的章节与课时 */
async function getList(courseId?: number) {
  chapterList.value = []
  if (!courseId) {
    return
  }
  loading.value = true
  try {
    chapterList.value = await getChapterList(courseId)
  } finally {
    loading.value = false
  }
}

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : modelValue.value
  const lessons = chapterList.value.flatMap((chapter) => chapter.lessons)
  return lessons.find((item) => item.id === id)?.name ?? ''
}

/** 课程变化时，清空已选课时并重新加载课时选项 */
watch(
  () => props.courseId,
  async (courseId, oldCourseId) => {
    if (oldCourseId) {
      modelValue.value = undefined
    }
    await getList(courseId)
  },
  { immediate: true }
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :disabled="!courseId"
    :loading="loading"
    :placeholder="courseId ? placeholder : '请先选择课程'"
    filterable
  >
    <ElOptionGroup v-for="chapter in chapterList" :key="chapter.id" :label="chapter.name">
      <ElOption
        v-for="lesson in chapter.lessons"
        :key="lesson.id"
        :label="lesson.name"
        :value="lesson.id"
      />
    </ElOptionGroup>
  </ElSelect>
</template>
