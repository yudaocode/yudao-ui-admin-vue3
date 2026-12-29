<!-- 答卷作废与恢复，处理后展示结果汇总 -->
<script lang="ts" setup>
import type { SurveyAnswerUpdateStatusRespVO, SurveyAnswerRespVO } from '@/api/survey/answer'
import type { FormInstance, FormRules } from 'element-plus'

import { updateSurveyAnswerStatus } from '@/api/survey/answer'
import { SurveyAnswerStatusEnum } from '@/utils/constants'

defineOptions({ name: 'SurveyDataAnswerStatusForm' })
const emit = defineEmits<{
  success: []
}>()

const BATCH_SIZE = 100 // 接口的单次上限

const message = useMessage()

const dialogVisible = ref(false)
const resultVisible = ref(false)
const loading = ref(false)
const status = ref<number>(SurveyAnswerStatusEnum.INVALID)
const rows = ref<SurveyAnswerRespVO[]>([])
const result = ref<SurveyAnswerUpdateStatusRespVO>()
const formRef = ref<FormInstance>()
const formData = reactive({ remark: '' })

const invalid = computed(() => status.value === SurveyAnswerStatusEnum.INVALID)
const actionName = computed(() => (invalid.value ? '作废' : '恢复'))
const formRules = computed<FormRules>(() => ({
  remark: [
    {
      required: invalid.value,
      message: invalid.value ? '作废原因不能为空' : '备注不能全为空白',
      trigger: 'blur',
      whitespace: true
    }
  ]
}))
const summary = computed(() => {
  const data = result.value
  return data
    ? [
        { label: '成功', value: data.success },
        {
          label: '跳过',
          value: data.skipped,
          tip: '状态不需要变更，如已作废或被甄别'
        },
        { label: '失败', value: data.failures.length }
      ]
    : []
})

/** 打开弹窗 */
function open(targetStatus: number, list: SurveyAnswerRespVO[]) {
  status.value = targetStatus
  rows.value = list
  formData.remark = ''
  dialogVisible.value = true
}

/** 更新状态，按接口上限分批并合并结果 */
async function updateStatus(ids: number[], remark: string) {
  const total: SurveyAnswerUpdateStatusRespVO = { success: 0, skipped: 0, failures: [] }
  for (let i = 0; i < ids.length; i += BATCH_SIZE) {
    const data = await updateSurveyAnswerStatus({
      ids: ids.slice(i, i + BATCH_SIZE),
      status: status.value,
      remark
    })
    total.success += data.success
    total.skipped += data.skipped
    total.failures.push(...data.failures)
  }
  return total
}

/** 提交 */
async function submitForm() {
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const ids = rows.value.map((item) => item.id)
  const { remark } = formData
  loading.value = true
  try {
    result.value = await updateStatus(ids, remark)
    dialogVisible.value = false
    if (result.value.success === ids.length) {
      message.success(`${actionName.value}成功，共 ${ids.length} 份`)
    } else {
      resultVisible.value = true
    }
  } finally {
    // 分批处理中途失败时，前面的批次已经生效，同样需要刷新
    loading.value = false
    emit('success')
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`${actionName}答卷`" width="520">
    <ElAlert type="warning" show-icon :closable="false" class="!mb-16px">
      <template #title>
        <template v-if="invalid">
          将作废 {{ rows.length }} 份答卷，作废后不计入统计，并释放占用的名额与填写次数
        </template>
        <template v-else>
          将恢复 {{ rows.length }} 份答卷，恢复后重新计入统计，并占用名额与填写次数，不足时会失败
        </template>
      </template>
    </ElAlert>
    <ElForm
      ref="formRef"
      v-loading="loading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem :label="invalid ? '作废原因' : '备注'" prop="remark">
        <ElInput
          v-model="formData.remark"
          type="textarea"
          :rows="3"
          maxlength="255"
          show-word-limit
          :placeholder="invalid ? '请输入作废原因' : '选填'"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :type="invalid ? 'danger' : 'primary'" :loading="loading" @click="submitForm">
        确定{{ actionName }}
      </ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>

  <!-- 结果汇总 -->
  <Dialog v-model="resultVisible" :title="`${actionName}结果`" width="600">
    <div class="mb-16px grid grid-cols-3 gap-12px">
      <div
        v-for="item in summary"
        :key="item.label"
        class="rounded-4px bg-[var(--el-fill-color-lighter)] p-12px"
      >
        <div class="text-13px text-[var(--el-text-color-secondary)]">{{ item.label }}</div>
        <div class="text-20px font-600">{{ item.value }}</div>
        <div v-if="item.tip" class="text-12px text-[var(--el-text-color-secondary)]">
          {{ item.tip }}
        </div>
      </div>
    </div>
    <ElTable v-if="result?.failures.length" :data="result.failures" max-height="320">
      <ElTableColumn label="答卷编号" prop="id" width="140" />
      <ElTableColumn label="失败原因" prop="message" min-width="240" />
    </ElTable>
    <template #footer>
      <ElButton type="primary" @click="resultVisible = false">知道了</ElButton>
    </template>
  </Dialog>
</template>
