<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { Demo03Course } from '@/api/infra/demo/demo03/normal'

import { getDemo03CourseListByStudentId } from '@/api/infra/demo/demo03/normal'

const formLoading = ref(false)
const formData = ref<Demo03Course[]>([])
const formRules = reactive<FormRules<Demo03Course>>({
  name: [{ required: true, message: '名字不能为空', trigger: 'blur' }],
  score: [{ required: true, message: '分数不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 加载学生课程 */
async function load(studentId: number) {
  formLoading.value = true
  try {
    formData.value = await getDemo03CourseListByStudentId(studentId)
  } finally {
    formLoading.value = false
  }
}

/** 添加学生课程 */
function handleAdd() {
  formData.value.push({ id: undefined, name: undefined, score: undefined })
}

/** 移除学生课程 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 校验学生课程 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 获取学生课程 */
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
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
  >
    <el-table :data="formData" class="-mt-10px">
      <el-table-column label="序号" type="index" width="100" />
      <el-table-column label="名字" min-width="150">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.name`" :rules="formRules.name" class="mb-0px!">
            <el-input v-model="row.name" placeholder="请输入名字" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column label="分数" min-width="150">
        <template #default="{ row, $index }">
          <el-form-item :prop="`${$index}.score`" :rules="formRules.score" class="mb-0px!">
            <el-input v-model="row.score" placeholder="请输入分数" />
          </el-form-item>
        </template>
      </el-table-column>
      <el-table-column align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <el-button @click="handleRemove($index)" link>—</el-button>
        </template>
      </el-table-column>
    </el-table>
  </el-form>
  <el-row justify="center" class="mt-3">
    <el-button @click="handleAdd" round>+ 添加学生课程</el-button>
  </el-row>
</template>
