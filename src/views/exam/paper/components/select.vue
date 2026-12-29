<!-- 试卷选择器：包含已发布、已停用的试卷；已停用的置底禁用，仅用于回显 -->
<script lang="ts" setup>
import type { ExamPaperRespVO } from '@/api/exam/paper'

import { getSimplePaperList } from '@/api/exam/paper'
import { ExamPaperStatusEnum } from '@/utils/constants'

defineOptions({ name: 'ExamPaperSelect', inheritAttrs: false })

withDefaults(defineProps<{ placeholder?: string }>(), {
  placeholder: '请选择已发布的试卷'
})
const emit = defineEmits<{ change: [paper?: ExamPaperRespVO] }>()

const modelValue = defineModel<number>() // 试卷编号
const paper = defineModel<ExamPaperRespVO>('paper') // 选中的试卷，用于展示总分、题数等

const list = ref<ExamPaperRespVO[]>([])
const options = computed(() => [
  ...list.value.filter((item) => item.status !== ExamPaperStatusEnum.DISABLED),
  ...list.value.filter((item) => item.status === ExamPaperStatusEnum.DISABLED)
]) // 试卷状态与 CommonStatusEnum 的取值不同，不能使用 buildStatusOptions

/** 选中值或列表变化时，同步选中的试卷；编辑时列表加载完成后回显 */
watch([modelValue, list], () => {
  paper.value = list.value.find((item) => item.id === modelValue.value)
})

/** 用户选择试卷 */
function handleChange(id?: number) {
  const selected = list.value.find((item) => item.id === id)
  emit('change', selected)
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimplePaperList()
})
</script>

<template>
  <ElSelect
    v-bind="$attrs"
    v-model="modelValue"
    :placeholder="placeholder"
    filterable
    @change="handleChange"
  >
    <ElOption
      v-for="item in options"
      :key="item.id"
      :disabled="item.status === ExamPaperStatusEnum.DISABLED"
      :label="item.status === ExamPaperStatusEnum.DISABLED ? `${item.name}（已停用）` : item.name"
      :value="item.id"
    />
  </ElSelect>
</template>
