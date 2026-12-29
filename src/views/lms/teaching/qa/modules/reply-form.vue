<!-- 答疑回复弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsCourseQaRespVO, LmsTeachingQaReplyReqVO } from '@/api/lms/teaching/qa'

import { replyQa } from '@/api/lms/teaching/qa'
import { ImageUpload } from '@/components/upload'
import { cloneDeep } from '@/utils'
import { QaContent } from '@/views/lms/teaching/components'

defineOptions({ name: 'LmsTeachingQaReplyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const qa = ref<LmsCourseQaRespVO>()
const replyable = ref(false) // 是否可以回复，否则仅查看
const title = computed(() => (replyable.value ? '回复提问' : '查看提问'))
const formLoading = ref(false)
const defaultData: Partial<LmsTeachingQaReplyReqVO> = {
  id: undefined,
  content: '',
  picUrls: []
}
const formData = ref<Partial<LmsTeachingQaReplyReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  content: [{ required: true, whitespace: true, message: '回复内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(row: LmsCourseQaRespVO, canReply: boolean) {
  resetForm()
  formData.value.id = row.id
  qa.value = row
  replyable.value = canReply
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await replyQa(formData.value as LmsTeachingQaReplyReqVO)
    message.success('回复成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开答疑回复弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" max-height="65vh" scroll width="720">
    <div v-loading="formLoading" data-testid="lms-tqa-reply-dialog">
      <template v-if="qa">
        <QaContent :qa="qa" />
        <div
          v-if="qa.replies?.length"
          class="my-12px rounded-4px bg-[var(--el-fill-color-light)] p-12px"
        >
          <QaContent v-for="reply in qa.replies" :key="reply.id" :qa="reply" class="mb-12px" />
        </div>
      </template>
      <ElForm
        v-if="replyable"
        ref="formRef"
        :model="formData"
        :rules="formRules"
        class="mt-16px"
        label-width="60px"
      >
        <ElFormItem label="回复" prop="content">
          <ElInput
            v-model="formData.content"
            :rows="5"
            maxlength="2000"
            placeholder="请输入回复内容"
            show-word-limit
            type="textarea"
          />
        </ElFormItem>
        <ElFormItem label="图片" prop="picUrls">
          <ImageUpload v-model="formData.picUrls" :max-number="9" multiple />
        </ElFormItem>
      </ElForm>
    </div>
    <template #footer>
      <ElButton v-if="replyable" :disabled="formLoading" type="primary" @click="submitForm">
        回 复
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
