<!-- 课程选择器，按名称远程搜索 -->
<script lang="ts" setup>
import type { LmsCourseRespVO } from '@/api/lms/course'

import { getCourse, getCoursePage } from '@/api/lms/course'

defineOptions({ name: 'LmsCourseSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    placeholder?: string // 占位文字
    status?: number // 仅查询指定状态的课程
  }>(),
  { clearable: true, placeholder: '请选择课程', status: undefined }
)
const emit = defineEmits<{ change: [course: LmsCourseRespVO | undefined] }>()
const modelValue = defineModel<number>()

const loading = ref(false)
const list = ref<LmsCourseRespVO[]>([])

/** 按名称搜索课程，保留已选课程用于回显 */
async function handleSearch(name?: string) {
  loading.value = true
  try {
    const data = await getCoursePage({ pageNo: 1, pageSize: 20, name, status: props.status })
    const selected = list.value.find((item) => item.id === modelValue.value)
    list.value =
      selected && !data.list.some((item) => item.id === selected.id)
        ? [selected, ...data.list]
        : data.list
  } finally {
    loading.value = false
  }
}

/** 选中的课程不在当前选项内时，补充查询用于回显 */
async function ensureSelectedOption(id?: number) {
  if (!id || list.value.some((item) => item.id === id)) {
    return
  }
  const course = await getCourse(id)
  if (course && !list.value.some((item) => item.id === course.id)) {
    list.value.push(course)
  }
}

/** 选中课程 */
function handleChange(id?: number) {
  emit(
    'change',
    list.value.find((item) => item.id === id)
  )
}

/** 选中值变化时，补充回显 */
watch(modelValue, ensureSelectedOption)

/** 初始化 */
onMounted(async () => {
  await handleSearch()
  await ensureSelectedOption(modelValue.value)
})
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :loading="loading"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    filterable
    remote
    @change="handleChange"
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
