<!-- 参数配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { ConfigSaveReqVO } from '@/api/infra/config'

import { createConfig, getConfig, updateConfig } from '@/api/infra/config'
import { DICT_TYPE } from '@/utils/constants'
import { getBoolDictOptions } from '@/utils/dict'

defineOptions({ name: 'InfraConfigForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}参数配置`)
const formLoading = ref(false)
const defaultData: Partial<ConfigSaveReqVO> = {
  category: '',
  name: '',
  key: '',
  value: '',
  visible: true,
  remark: ''
}
const formData = ref<Partial<ConfigSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<ConfigSaveReqVO>>({
  category: [
    { required: true, message: '参数分类不能为空', trigger: 'blur' },
    { max: 50, message: '参数分类长度不能超过 50 个字符', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '参数名称不能为空', trigger: 'blur' },
    { max: 100, message: '参数名称长度不能超过 100 个字符', trigger: 'blur' }
  ],
  key: [
    { required: true, message: '参数键名不能为空', trigger: 'blur' },
    { max: 100, message: '参数键名长度不能超过 100 个字符', trigger: 'blur' }
  ],
  value: [
    { required: true, message: '参数键值不能为空', trigger: 'blur' },
    { max: 500, message: '参数键值长度不能超过 500 个字符', trigger: 'blur' }
  ],
  visible: [{ required: true, message: '是否可见不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  resetForm()
  dialogVisible.value = true
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getConfig(id)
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
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as ConfigSaveReqVO
    if (data.id) {
      await updateConfig(data)
    } else {
      await createConfig(data)
    }
    message.success('操作成功')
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
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="80px"
    >
      <ElFormItem label="参数分类" prop="category">
        <ElInput v-model="formData.category" placeholder="请输入参数分类" />
      </ElFormItem>
      <ElFormItem label="参数名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入参数名称" />
      </ElFormItem>
      <ElFormItem label="参数键名" prop="key">
        <ElInput v-model="formData.key" placeholder="请输入参数键名" />
      </ElFormItem>
      <ElFormItem label="参数键值" prop="value">
        <ElInput v-model="formData.value" placeholder="请输入参数键值" />
      </ElFormItem>
      <ElFormItem label="是否可见" prop="visible">
        <ElRadioGroup v-model="formData.visible">
          <ElRadio
            v-for="dict in getBoolDictOptions(DICT_TYPE.INFRA_BOOLEAN_STRING)"
            :key="String(dict.value)"
            :value="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入内容" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
