<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmSalaryChangeTemplateRespVO } from '@/api/hrm/salary/config/change-template'
import {
  createSalaryChangeTemplate,
  getSalaryChangeTemplate,
  updateSalaryChangeTemplate
} from '@/api/hrm/salary/config/change-template'

import { SalaryChangeOptionSelect } from '../../option/components'

defineOptions({ name: 'HrmSalaryChangeTemplateForm' })

const emit = defineEmits<{
  success: []
}>()

const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<HrmSalaryChangeTemplateRespVO>(createDefaultFormData())
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '模板名称不能为空', trigger: 'blur' }],
  options: [{ required: true, message: '调薪项配置不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const optionSelectRef = ref<InstanceType<typeof SalaryChangeOptionSelect>>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSalaryChangeTemplate(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
  // 初始化调薪项选择器
  await nextTick()
  await optionSelectRef.value?.init(!id)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createSalaryChangeTemplate(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateSalaryChangeTemplate(formData.value)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 创建表单默认值 */
function createDefaultFormData(): HrmSalaryChangeTemplateRespVO {
  return {
    name: '',
    defaultStatus: false,
    options: []
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = createDefaultFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="720px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <!-- 基本信息 -->
      <el-form-item label="模板名称" prop="name">
        <el-input v-model="formData.name" maxlength="64" placeholder="请输入模板名称" />
      </el-form-item>
      <el-form-item label="默认模板" prop="defaultStatus">
        <el-switch v-model="formData.defaultStatus" />
      </el-form-item>
      <el-form-item label="调薪项" prop="options">
        <SalaryChangeOptionSelect ref="optionSelectRef" v-model="formData.options" />
      </el-form-item>
    </el-form>
    <!-- 表单按钮 -->
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
