<!-- 示例提现单新增表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PayDemoWithdrawCreateReqVO } from '@/api/pay/demo/withdraw'

import { createDemoWithdraw } from '@/api/pay/demo/withdraw'
import { yuanToFen } from '@/utils'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = '新增示例提现单'
const formLoading = ref(false)
const defaultData: PayDemoWithdrawCreateReqVO = {
  subject: '',
  price: 0,
  type: 1,
  userName: '',
  userAccount: ''
}
const formData = ref<PayDemoWithdrawCreateReqVO>({ ...defaultData })
const formRules = reactive<FormRules<PayDemoWithdrawCreateReqVO>>({
  subject: [{ required: true, message: '提现标题不能为空', trigger: 'blur' }],
  price: [{ required: true, message: '提现金额不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '提现类型不能为空', trigger: 'change' }],
  userAccount: [{ required: true, message: '收款人账号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open() {
  dialogVisible.value = true
  resetForm()
}

/** 关闭表单 */
function close() {
  dialogVisible.value = false
  resetForm()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) {
    return
  }
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = { ...formData.value }
    data.price = yuanToFen(data.price)
    await createDemoWithdraw(data)
    message.success(t('common.createSuccess'))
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

/** 根据提现类型获取账号输入框的占位符文本 */
function getAccountPlaceholder() {
  if (formData.value.type === 1) {
    return '请输入支付宝账号'
  } else if (formData.value.type === 2) {
    return '请输入微信 openid'
  } else if (formData.value.type === 3) {
    return '请输入钱包编号'
  }
  return '请输入收款人账号'
}

defineExpose({ open, close })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="800px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="提现标题" prop="subject">
        <el-input v-model="formData.subject" placeholder="请输入提现标题" />
      </el-form-item>
      <el-form-item label="提现类型" prop="type">
        <el-radio-group v-model="formData.type">
          <el-radio :value="1">支付宝</el-radio>
          <el-radio :value="2">微信余额</el-radio>
          <el-radio :value="3">钱包</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="提现金额" prop="price">
        <el-input-number
          v-model="formData.price"
          :min="0.01"
          :precision="2"
          :step="0.01"
          placeholder="请输入提现金额"
          style="width: 200px"
        />
      </el-form-item>
      <el-form-item label="收款人账号" prop="userAccount">
        <el-input v-model="formData.userAccount" :placeholder="getAccountPlaceholder()" />
      </el-form-item>
      <el-form-item label="收款人姓名" prop="userName">
        <el-input v-model="formData.userName" placeholder="请输入收款人姓名" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
