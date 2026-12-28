<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { sendManagerChannelMessage } from '@/api/im/manager/channel/message'
import { UserDialogSelect } from '@/views/system/user/components'

import { ChannelSelect } from '../../components'
import { MaterialSelect } from '../../material/components'

defineOptions({ name: 'ImChannelMessageSendForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({
  channelId: undefined as number | undefined,
  materialId: undefined as number | undefined,
  receiverUserType: 'all' as 'all' | 'users', // 接收用户类型：全员 / 指定用户
  receiverUserIds: [] as number[]
})
const formRules = reactive({
  channelId: [{ required: true, message: '请选择频道', trigger: 'change' }],
  materialId: [{ required: true, message: '请选择素材', trigger: 'change' }],
  receiverUserIds: [{ required: true, message: '请至少选择一个接收用户', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 接收用户变化时重新校验 */
async function handleReceiverUserChange() {
  await formRef.value?.validateField('receiverUserIds', () => undefined)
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
    await sendManagerChannelMessage({
      materialId: formData.value.materialId!,
      receiverUserIds:
        formData.value.receiverUserType === 'users' ? formData.value.receiverUserIds : undefined
    })
    message.success('推送成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    channelId: undefined,
    materialId: undefined,
    receiverUserType: 'all',
    receiverUserIds: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="立即推送频道消息" v-model="dialogVisible" width="640">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElFormItem label="所属频道" prop="channelId">
        <ChannelSelect v-model="formData.channelId" placeholder="请选择频道（用于加载素材）" />
      </ElFormItem>
      <ElFormItem label="素材" prop="materialId">
        <MaterialSelect
          v-model="formData.materialId"
          :channel-id="formData.channelId"
          placeholder="请选择素材"
        />
      </ElFormItem>
      <ElFormItem label="受众">
        <ElRadioGroup v-model="formData.receiverUserType">
          <ElRadio value="all">全员</ElRadio>
          <ElRadio value="users">指定用户</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem
        v-if="formData.receiverUserType === 'users'"
        label="接收用户"
        prop="receiverUserIds"
      >
        <UserDialogSelect
          v-model="formData.receiverUserIds"
          :multiple="true"
          placeholder="请选择接收用户"
          @change="handleReceiverUserChange"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确认推送</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
