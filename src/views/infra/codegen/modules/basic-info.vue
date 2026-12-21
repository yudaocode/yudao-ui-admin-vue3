<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CodegenTableRespVO } from '@/api/infra/codegen'

import { createEmptyCodegenTableRespVO } from '@/api/infra/codegen'
import { useValidator } from '@/hooks/web/useValidator'

defineOptions({ name: 'InfraCodegenBasicInfoForm' })

const props = defineProps<{
  table?: CodegenTableRespVO // 表定义，由编辑页加载后传入
}>()

const formRef = ref<FormInstance>()
const formData = ref<CodegenTableRespVO>(createEmptyCodegenTableRespVO())
const { required } = useValidator()
const rules = reactive({
  tableName: [required()],
  tableComment: [required()],
  className: [required()],
  author: [required()]
})

/** 校验表单，失败时返回 false */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

watch(
  () => props.table,
  (table) => {
    if (!table) {
      return
    }
    formData.value = table
  },
  {
    deep: true,
    immediate: true
  }
)

defineExpose({ validate })
</script>

<template>
  <ElForm ref="formRef" :model="formData" :rules="rules" label-width="120px">
    <ElRow>
      <ElCol :span="12">
        <ElFormItem label="表名称" prop="tableName">
          <ElInput v-model="formData.tableName" placeholder="请输入仓库名称" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem label="表描述" prop="tableComment">
          <ElInput v-model="formData.tableComment" placeholder="请输入" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem prop="className">
          <template #label>
            <span>
              实体类名称
              <ElTooltip
                content="默认去除表名的前缀。如果存在重复，则需要手动添加前缀，避免 MyBatis 报 Alias 重复的问题。"
                placement="top"
              >
                <Icon class="" icon="ep:question-filled" />
              </ElTooltip>
            </span>
          </template>
          <ElInput v-model="formData.className" placeholder="请输入" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="12">
        <ElFormItem label="作者" prop="author">
          <ElInput v-model="formData.author" placeholder="请输入" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24">
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" :rows="3" type="textarea" />
        </ElFormItem>
      </ElCol>
    </ElRow>
  </ElForm>
</template>
