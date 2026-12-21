<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaContactRespVO } from '@/api/oa/contact'

import { createContact, getContact, updateContact } from '@/api/oa/contact'

import OaContactCategorySelect from './oa-contact-category-select.vue'

defineOptions({ name: 'OaContactForm' })

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaContactRespVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }],
  mobile: [{ required: true, message: '手机号码不能为空', trigger: 'blur' }],
  email: [
    { required: true, message: '邮箱不能为空', trigger: 'blur' },
    { type: 'email', message: '邮箱格式不正确', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = id ? '修改外部联系人' : '新增外部联系人'
  resetForm()

  formLoading.value = true
  try {
    // 修改时，设置数据
    if (id) {
      formData.value.id = id
      formData.value = await getContact(id)
    }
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
  if (formLoading.value) {
    return
  }
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }

  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createContact(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateContact(formData.value)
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
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 创建联系人默认表单数据 */
function createDefaultFormData(): OaContactRespVO {
  return {
    categoryId: undefined,
    name: '',
    sex: 0,
    mobile: '',
    email: '',
    address: '',
    companyName: '',
    companyPhone: '',
    avatar: '',
    remark: ''
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="760px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <!-- 基础信息 -->
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="姓名" prop="name">
            <ElInput v-model.trim="formData.name" placeholder="请输入姓名" maxlength="50" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="分类名称">
            <OaContactCategorySelect v-model="formData.categoryId" class="w-full" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 性别及联系方式 -->
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="性别">
            <ElRadioGroup v-model="formData.sex">
              <ElRadio :value="1">男</ElRadio>
              <ElRadio :value="2">女</ElRadio>
              <ElRadio :value="0">未知</ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="手机号码" prop="mobile">
            <ElInput v-model.trim="formData.mobile" placeholder="请输入手机号码" maxlength="20" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="邮箱" prop="email">
            <ElInput v-model.trim="formData.email" placeholder="请输入邮箱" maxlength="100" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="公司电话">
            <ElInput
              v-model.trim="formData.companyPhone"
              placeholder="请输入公司电话"
              maxlength="30"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 扩展信息 -->
      <ElFormItem label="公司名称">
        <ElInput v-model.trim="formData.companyName" placeholder="请输入公司名称" maxlength="100" />
      </ElFormItem>
      <ElFormItem label="联系地址">
        <ElInput v-model.trim="formData.address" placeholder="请输入联系地址" maxlength="255" />
      </ElFormItem>
      <ElFormItem label="头像">
        <ImageUpload v-model="formData.avatar" />
      </ElFormItem>
      <ElFormItem label="备注">
        <ElInput
          v-model.trim="formData.remark"
          placeholder="请输入备注"
          type="textarea"
          :rows="3"
          maxlength="500"
        />
      </ElFormItem>
    </ElForm>
    <!-- 表单操作 -->
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
