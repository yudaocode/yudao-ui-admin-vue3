<!-- 课程选择器，按名称远程搜索，支持多选 -->
<script lang="ts" setup>
import type { LmsCourseRespVO } from '@/api/lms/course'

import { getCourse, getCoursePage } from '@/api/lms/course'

defineOptions({ name: 'LmsCourseSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    multiple?: boolean // 是否多选，默认单选
    placeholder?: string // 占位文字
    status?: number // 仅查询指定状态的课程
  }>(),
  { clearable: true, multiple: false, placeholder: '请选择课程', status: undefined }
)
const emit = defineEmits<{ change: [course: LmsCourseRespVO | undefined] }>() // 单选时回传选中课程
const modelValue = defineModel<number | number[]>() // 课程编号，多选时为编号数组

const loading = ref(false)
const list = ref<LmsCourseRespVO[]>([])
const selectedIds = computed(() => {
  const value = modelValue.value
  if (value == null) {
    return []
  }
  return Array.isArray(value) ? value : [value]
}) // 已选课程编号

/** 按名称搜索课程，保留已选课程用于回显 */
async function handleSearch(name?: string) {
  loading.value = true
  try {
    const data = await getCoursePage({ pageNo: 1, pageSize: 20, name, status: props.status })
    const searchedIds = new Set(data.list.map((item) => item.id))
    const selected = list.value.filter(
      (item) => selectedIds.value.includes(item.id) && !searchedIds.has(item.id)
    )
    list.value = [...selected, ...data.list]
  } finally {
    loading.value = false
  }
}

/** 已选课程不在当前选项内时，补充查询用于回显 */
async function ensureSelectedOptions() {
  const ids = selectedIds.value.filter((id) => !list.value.some((item) => item.id === id))
  if (!ids.length) {
    return
  }
  const courses = await Promise.all(ids.map((id) => getCourse(id)))
  for (const course of courses) {
    if (course && !list.value.some((item) => item.id === course.id)) {
      list.value.push(course)
    }
  }
}

/** 选中课程；单选时回传选中的课程，多选时不回传 */
function handleChange(value?: number | number[]) {
  if (Array.isArray(value)) {
    return
  }
  emit(
    'change',
    list.value.find((item) => item.id === value)
  )
}

/** 格式化选中值，多选时按「、」拼接课程名称 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => list.value.find((item) => item.id === id)?.name)
    .filter(Boolean)
    .join('、')
}

/** 选中值变化时，补充回显 */
watch(selectedIds, ensureSelectedOptions)

/** 初始化 */
onMounted(async () => {
  await handleSearch()
  await ensureSelectedOptions()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :collapse-tags="multiple"
    :collapse-tags-tooltip="multiple"
    :loading="loading"
    :multiple="multiple"
    :placeholder="placeholder"
    :remote-method="handleSearch"
    filterable
    remote
    @change="handleChange"
  >
    <ElOption v-for="item in list" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
