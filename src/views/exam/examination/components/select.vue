<!-- 考试选择器 -->
<script lang="ts" setup>
import type { ExamExaminationRespVO } from '@/api/exam/examination'

import { getSimpleExamList } from '@/api/exam/examination'

defineOptions({ name: 'ExamExaminationSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    certificateOnly?: boolean // 是否只包含设置了证书模板的考试
    placeholder?: string // 占位文字
  }>(),
  {
    certificateOnly: false,
    placeholder: '请选择考试'
  }
)

const modelValue = defineModel<number>() // 考试编号

const list = ref<ExamExaminationRespVO[]>([])
const options = computed(() =>
  props.certificateOnly ? list.value.filter((item) => item.certificateTemplateId) : list.value
)

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleExamList()
})
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="modelValue" :placeholder="placeholder" filterable>
    <ElOption v-for="item in options" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
