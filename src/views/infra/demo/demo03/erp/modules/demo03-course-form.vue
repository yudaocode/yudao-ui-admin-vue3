<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { Demo03Course } from '@/api/infra/demo/demo03/erp'

import {
  createDemo03Course,
  getDemo03Course,
  updateDemo03Course
} from '@/api/infra/demo/demo03/erp'

const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}学生课程`)
const formLoading = ref(false)
const defaultData: Demo03Course = {
  id: undefined,
  studentId: undefined,
  name: undefined,
  score: undefined
}
const formData = ref<Demo03Course>({ ...defaultData })
const formRules = reactive<FormRules<Demo03Course>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  score: [{ required: true, message: '分数不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(studentId: number, id?: number) {
  resetForm()
  formData.value.studentId = studentId
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getDemo03Course(id)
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
    if (data.id) {
      await updateDemo03Course(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDemo03Course(data)
      message.success(t('common.createSuccess'))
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
  formData.value = { ...defaultData }
  formRef.value?.clearValidate()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>
<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入名字" />
      </el-form-item>
      <el-form-item label="分数" prop="score">
        <el-input v-model="formData.score" placeholder="请输入分数" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
