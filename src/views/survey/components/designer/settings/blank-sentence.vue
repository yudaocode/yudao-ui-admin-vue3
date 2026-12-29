<!-- 横向填空的句子：空位数量决定填空项 -->
<script lang="ts" setup>
import type { InputInstance } from 'element-plus'
import type { SurveyQuestion } from '@/api/survey/types'

import { SurveyCellTypeEnum } from '@/utils/constants'
import { createSurveyAxis } from '@/views/survey/components/schema'

import { patchObject } from '../utils'

defineOptions({ name: 'SurveyDesignerBlankSentence' })

const props = defineProps<{
  question: SurveyQuestion // 横向填空题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion] }>()

const message = useMessage()

const text = ref('') // 编辑中的句子，失焦后再提交，避免输入过程中反复增删填空项
const inputRef = ref<InputInstance>()

/** 恢复为已提交的句子 */
function reset() {
  text.value = props.question.props?.template ?? ''
}

/** 提交句子，并按空位数量增减末尾的填空项 */
function handleSubmit() {
  const template = text.value
  if (template === (props.question.props?.template ?? '')) {
    return
  }
  const count = template.match(/_{3,}/g)?.length ?? 0
  if (count === 0) {
    message.warning('句子中至少要有 1 个空位')
    reset()
    return
  }
  const blanks = props.question.blanks ?? []
  const added = Array.from({ length: Math.max(0, count - blanks.length) }, (_, index) =>
    createSurveyAxis(`填空 ${blanks.length + index + 1}`, 'b_', SurveyCellTypeEnum.TEXT)
  )
  emit('change', {
    ...props.question,
    blanks: added.length > 0 ? [...blanks, ...added] : blanks.slice(0, count),
    props: patchObject(props.question.props ?? {}, { template })
  })
}

/** 在光标处插入空位 */
function handleInsert() {
  const element = inputRef.value?.textarea
  const start = element?.selectionStart ?? text.value.length
  text.value = `${text.value.slice(0, start)} ___ ${text.value.slice(start)}`
  handleSubmit()
}

watch(() => props.question.props?.template, reset, { immediate: true })

/** 供父组件在取消修改时恢复句子 */
defineExpose({ reset })
</script>

<template>
  <div class="w-full">
    <ElInput
      ref="inputRef"
      v-model="text"
      type="textarea"
      :rows="3"
      maxlength="500"
      placeholder="例如：我叫 ___ ，今年 ___ 岁"
      @change="handleSubmit"
    />
    <div class="flex items-center justify-between text-12px text-[var(--el-text-color-secondary)]">
      <span>3 个下划线表示一个空位，按顺序对应下方填空项</span>
      <ElButton link type="primary" @mousedown.prevent @click="handleInsert">插入空位</ElButton>
    </div>
  </div>
</template>
