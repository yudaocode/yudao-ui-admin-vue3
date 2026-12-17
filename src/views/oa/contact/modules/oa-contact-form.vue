<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'
import type { OaContactRespVO } from '@/api/oa/contact'
import OaContactCategorySelect from './oa-contact-category-select.vue'
import { createContact, getContact, updateContact } from '@/api/oa/contact'

defineOptions({ name: 'OaContactForm' })

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('create') // 表单的类型：create - 新增；update - 修改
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
async function open(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增外部联系人' : '修改外部联系人'
  formType.value = type
  resetForm()

  formLoading.value = true
  try {
    // 修改时，设置数据
    if (id) {
      formData.value = await getContact(id)
    }
  } finally {
    formLoading.value = false
  }
}

const emit = defineEmits<{ success: [] }>()
/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value || formLoading.value) return
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return

  // 提交请求
  formLoading.value = true
  try {
    if (formType.value === 'create') {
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
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <!-- 基础信息 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="姓名" prop="name">
            <el-input v-model.trim="formData.name" placeholder="请输入姓名" maxlength="50" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="分类名称">
            <OaContactCategorySelect v-model="formData.categoryId" class="w-full" />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 联系方式 -->
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="性别">
            <el-radio-group v-model="formData.sex">
              <el-radio :value="1">男</el-radio>
              <el-radio :value="2">女</el-radio>
              <el-radio :value="0">未知</el-radio>
            </el-radio-group>
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="手机号码" prop="mobile">
            <el-input v-model.trim="formData.mobile" placeholder="请输入手机号码" maxlength="20" />
          </el-form-item>
        </el-col>
      </el-row>
      <el-row :gutter="20">
        <el-col :span="12">
          <el-form-item label="邮箱" prop="email">
            <el-input v-model.trim="formData.email" placeholder="请输入邮箱" maxlength="100" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="公司电话">
            <el-input
              v-model.trim="formData.companyPhone"
              placeholder="请输入公司电话"
              maxlength="30"
            />
          </el-form-item>
        </el-col>
      </el-row>
      <!-- 扩展信息 -->
      <el-form-item label="公司名称">
        <el-input
          v-model.trim="formData.companyName"
          placeholder="请输入公司名称"
          maxlength="100"
        />
      </el-form-item>
      <el-form-item label="联系地址">
        <el-input v-model.trim="formData.address" placeholder="请输入联系地址" maxlength="255" />
      </el-form-item>
      <el-form-item label="头像">
        <ImageUpload v-model="formData.avatar" />
      </el-form-item>
      <el-form-item label="备注">
        <el-input
          v-model.trim="formData.remark"
          placeholder="请输入备注"
          type="textarea"
          :rows="3"
          maxlength="500"
        />
      </el-form-item>
    </el-form>
    <!-- 表单操作 -->
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
