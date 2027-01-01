<!-- 题目选项：按题型决定可用的选项设置 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { SurveyQuestionTypeEnum } from '@/utils/constants'
import {
  isChoiceType,
  SURVEY_MULTI_CHOICE_TYPES,
  SURVEY_OPTION_DESCRIPTION_TYPES
} from '@/views/survey/components/schema'

import { patchObject } from '../utils'
import OptionList from './option-list.vue'

defineOptions({ name: 'SurveyDesignerQuestionOptions' })

const props = defineProps<{
  question: SurveyQuestion // 题目或子题
  ownerKey?: string // 子题所在的子表单，引用范围以子表单为准
  inline?: boolean // 是否在画布中编辑
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const type = computed(() => props.question.type)
const isBoolean = computed(() => type.value === SurveyQuestionTypeEnum.BOOLEAN)
const multiple = computed(() => SURVEY_MULTI_CHOICE_TYPES.includes(type.value))
</script>

<template>
  <OptionList
    :options="question.options"
    :question-key="ownerKey ?? question.key"
    :inline="inline"
    :fixed="isBoolean"
    :image="
      type === SurveyQuestionTypeEnum.IMAGE_RADIO || type === SurveyQuestionTypeEnum.IMAGE_CHECKBOX
    "
    :other="isChoiceType(type) && !isBoolean"
    :exclusive="multiple"
    :description="SURVEY_OPTION_DESCRIPTION_TYPES.includes(type)"
    @change="(options, input) => emit('change', patchObject(question, { options }), input)"
  />
</template>
