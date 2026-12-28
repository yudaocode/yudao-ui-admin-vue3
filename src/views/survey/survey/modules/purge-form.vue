<!-- 问卷彻底删除：须输入标题确认 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

import { purgeSurvey } from '@/api/survey/survey'

defineOptions({ name: 'SurveyPurgeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const survey = ref<SurveyRespVO>()
const title = ref('')

/** 打开弹窗 */
function open(row: SurveyRespVO) {
  survey.value = row
  title.value = ''
  dialogVisible.value = true
}

/** 提交彻底删除 */
async function submitForm() {
  if (!survey.value || title.value !== survey.value.title) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await purgeSurvey(survey.value.id, title.value)
    message.success('删除成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="彻底删除问卷" width="520">
    <div v-loading="formLoading">
      <ElAlert
        type="error"
        :closable="false"
        show-icon
        title="问卷的版本、答卷、名额、名单和投递日志会一并删除，不能恢复。"
      />
      <div class="mt-16px text-14px leading-22px">
        请输入问卷标题
        <span class="break-all font-600">{{ survey?.title }}</span>
        确认删除
      </div>
      <ElInput v-model="title" class="mt-8px" placeholder="请输入问卷标题" />
    </div>
    <template #footer>
      <ElButton
        type="danger"
        :disabled="formLoading || title !== survey?.title"
        @click="submitForm"
      >
        彻底删除
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
