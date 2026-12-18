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
  if (!formRef.value) {
    return false
  }
  return await formRef.value.validate(() => undefined)
}

/** 同步父页面传入的表定义 */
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
  <el-form ref="formRef" :model="formData" :rules="rules" label-width="120px">
    <el-row>
      <el-col :span="12">
        <el-form-item label="表名称" prop="tableName">
          <el-input v-model="formData.tableName" placeholder="请输入仓库名称" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="表描述" prop="tableComment">
          <el-input v-model="formData.tableComment" placeholder="请输入" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item prop="className">
          <template #label>
            <span>
              实体类名称
              <el-tooltip
                content="默认去除表名的前缀。如果存在重复，则需要手动添加前缀，避免 MyBatis 报 Alias 重复的问题。"
                placement="top"
              >
                <Icon class="" icon="ep:question-filled" />
              </el-tooltip>
            </span>
          </template>
          <el-input v-model="formData.className" placeholder="请输入" />
        </el-form-item>
      </el-col>
      <el-col :span="12">
        <el-form-item label="作者" prop="author">
          <el-input v-model="formData.author" placeholder="请输入" />
        </el-form-item>
      </el-col>
      <el-col :span="24">
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" :rows="3" type="textarea" />
        </el-form-item>
      </el-col>
    </el-row>
  </el-form>
</template>
