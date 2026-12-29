<!-- 引用答案：选择前面的题目，插入其答案的引用 -->
<script lang="ts" setup>
import { getQuestionTypeMeta } from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'

defineOptions({ name: 'SurveyDesignerPipingPicker' })

const props = defineProps<{
  questionKey: string // 所在题目
}>()

const emit = defineEmits<{ select: [token: string] }>()

const { questions, labels } = useDesigner()

const options = computed(() => {
  const index = questions.value.findIndex((question) => question.key === props.questionKey)
  return questions.value
    .slice(0, Math.max(0, index))
    .filter((question) => getQuestionTypeMeta(question.type)?.pipeable)
}) // 可引用的前置题
</script>

<template>
  <ElSelect
    :model-value="undefined"
    filterable
    size="small"
    placeholder="插入前面题目的答案"
    no-data-text="前面没有可引用的题目"
    class="!w-180px"
    @change="(key: string) => emit('select', `{{${key}}}`)"
  >
    <ElOption
      v-for="question in options"
      :key="question.key"
      :label="labels.get(question.key)"
      :value="question.key"
    />
  </ElSelect>
</template>
