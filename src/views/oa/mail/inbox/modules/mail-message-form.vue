<script setup lang="ts">
import type { FormInstance, UploadUserFile } from 'element-plus'
import type { OaMailMessageComposeRespVO } from '@/api/oa/mail/message'
import {
  deleteMailMessage,
  getMailMessageCompose,
  saveMailMessageDraft,
  sendMailMessage
} from '@/api/oa/mail/message'

import { MailAddressSelect } from '../../account/components'

defineOptions({ name: 'OaMailMessageForm' })

const props = defineProps<{ data: OaMailMessageComposeRespVO }>()
const emit = defineEmits<{
  success: []
  close: []
}>()
const message = useMessage()
const { t } = useI18n()
const formLoading = ref(false)
const fileList = ref<UploadUserFile[]>([]) // 本次新增附件
const formRef = ref<FormInstance>()
const formData = ref<OaMailMessageComposeRespVO>({ ...props.data })
const wordCount = computed(() => {
  const text = new DOMParser().parseFromString(formData.value.content || '', 'text/html').body
    .textContent
  return Array.from((text || '').replace(/\s/g, '')).length
}) // 正文字数（不计空白字符）

/** 移除草稿或转发邮件中不再保留的附件 */
function removeAttachment(part: string) {
  formData.value.attachments = formData.value.attachments?.filter((item) => item.part !== part)
  formData.value.attachmentParts = formData.value.attachments?.map((item) => item.part) || []
}

/** 正文与本次选择的文件一起提交，不预先上传到公共附件库 */
function buildFormData() {
  const data = new FormData()
  data.append('data', new Blob([JSON.stringify(formData.value)], { type: 'application/json' }))
  for (const file of fileList.value) {
    if (file.raw) {
      data.append('files', file.raw, file.name)
    }
  }
  return data
}

/** 发送邮件 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.recipients?.length) {
    message.warning('请填写收件人')
    return
  }
  // 发送的二次确认
  try {
    await message.confirm('确认发送这封邮件？')
  } catch {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const result = await sendMailMessage(buildFormData())
    message.alert(result)
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 保存草稿，保留返回编号供后续修改 */
async function handleSaveDraft() {
  // 提交草稿并保留编号，后续保存更新同一封草稿
  formLoading.value = true
  try {
    const draftId: number = await saveMailMessageDraft(buildFormData())
    formData.value.draftId = draftId
    fileList.value = []
    formData.value.attachmentParts = undefined
    formData.value = await getMailMessageCompose(draftId, 'draft')
    message.success(t('common.saveSuccess'))
  } finally {
    formLoading.value = false
  }
}

/** 删除草稿 */
async function handleDelete() {
  if (!formData.value.draftId) {
    return
  }
  try {
    await message.confirm('确认将这封草稿移至已删除？')
  } catch {
    return
  }
  formLoading.value = true
  try {
    await deleteMailMessage(formData.value.draftId)
    message.success('删除成功')
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 关闭前确认，避免丢失未保存内容 */
async function handleClose() {
  try {
    await message.confirm('确认关闭写信？未保存的内容将丢失。')
  } catch {
    return
  }
  emit('close')
}
</script>

<template>
  <div class="flex h-full min-h-0 flex-col">
    <!-- 写信操作 -->
    <div
      class="flex items-center justify-between border-b border-b-solid border-[var(--el-border-color-light)] p-16px"
    >
      <span class="text-18px font-bold">{{ formData.draftId ? '编辑草稿' : '写信' }}</span>
      <div>
        <ElButton type="primary" :loading="formLoading" @click="submitForm">发送</ElButton>
        <ElButton :disabled="formLoading" @click="handleSaveDraft">存草稿</ElButton>
        <ElButton
          v-if="formData.draftId"
          type="danger"
          plain
          :disabled="formLoading"
          @click="handleDelete"
        >
          删除
        </ElButton>
        <ElButton :disabled="formLoading" @click="handleClose">关闭</ElButton>
      </div>
    </div>
    <!-- 写信表单 -->
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      label-width="80px"
      class="overflow-auto p-16px"
    >
      <ElFormItem label="收件人" prop="recipients">
        <MailAddressSelect v-model="formData.recipients" />
      </ElFormItem>
      <ElFormItem label="抄送人" prop="ccs">
        <MailAddressSelect v-model="formData.ccs" />
      </ElFormItem>
      <ElFormItem label="主题" prop="subject">
        <ElInput v-model="formData.subject" placeholder="请输入主题" maxlength="65535" />
      </ElFormItem>
      <ElFormItem label="附件">
        <div class="w-full">
          <div
            v-for="attachment in formData.attachments"
            :key="attachment.part"
            class="mb-8px flex items-center gap-8px"
          >
            <span>{{ attachment.name }}</span>
            <ElButton
              link
              type="danger"
              :disabled="formLoading"
              @click="removeAttachment(attachment.part)"
            >
              移除
            </ElButton>
          </div>
          <ElUpload
            v-model:file-list="fileList"
            :auto-upload="false"
            multiple
            :disabled="formLoading"
          >
            <ElButton :disabled="formLoading">添加附件</ElButton>
            <template #tip>
              <div class="el-upload__tip">单个文件不超过 16 MB，总请求不超过 32 MB</div>
            </template>
          </ElUpload>
        </div>
      </ElFormItem>
      <ElFormItem label="正文" prop="content">
        <div class="w-full">
          <div class="mb-8px text-right text-12px text-[var(--el-text-color-secondary)]">
            {{ wordCount }} 字
          </div>
          <Editor v-model="formData.content" height="360px" />
        </div>
      </ElFormItem>
    </ElForm>
  </div>
</template>
