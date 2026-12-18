<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { PmsWorkItemLabelSaveReqVO } from '@/api/pms/pm/workitem/label'

import {
  createWorkItemLabel,
  getWorkItemLabelList,
  updateWorkItemLabel
} from '@/api/pms/pm/workitem/label'

defineOptions({ name: 'PmsWorkItemLabelForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}标签`)
const formLoading = ref(false)
const formData = ref<PmsWorkItemLabelSaveReqVO>(getDefaultFormData())
const formRules = reactive<FormRules<PmsWorkItemLabelSaveReqVO>>({
  name: [{ required: true, message: '请输入标签名称', trigger: 'blur' }],
  color: [{ required: true, message: '请选择标签颜色', trigger: 'change' }]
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
  try {
    const label = (await getWorkItemLabelList()).find((item) => item.id === id)
    if (label) {
      formData.value = { ...label }
    }
  } catch (error) {
    dialogVisible.value = false
    throw error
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
    if (formData.value.id) {
      await updateWorkItemLabel(formData.value)
      message.success('更新成功')
    } else {
      await createWorkItemLabel(formData.value)
      message.success('创建成功')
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
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得默认表单数据 */
function getDefaultFormData(): PmsWorkItemLabelSaveReqVO {
  return {
    name: '',
    color: '#409EFF'
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="460px">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="80px">
      <el-form-item label="标签名称" prop="name">
        <el-input v-model="formData.name" maxlength="50" placeholder="请输入标签名称" />
      </el-form-item>
      <el-form-item label="标签颜色" prop="color">
        <el-color-picker v-model="formData.color" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
