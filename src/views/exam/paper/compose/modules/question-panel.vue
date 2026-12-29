<!-- 固定大题面板：编辑大题标题，挑选、排序、设分与移除固定试题 -->
<script lang="ts" setup>
import type { ComposeQuestion, ComposeSection } from './section'

import draggable from 'vuedraggable'

import { DICT_TYPE, ExamQuestionTypeEnum } from '@/utils/constants'

defineOptions({ name: 'ExamPaperQuestionPanel' })

defineProps<{
  editable: boolean // 是否可编辑：草稿且有更新权限
  disabled: boolean // 是否禁用操作：保存、发布中
}>()

const emit = defineEmits<{
  select: [] // 从题库挑题
  scoreBatch: [] // 批量设分
  scoreRule: [question: ComposeQuestion] // 修改试题的判分规则
}>()

const section = defineModel<ComposeSection>('section', { required: true }) // 当前编辑的固定大题

const checkedIds = ref<number[]>([]) // 勾选的试题编号

/** 记录勾选的试题 */
function handleCheck(questionId: number, checked: boolean) {
  checkedIds.value = checked
    ? [...checkedIds.value, questionId]
    : checkedIds.value.filter((id) => id !== questionId)
}

/** 移除试题 */
function handleQuestionDelete(ids: number[]) {
  section.value.questions = section.value.questions.filter((item) => !ids.includes(item.questionId))
  checkedIds.value = checkedIds.value.filter((id) => !ids.includes(id))
}
</script>

<template>
  <div class="mb-15px flex flex-wrap items-center gap-10px">
    <ElInput
      v-model="section.title"
      :disabled="disabled"
      :maxlength="100"
      class="!w-300px"
      placeholder="请输入大题标题"
    />
    <DictTag :type="DICT_TYPE.EXAM_PAPER_MODE" :value="section.mode" />
    <template v-if="editable">
      <ElButton :disabled="disabled" type="primary" plain @click="emit('select')">
        从题库挑题
      </ElButton>
      <ElButton
        plain
        :disabled="disabled || section.questions.length === 0"
        @click="emit('scoreBatch')"
      >
        批量设分
      </ElButton>
      <ElButton
        plain
        type="danger"
        :disabled="disabled || checkedIds.length === 0"
        @click="handleQuestionDelete(checkedIds)"
      >
        移除所选
      </ElButton>
    </template>
  </div>

  <draggable
    v-model="section.questions"
    :disabled="disabled"
    handle=".drag-handle"
    item-key="questionId"
    :animation="200"
  >
    <template #item="{ element, index }">
      <div
        class="mb-8px flex items-center gap-10px rounded-6px border border-solid p-10px"
        :class="
          element.valid
            ? 'border-[var(--el-border-color-lighter)]'
            : 'border-[var(--el-color-danger-light-5)] bg-[var(--el-color-danger-light-9)]'
        "
      >
        <ElCheckbox
          v-if="editable"
          :model-value="checkedIds.includes(element.questionId)"
          @change="handleCheck(element.questionId, !!$event)"
        />
        <Icon v-if="editable" icon="ep:rank" class="drag-handle cursor-move" />
        <span class="w-30px flex-none text-center">{{ index + 1 }}</span>
        <DictTag
          :type="DICT_TYPE.EXAM_QUESTION_TYPE"
          :value="element.questionType"
          class="flex-none"
        />
        <span class="min-w-0 flex-1 truncate" :title="element.stemText">
          {{ element.stemText }}
        </span>
        <ElTag v-if="!element.valid" type="danger">已失效</ElTag>
        <ElInputNumber
          v-model="element.score"
          :disabled="disabled"
          :min="0.01"
          :max="1000"
          :precision="2"
          class="!w-110px flex-none"
          controls-position="right"
        />
        <ElButton
          v-if="editable"
          :type="element.scoreRule ? 'warning' : 'primary'"
          :disabled="
            disabled ||
            element.questionType === ExamQuestionTypeEnum.SINGLE ||
            element.questionType === ExamQuestionTypeEnum.JUDGE
          "
          link
          @click="emit('scoreRule', element)"
        >
          {{ element.scoreRule ? '已改规则' : '判分规则' }}
        </ElButton>
        <ElButton
          v-if="editable"
          :disabled="disabled"
          class="!ml-0"
          link
          type="danger"
          @click="handleQuestionDelete([element.questionId])"
        >
          移除
        </ElButton>
      </div>
    </template>
  </draggable>
  <ElEmpty v-if="section.questions.length === 0" description="请从题库挑题" />
</template>
