<!-- 学员端班级讨论发起讨论表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  LmsPlanDiscussionCreateReqVO,
  LmsPlanDiscussionMemberRespVO
} from '@/api/lms/plan/discussion'

import { createPortalPlanDiscussion } from '@/api/lms/portal/plan'
import { cloneDeep } from '@/utils'
import { PlanDiscussionMemberSelect } from '@/views/lms/plan/components'

defineOptions({ name: 'LmsPortalPlanDiscussionForm' })

defineProps<{ members: LmsPlanDiscussionMemberRespVO[] }>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<LmsPlanDiscussionCreateReqVO> = {
  planId: undefined,
  title: '',
  content: '',
  mentionUserIds: []
}
const formData = ref<Partial<LmsPlanDiscussionCreateReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  title: [{ required: true, whitespace: true, message: '讨论标题不能为空', trigger: 'blur' }],
  content: [{ required: true, whitespace: true, message: '讨论内容不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
function open(planId: number) {
  resetForm()
  formData.value.planId = planId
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
    await createPortalPlanDiscussion(formData.value as LmsPlanDiscussionCreateReqVO)
    message.success('发布成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开发起讨论弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" append-to-body title="发起讨论" width="640">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      data-testid="lms-portal-plan-discussion-form"
      label-width="90px"
    >
      <ElFormItem label="标题" prop="title">
        <ElInput
          v-model="formData.title"
          class="!w-full"
          maxlength="100"
          placeholder="请输入讨论标题"
          show-word-limit
        />
      </ElFormItem>
      <ElFormItem label="内容" prop="content">
        <ElInput
          v-model="formData.content"
          :rows="6"
          class="!w-full"
          maxlength="2000"
          placeholder="请输入讨论内容"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="@提及" prop="mentionUserIds">
        <PlanDiscussionMemberSelect
          v-model="formData.mentionUserIds"
          :options="members"
          class="!w-full"
          placeholder="@提及本班同学、负责人或助教（可多选）"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
