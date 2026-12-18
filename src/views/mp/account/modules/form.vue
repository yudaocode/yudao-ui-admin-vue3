<!-- 公众号账号新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MpAccountCreateReqVO, MpAccountUpdateReqVO } from '@/api/mp/account'

import { createAccount, getAccount, updateAccount } from '@/api/mp/account'

defineOptions({ name: 'MpAccountForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}公众号账号`)
const formLoading = ref(false)
const formData = ref<MpAccountCreateReqVO & { id?: number }>({
  name: '',
  account: '',
  appId: '',
  appSecret: '',
  token: '',
  aesKey: '',
  remark: ''
})
const formRules = reactive<FormRules<MpAccountCreateReqVO>>({
  name: [{ required: true, message: '名称不能为空', trigger: 'blur' }],
  account: [{ required: true, message: '公众号账号不能为空', trigger: 'blur' }],
  appId: [{ required: true, message: '公众号 appId 不能为空', trigger: 'blur' }],
  appSecret: [{ required: true, message: '公众号密钥不能为空', trigger: 'blur' }],
  token: [{ required: true, message: '公众号 token 不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getAccount(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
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
    const data = formData.value
    if (!formData.value.id) {
      await createAccount(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateAccount(data as MpAccountUpdateReqVO)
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
function resetForm() {
  formData.value = {
    name: '',
    account: '',
    appId: '',
    appSecret: '',
    token: '',
    aesKey: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="120px"
    >
      <el-form-item label="名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名称" />
      </el-form-item>
      <el-form-item label="微信号" prop="account">
        <template #label>
          <span>
            <el-tooltip
              content="在微信公众平台（mp.weixin.qq.com）的菜单 [设置与开发 - 公众号设置 - 账号详情] 中能找到「微信号」"
              placement="top"
            >
              <Icon icon="ep:question-filled" style="vertical-align: middle" />
            </el-tooltip>
            微信号
          </span>
        </template>
        <el-input v-model="formData.account" placeholder="请输入微信号" />
      </el-form-item>
      <el-form-item label="appId" prop="appId">
        <template #label>
          <span>
            <el-tooltip
              content="在微信公众平台（mp.weixin.qq.com）的菜单 [设置与开发 - 公众号设置 - 基本设置] 中能找到「开发者ID(AppID)」"
              placement="top"
            >
              <Icon icon="ep:question-filled" style="vertical-align: middle" />
            </el-tooltip>
            appId
          </span>
        </template>
        <el-input v-model="formData.appId" placeholder="请输入公众号 appId" />
      </el-form-item>
      <el-form-item label="appSecret" prop="appSecret">
        <template #label>
          <span>
            <el-tooltip
              content="在微信公众平台（mp.weixin.qq.com）的菜单 [设置与开发 - 公众号设置 - 基本设置] 中能找到「开发者密码(AppSecret)」"
              placement="top"
            >
              <Icon icon="ep:question-filled" style="vertical-align: middle" />
            </el-tooltip>
            appSecret
          </span>
        </template>
        <el-input v-model="formData.appSecret" placeholder="请输入公众号 appSecret" />
      </el-form-item>
      <el-form-item label="token" prop="token">
        <el-input v-model="formData.token" placeholder="请输入公众号token" />
      </el-form-item>
      <el-form-item label="消息加解密密钥" prop="aesKey">
        <el-input v-model="formData.aesKey" placeholder="请输入消息加解密密钥" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" type="textarea" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
