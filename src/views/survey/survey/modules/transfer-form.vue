<!-- 问卷转交负责人 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyRespVO, SurveyTransferOwnerReqVO } from '@/api/survey/survey'

import { transferSurveyOwner } from '@/api/survey/survey'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'SurveyTransferForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const survey = ref<SurveyRespVO>()
const defaultData: Partial<SurveyTransferOwnerReqVO> = {
  id: undefined,
  newOwnerId: undefined,
  keepCollaborator: true
}
const formData = ref<Partial<SurveyTransferOwnerReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<SurveyTransferOwnerReqVO>>({
  newOwnerId: [
    { required: true, message: '新负责人不能为空', trigger: 'change' },
    {
      validator: (_rule, value: number | undefined, callback) => {
        if (value !== undefined && value === survey.value?.ownerId) {
          callback(new Error('该用户已是负责人'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(row: SurveyRespVO) {
  resetForm()
  survey.value = row
  formData.value.id = row.id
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
    await transferSurveyOwner(formData.value as SurveyTransferOwnerReqVO)
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="转交负责人" width="520" destroy-on-close>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="问卷">{{ survey?.title }}</ElFormItem>
      <ElFormItem label="当前负责人">{{ survey?.ownerName }}</ElFormItem>
      <ElFormItem label="新负责人" prop="newOwnerId">
        <UserSelect v-model="formData.newOwnerId" placeholder="请选择新负责人" />
      </ElFormItem>
      <ElFormItem label="原负责人" prop="keepCollaborator">
        <ElCheckbox v-model="formData.keepCollaborator">保留为读写协作者</ElCheckbox>
      </ElFormItem>
    </ElForm>
    <ElAlert
      type="warning"
      :closable="false"
      show-icon
      title="转交后，协作者管理、删除等操作归新负责人所有，问卷分组保持不变。"
    />
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
