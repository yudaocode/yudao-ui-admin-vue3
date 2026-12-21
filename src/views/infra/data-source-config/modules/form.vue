<!-- 数据源配置新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { DataSourceConfigSaveReqVO } from '@/api/infra/data-source-config'

import {
  createDataSourceConfig,
  getDataSourceConfig,
  updateDataSourceConfig
} from '@/api/infra/data-source-config'

defineOptions({ name: 'InfraDataSourceConfigForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}数据源配置`)
const formLoading = ref(false)
const defaultData: Partial<DataSourceConfigSaveReqVO> = {
  name: '',
  url: '',
  username: '',
  password: ''
}
const formData = ref<Partial<DataSourceConfigSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<DataSourceConfigSaveReqVO>>({
  name: [{ required: true, message: '数据源名称不能为空', trigger: 'blur' }],
  url: [{ required: true, message: '数据源连接不能为空', trigger: 'blur' }],
  username: [{ required: true, message: '用户名不能为空', trigger: 'blur' }],
  password: [{ required: true, message: '密码不能为空', trigger: 'blur' }]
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
    formData.value = await getDataSourceConfig(id)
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
    const data = formData.value as DataSourceConfigSaveReqVO
    if (data.id) {
      await updateDataSourceConfig(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createDataSourceConfig(data)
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
  <Dialog v-model="dialogVisible" :title="title">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="数据源名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入数据源名称" />
      </ElFormItem>
      <ElFormItem label="数据源连接" prop="url">
        <ElInput v-model="formData.url" placeholder="请输入数据源连接" />
      </ElFormItem>
      <ElFormItem label="用户名" prop="username">
        <ElInput v-model="formData.username" placeholder="请输入用户名" />
      </ElFormItem>
      <ElFormItem label="密码" prop="password">
        <ElInput v-model="formData.password" placeholder="请输入密码" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
