<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import { eliminateRecruitCandidate } from '@/api/hrm/recruit/candidate'
import { useBatchOperation } from '@/views/hrm/utils'
import { RecruitEliminateReasonSelect } from '@/views/hrm/recruit/setting/eliminate/components'

defineOptions({ name: 'HrmRecruitCandidateEliminateForm' })

const emit = defineEmits<{
  success: []
}>()

const message = useMessage()
const { t } = useI18n()
const { executeBatch } = useBatchOperation()

const dialogVisible = ref(false)
const formLoading = ref(false)
const batchMode = ref(false)
const candidateIds = ref<number[]>([])
const candidateName = ref('') // 单个候选人姓名
const formData = reactive({
  eliminate: '',
  remark: ''
})
const formRules = reactive<FormRules>({
  eliminate: [
    { required: true, message: '淘汰原因不能为空', trigger: 'change' },
    { max: 255, message: '淘汰原因不能超过 255 个字符', trigger: 'change' }
  ],
  remark: [{ max: 255, message: '备注不能超过 255 个字符', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(ids: number | number[], name = '') {
  const isBatch = Array.isArray(ids)
  batchMode.value = isBatch
  candidateIds.value = isBatch ? [...ids] : [ids]
  candidateName.value = name
  resetForm()
  dialogVisible.value = true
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
    if (!batchMode.value) {
      await eliminateRecruitCandidate({
        id: candidateIds.value[0],
        eliminate: formData.eliminate,
        remark: formData.remark
      })
      message.success(t('common.updateSuccess'))
    } else {
      const hasSuccess = await executeBatch(
        candidateIds.value.map((id) =>
          eliminateRecruitCandidate({
            id,
            eliminate: formData.eliminate,
            remark: formData.remark
          })
        )
      )
      if (!hasSuccess) {
        return
      }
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
  Object.assign(formData, { eliminate: '', remark: '' })
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="batchMode ? '批量淘汰候选人' : '淘汰候选人'" width="560">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElFormItem label="候选人">
        <ElInput
          :model-value="batchMode ? `已选择 ${candidateIds.length} 人` : candidateName"
          disabled
        />
      </ElFormItem>
      <ElFormItem label="淘汰原因" prop="eliminate">
        <RecruitEliminateReasonSelect v-model="formData.eliminate" class="!w-1/1" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="255"
          placeholder="请输入备注"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="danger" @click="submitForm">确认淘汰</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
