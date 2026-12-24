<!-- 租户新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TenantSaveReqVO } from '@/api/system/tenant'

import { createTenant, getTenant, updateTenant } from '@/api/system/tenant'
import { MOBILE_REGEX } from '@/utils'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { TenantPackageSelect } from '@/views/system/tenant/package/components'

defineOptions({ name: 'SystemTenantForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}租户`)
const formLoading = ref(false)
const formData = ref<Partial<TenantSaveReqVO>>(buildDefaultData())
const formRules = reactive<FormRules<TenantSaveReqVO>>({
  name: [{ required: true, message: '租户名不能为空', trigger: 'blur' }],
  packageId: [{ required: true, message: '租户套餐不能为空', trigger: 'change' }],
  contactName: [{ required: true, message: '联系人不能为空', trigger: 'blur' }],
  contactMobile: [
    {
      pattern: MOBILE_REGEX,
      message: '联系手机格式不正确',
      trigger: 'blur'
    }
  ],
  status: [{ required: true, message: '租户状态不能为空', trigger: 'blur' }],
  accountCount: [{ required: true, message: '账号额度不能为空', trigger: 'blur' }],
  expireTime: [{ required: true, message: '过期时间不能为空', trigger: 'blur' }],
  username: [
    { required: true, message: '用户名称不能为空', trigger: 'blur' },
    { min: 4, max: 30, message: '用户名称长度为 4-30 个字符', trigger: 'blur' },
    { pattern: /^[a-zA-Z0-9]+$/, message: '用户名称由数字、字母组成', trigger: 'blur' }
  ],
  password: [
    { required: true, message: '用户密码不能为空', trigger: 'blur' },
    { min: 4, max: 16, message: '密码长度为 4-16 位', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 构建表单默认值，含数组字段，每次返回新对象 */
function buildDefaultData(): Partial<TenantSaveReqVO> {
  return {
    name: undefined,
    packageId: undefined,
    contactName: undefined,
    contactMobile: undefined,
    accountCount: undefined,
    expireTime: undefined,
    websites: [],
    status: CommonStatusEnum.ENABLE,
    // 新增专属
    username: undefined,
    password: undefined
  }
}

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getTenant(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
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
    const data = formData.value as TenantSaveReqVO
    if (data.id) {
      await updateTenant(data)
    } else {
      await createTenant(data)
    }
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
  formData.value = buildDefaultData()
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="50%">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="租户名" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入租户名" />
      </ElFormItem>
      <ElFormItem label="租户套餐" prop="packageId">
        <TenantPackageSelect v-model="formData.packageId" clearable />
      </ElFormItem>
      <ElFormItem label="联系人" prop="contactName">
        <ElInput v-model="formData.contactName" placeholder="请输入联系人" />
      </ElFormItem>
      <ElFormItem label="联系手机" prop="contactMobile">
        <ElInput v-model="formData.contactMobile" placeholder="请输入联系手机" />
      </ElFormItem>
      <ElFormItem v-if="formData.id === undefined" label="用户名称" prop="username">
        <ElInput v-model="formData.username" placeholder="请输入用户名称" />
      </ElFormItem>
      <ElFormItem v-if="formData.id === undefined" label="用户密码" prop="password">
        <ElInput
          v-model="formData.password"
          placeholder="请输入用户密码"
          show-password
          type="password"
        />
      </ElFormItem>
      <ElFormItem label="账号额度" prop="accountCount">
        <ElInputNumber
          v-model="formData.accountCount"
          :min="0"
          controls-position="right"
          placeholder="请输入账号额度"
        />
      </ElFormItem>
      <ElFormItem label="过期时间" prop="expireTime">
        <ElDatePicker
          v-model="formData.expireTime"
          clearable
          placeholder="请选择过期时间"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="绑定域名" prop="websites">
        <ElInputTag
          v-model="formData.websites"
          placeholder="请输入绑定域名，按回车添加"
          class="w-full"
        />
      </ElFormItem>
      <ElFormItem label="租户状态" prop="status">
        <ElRadioGroup v-model="formData.status">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
