<!-- 计划公告发布和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPlanNoticeRespVO, LmsPlanNoticeSaveReqVO } from '@/api/lms/plan/notice'

import { createPlanNotice, updatePlanNotice } from '@/api/lms/plan/notice'

defineOptions({ name: 'LmsPlanNoticeForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (formData.value.id ? '编辑公告' : '发布公告'))
const formLoading = ref(false)
const defaultData: Partial<LmsPlanNoticeSaveReqVO> = {
  id: undefined,
  planId: undefined,
  title: '',
  content: '',
  top: false,
  sendNotify: true
}
const formData = ref<Partial<LmsPlanNoticeSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  title: [{ required: true, whitespace: true, message: '公告标题不能为空', trigger: 'blur' }],
  content: [{ required: true, whitespace: true, message: '公告内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单，传入公告时为编辑 */
function open(planId: number, row?: LmsPlanNoticeRespVO) {
  resetForm()
  formData.value.planId = planId
  if (row) {
    formData.value = {
      id: row.id,
      planId: row.planId,
      title: row.title,
      content: row.content,
      top: row.top
    }
  }
  dialogVisible.value = true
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
    const data = formData.value as LmsPlanNoticeSaveReqVO
    if (data.id) {
      await updatePlanNotice(data)
      message.success('更新成功')
    } else {
      await createPlanNotice(data)
      message.success('发布成功')
    }
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开公告表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" append-to-body width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-plan-notice-form"
      label-width="110px"
    >
      <ElFormItem label="公告标题" prop="title">
        <ElInput
          v-model="formData.title"
          class="!w-full"
          maxlength="100"
          placeholder="请输入公告标题"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem label="公告内容" prop="content">
        <ElInput
          v-model="formData.content"
          :rows="8"
          class="!w-full"
          maxlength="2000"
          placeholder="请输入公告内容"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="置顶" prop="top">
        <ElSwitch v-model="formData.top" />
      </ElFormItem>
      <ElFormItem v-if="!formData.id" label="同步广播" prop="sendNotify">
        <template #label>
          <Tooltip message="开启后将向班内全部在训学员发送站内信" title="同步广播" />
        </template>
        <ElSwitch v-model="formData.sendNotify" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
