<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import { FormRules } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

const modelData = defineModel<any>()

const formRef = ref<FormInstance>()
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '流程标识不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '流程名称不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})

/** 表单校验 */
async function validate() {
  return (await formRef.value?.validate(() => undefined)) ?? false
}

defineExpose({
  validate
})
</script>

<template>
  <ElForm ref="formRef" :model="modelData" :rules="formRules" label-width="120px">
    <ElRow>
      <ElCol :span="24">
        <ElFormItem label="流程标识" prop="code">
          <ElInput v-model="modelData.code" placeholder="请输入流程标识" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24">
        <ElFormItem label="流程名称" prop="name">
          <ElInput v-model="modelData.name" placeholder="请输入流程名称" />
        </ElFormItem>
      </ElCol>
      <ElCol :span="24">
        <ElFormItem label="状态" prop="status">
          <ElSelect v-model="modelData.status" placeholder="请选择状态">
            <ElOption
              v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
              :key="dict.value"
              :label="dict.label"
              :value="dict.value"
            />
          </ElSelect>
        </ElFormItem>
      </ElCol>
      <ElCol :span="24">
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="modelData.remark" :rows="2" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElCol>
    </ElRow>
  </ElForm>
</template>
