<!-- 常用摘要新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsDigestRespVO, FmsDigestSaveReqVO } from '@/api/fms/config/digest'

import { createDigest, updateDigest } from '@/api/fms/config/digest'

defineOptions({ name: 'FmsDigestForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}常用摘要`)
const formLoading = ref(false)
const formData = ref<FmsDigestSaveReqVO>({
  id: undefined,
  accountSetId: 0,
  content: ''
})
const formRules = reactive<FormRules>({
  content: [{ required: true, message: '摘要内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(_type: string, accountSetId: number, row?: FmsDigestRespVO) {
  dialogVisible.value = true
  resetForm(accountSetId)
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
  }
  nextTick(() => formRef.value?.clearValidate())
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate()
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createDigest(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateDigest(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(accountSetId: number) {
  formData.value = { id: undefined, accountSetId, content: '' }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="620px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <el-form-item label="摘要内容" prop="content">
        <el-input
          v-model="formData.content"
          :rows="4"
          maxlength="500"
          placeholder="请输入摘要内容"
          show-word-limit
          type="textarea"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
