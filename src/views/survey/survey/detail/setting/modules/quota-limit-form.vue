<!-- 修改名额：单个可改上限与满额策略，多个只改上限 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  SurveyOptionQuotaRespVO,
  SurveyOptionQuotaUpdateListRespVO
} from '@/api/survey/survey/option-quota'
import type { SurveySlot } from '@/views/survey/components/schema'

import { updateSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { SurveyQuotaFullStrategyEnum } from '@/utils/constants'
import { getSlotKey } from '@/views/survey/components/schema'
import { getQuotaLabel } from '@/views/survey/utils'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyQuotaLimitForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { questions, setting } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const rows = ref<SurveyOptionQuotaRespVO[]>([])
const conflicts = ref<SurveyOptionQuotaUpdateListRespVO['conflicts']>([]) // 上限小于已用数而未修改的名额
const defaultData: { fullStrategy: number; limitCount?: number } = {
  limitCount: undefined,
  fullStrategy: SurveyQuotaFullStrategyEnum.DISABLE_OPTION
}
const formData = ref({ ...defaultData })
const formRules: FormRules = {
  limitCount: [{ required: true, message: '名额上限不能为空', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()

/** 获取名额名称 */
function getSlotLabel(row: SurveySlot) {
  return getQuotaLabel(row, questions.value.find((item) => item.key === row.questionKey)?.question)
}

/** 打开表单 */
function open(data: SurveyOptionQuotaRespVO[]) {
  resetForm()
  rows.value = data
  formData.value = {
    limitCount: data.length === 1 ? data[0].limitCount : undefined,
    fullStrategy: data[0].fullStrategy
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
    const data = await updateSurveyOptionQuotaList({
      surveyId: setting.value.surveyId,
      ids: rows.value.map((item) => item.id),
      limitCount: formData.value.limitCount as number,
      fullStrategy: rows.value.length === 1 ? formData.value.fullStrategy : undefined
    })
    conflicts.value = data.conflicts
    // 发送操作成功的事件
    emit('success')
    if (conflicts.value.length === 0) {
      message.success('操作成功')
      dialogVisible.value = false
    }
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  conflicts.value = []
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="rows.length === 1 ? '修改名额' : `批量修改 ${rows.length} 个名额`"
    width="520"
  >
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <template v-if="rows.length === 1">
        <ElFormItem label="名额">{{ getSlotLabel(rows[0]) }}</ElFormItem>
        <ElFormItem label="已用">{{ rows[0].usedCount }}</ElFormItem>
      </template>
      <ElFormItem label="名额上限" prop="limitCount">
        <ElInputNumber
          v-model="formData.limitCount"
          :min="0"
          :max="999999"
          :precision="0"
          controls-position="right"
          class="!w-full"
        />
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          0 表示关闭，不能小于已用数
        </div>
      </ElFormItem>
      <ElFormItem v-if="rows.length === 1" label="满额后">
        <ElRadioGroup v-model="formData.fullStrategy">
          <ElRadio :value="SurveyQuotaFullStrategyEnum.DISABLE_OPTION">该项不可再选</ElRadio>
          <ElRadio :value="SurveyQuotaFullStrategyEnum.STOP_COLLECT">整份问卷停止收集</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <ElAlert
      v-if="conflicts.length > 0"
      type="warning"
      show-icon
      :closable="false"
      :title="`以下 ${conflicts.length} 个名额的已用数大于新上限，未修改${rows.length > conflicts.length ? '；其余已修改' : ''}`"
    >
      <div v-for="item in conflicts" :key="getSlotKey(item)">
        {{ getSlotLabel(item) }}：已用 {{ item.usedCount }}
      </div>
    </ElAlert>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
