<!-- 商品评论回复表单 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { ProductCommentReplyReqVO } from '@/api/mall/product/comment'

import { ElInput } from 'element-plus'

import { replyComment } from '@/api/mall/product/comment'

defineOptions({ name: 'ProductCommentReplyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<ProductCommentReplyReqVO>>({
  id: undefined as number | undefined,
  replyContent: undefined as string | undefined
})
const formRules = reactive({
  replyContent: [{ required: true, message: '回复内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  formData.value.id = id
  dialogVisible.value = true
}

/** 提交回复 */
async function submitReplyForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await replyComment(formData.value as ProductCommentReplyReqVO)
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    id: undefined,
    replyContent: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="回复" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElFormItem label="回复内容" prop="replyContent">
        <ElInput type="textarea" v-model="formData.replyContent" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitReplyForm" type="primary" :disabled="formLoading">确 定 </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
