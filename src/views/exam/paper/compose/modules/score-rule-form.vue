<!-- 覆写试题判分规则的表单：只影响当前试卷 -->
<script lang="ts" setup>
import type { ExamPaperComposeQuestionRespVO } from '@/api/exam/paper'
import type { ExamScoreRule } from '@/api/exam/question'

import {
  ExamEssayKeywordAutoScoreOptions,
  ExamPartialScoreModeOptions,
  ExamQuestionTypeEnum
} from '@/utils/constants'

defineOptions({ name: 'ExamPaperScoreRuleForm' })

/** 组卷中的固定试题，只用到题型与判分规则 */
type ComposeQuestion = Pick<
  ExamPaperComposeQuestionRespVO,
  'defaultScoreRule' | 'questionType' | 'scoreRule'
>

const dialogVisible = ref(false)
const question = ref<ComposeQuestion>()
const formData = ref<ExamScoreRule>({})

/** 打开表单；确认后直接修改传入的试题 */
function open(row: ComposeQuestion) {
  question.value = row
  formData.value = {
    ...row.defaultScoreRule,
    ...row.scoreRule,
    // 权重只在试题中维护，始终使用试题的最新权重
    blankWeights: row.defaultScoreRule?.blankWeights,
    keywordWeights: row.defaultScoreRule?.keywordWeights
  }
  dialogVisible.value = true
}

/** 恢复为试题的规则 */
function handleRestore() {
  question.value!.scoreRule = undefined
  dialogVisible.value = false
}

/** 提交表单 */
function submitForm() {
  question.value!.scoreRule = { ...formData.value }
  dialogVisible.value = false
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="判分规则" width="520">
    <ElForm :model="formData" label-width="80px">
      <ElFormItem v-if="question?.questionType === ExamQuestionTypeEnum.MULTIPLE" label="漏选规则">
        <ElSelect v-model="formData.partialScoreMode" class="!w-full">
          <ElOption
            v-for="item in ExamPartialScoreModeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="question?.questionType === ExamQuestionTypeEnum.BLANK" label="匹配规则">
        <ElCheckbox v-model="formData.blankOrdered">按空位顺序匹配</ElCheckbox>
        <ElCheckbox v-model="formData.ignoreCase">忽略大小写</ElCheckbox>
        <ElCheckbox v-model="formData.blankContain">
          <Tooltip message="开启后，作答包含参考答案即可得分" title="包含匹配" />
        </ElCheckbox>
      </ElFormItem>
      <ElFormItem v-if="question?.questionType === ExamQuestionTypeEnum.ESSAY" label="阅卷方式">
        <ElRadioGroup v-model="formData.keywordAutoScore">
          <ElRadio
            v-for="item in ExamEssayKeywordAutoScoreOptions"
            :key="String(item.value)"
            :value="item.value"
          >
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton v-if="question?.scoreRule" @click="handleRestore">恢复默认</ElButton>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
