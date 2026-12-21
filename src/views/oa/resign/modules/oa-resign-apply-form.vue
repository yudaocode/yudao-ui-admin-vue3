<script setup lang="ts">
import type { OaResignApplyRespVO } from '@/api/oa/resign'
import type { FormInstance, FormRules } from 'element-plus'
import { createResignApply, getResignApply, updateResignApply } from '@/api/oa/resign'
import { UserDialogSelect } from '@/views/system/user/components'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'OaResignApplyForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formData = ref<OaResignApplyRespVO>({ hasPendingReimbursement: false })
const formRules = reactive<FormRules>({
  unfinishedWork: [{ required: true, message: '未完成事宜不能为空', trigger: 'blur' }],
  title: [{ required: true, message: '标题不能为空', trigger: 'blur' }],
  urgency: [{ required: true, message: '紧急程度不能为空', trigger: 'change' }],
  handoverUserId: [{ required: true, message: '工作交接人不能为空', trigger: 'change' }],
  reason: [{ required: true, message: '申请原因不能为空', trigger: 'blur' }],
  hasPendingReimbursement: [
    { required: true, message: '是否有费用报销未完成不能为空', trigger: 'change' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t(id ? 'action.update' : 'action.create')
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getResignApply(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    if (!formData.value.id) {
      await createResignApply(formData.value)
      message.success(t('common.createSuccess'))
    } else {
      await updateResignApply(formData.value)
      message.success(t('common.updateSuccess'))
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
  formData.value = { hasPendingReimbursement: false }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="800px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="180px"
    >
      <ElFormItem label="标题" prop="title">
        <ElInput v-model="formData.title" placeholder="请输入标题" maxlength="255" />
      </ElFormItem>
      <ElFormItem label="紧急程度" prop="urgency">
        <ElSelect v-model="formData.urgency" placeholder="请选择紧急程度" class="!w-full">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_APPLY_URGENCY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="工作交接人" prop="handoverUserId">
        <UserDialogSelect v-model="formData.handoverUserId" placeholder="请选择工作交接人" />
      </ElFormItem>
      <ElFormItem label="未完成事宜" prop="unfinishedWork">
        <ElInput
          v-model="formData.unfinishedWork"
          placeholder="请输入未完成事宜"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="申请原因" prop="reason">
        <ElInput
          v-model="formData.reason"
          maxlength="5000"
          placeholder="请输入申请原因"
          type="textarea"
          :rows="3"
        />
      </ElFormItem>
      <ElFormItem label="是否有费用报销未完成" prop="hasPendingReimbursement">
        <ElCheckbox v-model="formData.hasPendingReimbursement">有费用报销未完成</ElCheckbox>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保 存</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
