<!-- 协同账号绑定弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsPartyUserBindReqVO } from '@/api/tms/md/party-user'

import { bindPartyUser } from '@/api/tms/md/party-user'
import { UserSelect } from '@/views/system/user/components'

defineOptions({ name: 'TmsPartyUserForm' })
const props = defineProps<{
  partyType: number // 协同方类型，参见 TmsPartyTypeEnum 枚举
  partyId?: number // 协同方编号
}>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsPartyUserBindReqVO> = { userId: undefined }
const formData = ref<Partial<TmsPartyUserBindReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  userId: [{ required: true, message: '系统用户不能为空', trigger: 'change' }]
})

/** 打开表单 */
function open(partyId?: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.partyType = props.partyType
  formData.value.partyId = partyId ?? props.partyId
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
    await bindPartyUser(formData.value as TmsPartyUserBindReqVO)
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
  <Dialog v-model="dialogVisible" append-to-body title="绑定协同账号" width="480px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="先在「系统管理 / 用户管理」建好账号并手动分配对应门户角色，再回到这里绑定；一个账号只能归属一个协同方。"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="系统用户" prop="userId">
        <UserSelect v-model="formData.userId" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
