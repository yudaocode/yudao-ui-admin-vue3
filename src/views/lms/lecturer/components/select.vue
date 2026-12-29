<!-- 讲师选择器：默认停用讲师置底并禁选 -->
<script lang="ts" setup>
import type { LmsLecturerRespVO } from '@/api/lms/lecturer'

import { getSimpleLecturerList } from '@/api/lms/lecturer'
import { buildStatusOptions } from '@/utils/format'

defineOptions({ name: 'LmsLecturerSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    clearable?: boolean // 是否可清空
    disableInactive?: boolean // 是否将停用讲师置底并禁用
    placeholder?: string // 占位文字
    status?: number // 只查询指定状态的讲师，不传时查询全部
  }>(),
  {
    clearable: true,
    disableInactive: true,
    placeholder: '请选择讲师',
    status: undefined
  }
)
const modelValue = defineModel<number | number[]>() // 讲师编号，多选时为数组

const lecturerList = ref<(LmsLecturerRespVO & { disabled?: boolean })[]>([])

/** 获取讲师的显示文本 */
function getLabel(lecturer: LmsLecturerRespVO) {
  return lecturer.position ? `${lecturer.name}（${lecturer.position}）` : lecturer.name
}

/** 格式化选中值，多选时使用顿号拼接 */
function format(value?: number | number[]) {
  const ids = arguments.length > 0 ? value : modelValue.value
  return (Array.isArray(ids) ? ids : [ids])
    .map((id) => {
      const lecturer = lecturerList.value.find((item) => item.id === id)
      return lecturer ? getLabel(lecturer) : ''
    })
    .filter(Boolean)
    .join('、')
}

/** 初始化 */
onMounted(async () => {
  const list = await getSimpleLecturerList(props.status)
  lecturerList.value = props.disableInactive ? buildStatusOptions(list) : list
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :clearable="clearable"
    :placeholder="placeholder"
    filterable
  >
    <ElOption
      v-for="item in lecturerList"
      :key="item.id"
      :disabled="item.disabled"
      :label="getLabel(item)"
      :value="item.id"
    />
  </ElSelect>
</template>
