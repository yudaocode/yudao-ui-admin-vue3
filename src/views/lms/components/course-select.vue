<!-- 课程选择器，按名称远程搜索 -->
<script lang="ts" setup>
// TODO @AI：一些应该放到对应的模块把，不应该全局吧；你看看呢？
import type { LmsCourseRespVO } from '@/api/lms/course'

import { getCourse, getCoursePage } from '@/api/lms/course'

defineOptions({ name: 'LmsCourseSelect' })

const props = withDefaults(
  defineProps<{
    placeholder?: string // 占位文字
    status?: number // 仅查询指定状态的课程
  }>(),
  { placeholder: '请选择课程', status: undefined }
)
const emit = defineEmits<{ change: [course: LmsCourseRespVO | undefined] }>()
const modelValue = defineModel<number>()

const loading = ref(false)
const list = ref<LmsCourseRespVO[]>([])

/** 按名称搜索课程 */
async function handleSearch(name?: string) {
  loading.value = true
  try {
    const data = await getCoursePage({ pageNo: 1, pageSize: 20, name, status: props.status })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

/** 选中课程 */
function handleChange(id?: number) {
  emit(
    'change',
    list.value.find((item) => item.id === id)
  )
}

/** 选中的课程不在当前选项内时，补充查询用于回显 */
watch(modelValue, async (id) => {
  if (id && !list.value.some((item) => item.id === id)) {
    const course = await getCourse(id)
    if (course) {
      list.value.push(course)
    }
  }
})

/** 初始化 */
onMounted(async () => {
  await handleSearch()
  const id = modelValue.value
  if (id && !list.value.some((item) => item.id === id)) {
    const course = await getCourse(id)
    if (course) {
      list.value.push(course)
    }
  }
})
</script>

<template>
  <ElSelect
    v-model="modelValue"
    :loading="loading"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    clearable
    filterable
    remote
    @change="handleChange"
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
