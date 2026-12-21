<!-- 定时任务新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { JobSaveReqVO } from '@/api/infra/job'

import { createJob, getJob, updateJob } from '@/api/infra/job'
import { CronTab } from '@/components/cron-tab'

defineOptions({ name: 'JobForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}定时任务`)
const formLoading = ref(false)
const defaultData: Partial<JobSaveReqVO> = {
  name: '',
  handlerName: '',
  handlerParam: '',
  cronExpression: '',
  retryCount: undefined,
  retryInterval: undefined,
  monitorTimeout: undefined
}
const formData = ref<Partial<JobSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<JobSaveReqVO>>({
  name: [{ required: true, message: '任务名称不能为空', trigger: 'blur' }],
  handlerName: [{ required: true, message: '处理器的名字不能为空', trigger: 'blur' }],
  cronExpression: [{ required: true, message: 'CRON 表达式不能为空', trigger: 'blur' }],
  retryCount: [{ required: true, message: '重试次数不能为空', trigger: 'blur' }],
  retryInterval: [{ required: true, message: '重试间隔不能为空', trigger: 'blur' }]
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
    formData.value = await getJob(id)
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
    const data = formData.value as JobSaveReqVO
    if (data.id) {
      await updateJob(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createJob(data)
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
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="任务名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入任务名称" />
      </ElFormItem>
      <ElFormItem label="处理器的名字" prop="handlerName">
        <ElInput
          :readonly="formData.id !== undefined"
          v-model="formData.handlerName"
          placeholder="请输入处理器的名字"
        />
      </ElFormItem>
      <ElFormItem label="处理器的参数" prop="handlerParam">
        <ElInput v-model="formData.handlerParam" placeholder="请输入处理器的参数" />
      </ElFormItem>
      <ElFormItem label="CRON 表达式" prop="cronExpression">
        <CronTab v-model="formData.cronExpression" placeholder="请输入 CRON 表达式" />
      </ElFormItem>
      <ElFormItem label="重试次数" prop="retryCount">
        <ElInput
          v-model="formData.retryCount"
          placeholder="请输入重试次数。设置为 0 时，不进行重试"
        />
      </ElFormItem>
      <ElFormItem label="重试间隔" prop="retryInterval">
        <ElInput
          v-model="formData.retryInterval"
          placeholder="请输入重试间隔，单位：毫秒。设置为 0 时，无需间隔"
        />
      </ElFormItem>
      <ElFormItem label="监控超时时间" prop="monitorTimeout">
        <ElInput v-model="formData.monitorTimeout" placeholder="请输入监控超时时间，单位：毫秒" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm" :loading="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
