<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { Demo03Grade } from '@/api/infra/demo/demo03/normal'

import { getDemo03GradeByStudentId } from '@/api/infra/demo/demo03/normal'

const formLoading = ref(false)
const formData = ref<Demo03Grade>({})
const formRules = reactive<FormRules<Demo03Grade>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  teacher: [{ required: true, message: '班主任不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 加载学生班级 */
async function load(studentId: number) {
  formLoading.value = true
  try {
    const data = await getDemo03GradeByStudentId(studentId)
    if (data) {
      formData.value = data
    }
  } finally {
    formLoading.value = false
  }
}

/** 校验学生班级 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 获取学生班级 */
function getData() {
  return formData.value
}

defineExpose({ load, validate, getData })
</script>
<template>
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
    <el-form-item label="班主任" prop="teacher">
      <el-input v-model="formData.teacher" placeholder="请输入班主任" />
    </el-form-item>
  </el-form>
</template>
