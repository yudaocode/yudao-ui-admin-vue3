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
  <ElForm
    ref="formRef"
    :model="formData"
    :rules="formRules"
    v-loading="formLoading"
    label-width="0px"
    :inline-message="true"
  >
    <ElTable :data="formData" class="-mt-10px">
      <ElTableColumn label="序号" type="index" width="100" />
      <ElTableColumn label="名字" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.name`" :rules="formRules.name" class="mb-0px!">
            <ElInput v-model="row.name" placeholder="请输入名字" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="分数" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.score`" :rules="formRules.score" class="mb-0px!">
            <ElInput v-model="row.score" placeholder="请输入分数" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <ElButton @click="handleRemove($index)" link>—</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ElForm>
  <ElRow justify="center" class="mt-3">
    <ElButton @click="handleAdd" round>+ 添加学生课程</ElButton>
  </ElRow>
</template>
