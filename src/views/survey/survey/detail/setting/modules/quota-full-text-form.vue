<!-- 设置题目的满额提示文案，保存到问卷草稿 -->
<script lang="ts" setup>
import { getSurveyDraft, saveSurveyDraft } from '@/api/survey/survey'
import { getErrorMessage } from '@/config/axios/error'
import {
  getQuotaFullText,
  SURVEY_DEFAULT_QUOTA_FULL_TEXT,
  SURVEY_MAX_QUOTA_FULL_TEXT_LENGTH,
  SURVEY_PROP_QUOTA_FULL_TEXT
} from '@/views/survey/components/schema'
import { isDraftConflict } from '@/views/survey/utils'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyQuotaFullTextForm' })

const message = useMessage()
const { questions, save, setting } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const questionKey = ref('')
const text = ref('')
const questionLabel = computed(
  () => questions.value.find((item) => item.key === questionKey.value)?.label
)

/** 打开表单 */
function open(key: string) {
  const question = questions.value.find((item) => item.key === key)?.question
  questionKey.value = key
  text.value = question ? getQuotaFullText(question) : ''
  dialogVisible.value = true
}

/** 在最新的草稿上修改后保存，避免覆盖他人的修改 */
async function saveText() {
  const { content, description, draftRevision, id, title } = await getSurveyDraft(
    setting.value.surveyId
  )
  const questions = content.questions.map((question) =>
    question.key === questionKey.value
      ? {
          ...question,
          // 没有填写时不保存该属性，展示默认文案
          props: {
            ...question.props,
            [SURVEY_PROP_QUOTA_FULL_TEXT]: text.value.trim() || undefined
          }
        }
      : question
  )
  try {
    await saveSurveyDraft({
      id,
      title,
      description,
      content: { ...content, questions },
      draftRevision
    })
  } catch (error) {
    message.error(
      isDraftConflict(error)
        ? '问卷草稿已被他人修改，请重新保存'
        : getErrorMessage(error, '保存失败，请稍后重试')
    )
    throw error
  }
}

/** 提交表单 */
async function submitForm() {
  formLoading.value = true
  try {
    // 提交请求
    await save(saveText, true)
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="满额提示文案" width="520">
    <ElForm v-loading="formLoading" label-width="90px" @submit.prevent>
      <ElFormItem label="题目">{{ questionLabel }}</ElFormItem>
      <ElFormItem label="提示文案">
        <ElInput
          v-model="text"
          :maxlength="SURVEY_MAX_QUOTA_FULL_TEXT_LENGTH"
          show-word-limit
          :placeholder="`默认：${SURVEY_DEFAULT_QUOTA_FULL_TEXT}，可自定义如“名额已抢完”`"
        />
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          本题的选项或时段满额后展示；保存到问卷草稿，重新发布后生效
        </div>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
