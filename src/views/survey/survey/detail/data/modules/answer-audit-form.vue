<!-- 答卷审核，只能审核有效答卷；部分失败时展示结果汇总 -->
<script lang="ts" setup>
import type { SurveyAnswerBatchRespVO, SurveyAnswerRespVO } from '@/api/survey/answer'
import type { FormInstance } from 'element-plus'

import { auditSurveyAnswer } from '@/api/survey/answer'
import { cloneDeep } from '@/utils'
import { SurveyAnswerAuditStatusEnum, SurveyAnswerAuditStatusOptions } from '@/utils/constants'

defineOptions({ name: 'SurveyDataAnswerAuditForm' })
const emit = defineEmits<{
  success: []
}>()

const BATCH_SIZE = 100 // 接口的单次上限
const AUDIT_OPTIONS = SurveyAnswerAuditStatusOptions.filter(
  ({ value }) =>
    value === SurveyAnswerAuditStatusEnum.APPROVED || value === SurveyAnswerAuditStatusEnum.REJECTED
)

const message = useMessage()

const dialogVisible = ref(false)
const resultVisible = ref(false)
const formLoading = ref(false)
const rows = ref<SurveyAnswerRespVO[]>([])
const result = ref<SurveyAnswerBatchRespVO>()
const defaultData = {
  auditStatus: SurveyAnswerAuditStatusEnum.APPROVED as number,
  remark: ''
}
const formData = ref(cloneDeep(defaultData))
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(list: SurveyAnswerRespVO[], auditStatus?: number) {
  resetForm()
  rows.value = list
  if (auditStatus !== undefined) {
    formData.value.auditStatus = auditStatus
  }
  dialogVisible.value = true
}

/** 重置表单 */
function resetForm() {
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 提交审核，按接口上限分批并合并结果 */
async function submitForm() {
  const ids = rows.value.map((item) => item.id)
  const { auditStatus, remark } = formData.value
  const total: SurveyAnswerBatchRespVO = { success: 0, failures: [] }
  formLoading.value = true
  try {
    for (let i = 0; i < ids.length; i += BATCH_SIZE) {
      const data = await auditSurveyAnswer({
        ids: ids.slice(i, i + BATCH_SIZE),
        auditStatus,
        remark: remark.trim() || undefined
      })
      total.success += data.success
      total.failures.push(...data.failures)
    }
    dialogVisible.value = false
    if (total.failures.length === 0) {
      message.success(`审核成功，共 ${ids.length} 份`)
    } else {
      result.value = total
      resultVisible.value = true
    }
  } finally {
    // 分批处理中途失败时，前面的批次已经生效，同样需要刷新
    formLoading.value = false
    emit('success')
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="审核答卷" width="520">
    <ElAlert type="info" show-icon :closable="false" class="!mb-16px">
      <template #title>
        将审核 {{ rows.length }} 份答卷，审核结果与意见会展示给填写者，不影响统计、名额与回收数量
      </template>
    </ElAlert>
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" label-width="90px">
      <ElFormItem label="审核结果" prop="auditStatus">
        <ElRadioGroup v-model="formData.auditStatus">
          <ElRadio v-for="item in AUDIT_OPTIONS" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="审核意见" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          maxlength="255"
          show-word-limit
          placeholder="选填；会覆盖原有的处理备注"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">确定</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>

  <!-- 结果汇总 -->
  <Dialog v-model="resultVisible" title="审核结果" width="600">
    <template v-if="result">
      <div class="mb-12px">成功 {{ result.success }} 份，失败 {{ result.failures.length }} 份</div>
      <ElTable :data="result.failures" max-height="320">
        <ElTableColumn label="答卷编号" prop="id" width="180" />
        <ElTableColumn label="失败原因" prop="message" min-width="240" />
      </ElTable>
    </template>
    <template #footer>
      <ElButton type="primary" @click="resultVisible = false">知道了</ElButton>
    </template>
  </Dialog>
</template>
