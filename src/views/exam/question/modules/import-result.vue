<!-- 试题导入的预检结果 -->
<script lang="ts" setup>
import type { ExamQuestionImportItemRespVO, ExamQuestionImportRespVO } from '@/api/exam/question'

import { ExamQuestionView, ExamRichText } from '@/views/exam/question/components'

defineOptions({ name: 'ExamQuestionImportResult' })

const props = defineProps<{
  result?: ExamQuestionImportRespVO // 预检结果
}>()
const emit = defineEmits<{ locate: [item: ExamQuestionImportItemRespVO] }>()

const onlyError = ref(false) // 是否只看错误
const items = computed(() =>
  (props.result?.items ?? []).filter((item) => !onlyError.value || item.errors.length > 0)
)

/** 行号的展示文字 */
function getLineText(item: ExamQuestionImportItemRespVO) {
  return item.startLine === item.endLine
    ? `第 ${item.startLine} 行`
    : `第 ${item.startLine} ~ ${item.endLine} 行`
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-1 flex-col">
    <div class="mb-8px flex h-28px items-center gap-10px">
      <ElTag type="success">通过 {{ result?.validCount ?? 0 }}</ElTag>
      <ElTag type="warning">疑似重复 {{ result?.duplicateCount ?? 0 }}</ElTag>
      <ElTag type="danger">错误 {{ result?.errorCount ?? 0 }}</ElTag>
      <ElCheckbox v-model="onlyError" label="只看错误" />
    </div>
    <div class="min-h-0 flex-1 overflow-y-auto">
      <ElEmpty v-if="items.length === 0" :image-size="80" description="暂无预检结果" />
      <div
        v-for="(item, index) in items"
        :key="`${item.startLine}-${index}`"
        class="mb-10px cursor-pointer rounded-6px border border-[var(--el-border-color)] border-solid p-12px"
        :class="{ '!border-[var(--el-color-danger)]': item.errors.length > 0 }"
        @click="emit('locate', item)"
      >
        <div class="mb-6px flex items-center justify-between text-12px">
          <ElLink type="primary">{{ getLineText(item) }}</ElLink>
          <span class="flex gap-6px">
            <ElTag v-if="item.knowledgeName" size="small" type="info">{{
              item.knowledgeName
            }}</ElTag>
            <ElTag v-if="item.duplicate" size="small" type="warning">疑似重复</ElTag>
          </span>
        </div>
        <ExamQuestionView
          v-if="item.question.type"
          :type="item.question.type"
          :stem="item.question.stem"
          :media-config="item.question.mediaConfig"
          :options="item.question.options"
          :standard-answer="item.question.standardAnswer"
          :score-rule="item.question.scoreRule"
          :analysis="item.question.analysis"
          :score="item.question.defaultScore"
        />
        <!-- 无法识别题型时，仍展示题干，方便定位错误行 -->
        <ExamRichText
          v-else-if="item.question.stem"
          :content="item.question.stem"
          class="break-words leading-22px"
        />
        <div v-for="error in item.errors" :key="error" class="mt-6px text-[var(--el-color-danger)]">
          {{ error }}
        </div>
      </div>
    </div>
  </div>
</template>
