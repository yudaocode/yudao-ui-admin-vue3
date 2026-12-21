<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PayWalletUpdateBalanceReqVO } from '@/api/pay/wallet/balance'

import { getUser } from '@/api/member/user'
import { getWallet, updateWalletBalance } from '@/api/pay/wallet/balance'
import { yuanToFen, formatFenToYuan } from '@/utils'

defineOptions({ name: 'UpdateBalanceForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData = {
  id: undefined as number | undefined,
  nickname: undefined as string | undefined,
  balance: '0',
  changeBalance: 0,
  changeType: 1
}
const formData = ref({ ...defaultData })
const formRules = reactive<FormRules>({
  changeBalance: [{ required: true, message: '变动余额不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

const balanceResult = computed(() =>
  formatFenToYuan(
    yuanToFen(formData.value.balance) +
      yuanToFen(formData.value.changeBalance) * formData.value.changeType
  )
) // 变动后的余额

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const user = await getUser(id)
    if (!user) {
      message.error('会员用户不存在')
      dialogVisible.value = false
      return
    }
    const wallet = await getWallet({ userId: user.id! })
    formData.value.id = user.id
    formData.value.nickname = user.nickname
    formData.value.balance = formatFenToYuan(wallet.balance)
    formData.value.changeType = 1 // 默认增加余额
    formData.value.changeBalance = 0 // 变动余额默认 0
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (formData.value.changeBalance <= 0) {
    message.error('变动余额不能为零')
    return
  }
  if (yuanToFen(balanceResult.value) < 0) {
    message.error('变动后的余额不能小于 0')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data: PayWalletUpdateBalanceReqVO = {
      userId: formData.value.id!,
      balance: yuanToFen(formData.value.changeBalance) * formData.value.changeType
    }
    await updateWalletBalance(data)
    message.success(t('common.updateSuccess'))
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
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="修改用户余额" width="600">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
    >
      <ElFormItem label="用户编号" prop="id">
        <ElInput v-model="formData.id" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="用户昵称" prop="nickname">
        <ElInput v-model="formData.nickname" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="变动前余额(元)" prop="balance">
        <ElInput :model-value="formData.balance" class="!w-240px" disabled />
      </ElFormItem>
      <ElFormItem label="变动类型" prop="changeType">
        <ElRadioGroup v-model="formData.changeType">
          <ElRadio :label="1">增加</ElRadio>
          <ElRadio :label="-1">减少</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="变动余额(元)" prop="changeBalance">
        <ElInputNumber
          v-model="formData.changeBalance"
          :min="0"
          :precision="2"
          :step="0.1"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="变动后余额(元)">
        <ElInput :model-value="balanceResult" class="!w-240px" disabled />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
