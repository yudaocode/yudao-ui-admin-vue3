<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  FmsClosingSchemeRespVO,
  FmsProfitLossSettingsSaveReqVO
} from '@/api/fms/closing/scheme'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'

import dayjs from 'dayjs'

import { saveProfitLossSettings } from '@/api/fms/closing/scheme'
import { DICT_TYPE, FMS_CLOSING_VOUCHER_TYPE, FMS_SUBJECT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { FmsVoucherWordSelect } from '@/views/fms/config/voucher-word/components'

defineOptions({ name: 'FmsProfitLossSettingsForm' })

const voucherTypeOptions = getIntDictOptions(DICT_TYPE.FMS_CLOSING_VOUCHER_TYPE)

/** 结转损益设置表单数据，新增时凭证字和科目尚未选择 */
type ProfitLossSettingsFormData = Omit<
  FmsProfitLossSettingsSaveReqVO,
  | 'voucherWordId'
  | 'priorYearAdjustmentSubjectId'
  | 'adjustmentClosingSubjectId'
  | 'otherClosingSubjectId'
> & {
  voucherWordId?: number
  priorYearAdjustmentSubjectId?: number
  adjustmentClosingSubjectId?: number
  otherClosingSubjectId?: number
}

const props = defineProps<{
  accountSetId: number
  month: string
  subjects: FmsSubjectRespVO[]
  voucherWords: FmsVoucherWordRespVO[]
}>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const voucherDate = ref('')
const profitLossSubjects = computed(() =>
  props.subjects.filter((item) => item.type === FMS_SUBJECT_TYPE.PROFIT_LOSS)
)
const closingSubjects = computed(() =>
  props.subjects.filter((item) => item.type !== FMS_SUBJECT_TYPE.PROFIT_LOSS)
) // 非损益类科目列表
const formData = reactive<ProfitLossSettingsFormData>(createDefaultForm())
const formRules = reactive<FormRules>({
  voucherWordId: [{ required: true, message: '凭证字不能为空', trigger: 'change' }],
  digest: [
    { required: true, message: '凭证摘要不能为空', trigger: 'blur' },
    { max: 500, message: '凭证摘要长度不能超过 500 个字符', trigger: 'blur' }
  ],
  voucherType: [{ required: true, message: '凭证分类不能为空', trigger: 'change' }],
  priorYearAdjustmentSubjectId: [
    { required: true, message: '以前年度损益调整科目不能为空', trigger: 'change' }
  ],
  adjustmentClosingSubjectId: [
    { required: true, message: '以前年度损益调整结转科目不能为空', trigger: 'change' }
  ],
  otherClosingSubjectId: [
    { required: true, message: '其他损益结转科目不能为空', trigger: 'change' }
  ]
})

/** 创建默认表单数据 */
function createDefaultForm(): ProfitLossSettingsFormData {
  return {
    accountSetId: props.accountSetId,
    voucherWordId: undefined,
    digest: '结转损益',
    voucherType: FMS_CLOSING_VOUCHER_TYPE.COMBINED_GAIN_AND_LOSS,
    priorYearAdjustmentSubjectId: undefined,
    adjustmentClosingSubjectId: undefined,
    otherClosingSubjectId: undefined,
    reverseBalance: true,
    closingDay: 31
  }
}

/** 打开弹窗 */
function open(settings?: FmsClosingSchemeRespVO) {
  Object.assign(formData, createDefaultForm())
  formData.voucherWordId =
    props.voucherWords.find((item) => item.defaultStatus)?.id || props.voucherWords[0]?.id
  formData.priorYearAdjustmentSubjectId = props.subjects.find((item) => item.code === '6000')?.id
  formData.adjustmentClosingSubjectId = props.subjects.find((item) => item.code === '310415')?.id
  formData.otherClosingSubjectId = props.subjects.find((item) => item.code === '3103')?.id
  if (settings) {
    const legacySettings = !settings.priorYearAdjustmentSubjectId
    Object.assign(formData, {
      voucherWordId: settings.voucherWordId || formData.voucherWordId,
      digest: settings.digest || formData.digest,
      voucherType: settings.voucherType ?? formData.voucherType,
      priorYearAdjustmentSubjectId:
        settings.priorYearAdjustmentSubjectId || formData.priorYearAdjustmentSubjectId,
      adjustmentClosingSubjectId:
        settings.adjustmentClosingSubjectId || formData.adjustmentClosingSubjectId,
      otherClosingSubjectId: settings.otherClosingSubjectId || formData.otherClosingSubjectId,
      reverseBalance: legacySettings
        ? formData.reverseBalance
        : (settings.reverseBalance ?? formData.reverseBalance),
      closingDay: settings.closingDay || formData.closingDay
    })
  }
  const closingDay = Math.min(formData.closingDay || 31, dayjs(`${props.month}-01`).daysInMonth())
  voucherDate.value = dayjs(`${props.month}-${String(closingDay).padStart(2, '0')}`).format(
    'YYYY-MM-DD'
  )
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!voucherDate.value) {
    message.warning('凭证日期不能为空')
    return
  }
  formData.closingDay = dayjs(voucherDate.value).date()
  // 表单校验已通过，凭证字和三个结转科目均已选择
  const data = formData as FmsProfitLossSettingsSaveReqVO
  submitting.value = true
  try {
    // 提交请求
    await saveProfitLossSettings(data)
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 禁用非当前会计期间的日期 */
function disabledDate(date: Date) {
  return dayjs(date).format('YYYY-MM') !== props.month
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="结转损益参数设置" width="680px">
    <!-- 结转损益参数 -->
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="230px">
      <ElFormItem label="凭证日期" prop="closingDay">
        <ElDatePicker
          v-model="voucherDate"
          type="date"
          value-format="YYYY-MM-DD"
          format="YYYY年MM月DD日"
          :clearable="false"
          :disabled-date="disabledDate"
        />
      </ElFormItem>
      <ElFormItem label="凭证字" prop="voucherWordId">
        <FmsVoucherWordSelect
          v-model="formData.voucherWordId"
          :options="voucherWords"
          class="!w-260px"
        />
      </ElFormItem>
      <ElFormItem label="凭证摘要" prop="digest">
        <ElInput v-model="formData.digest" class="!w-360px" placeholder="请输入凭证摘要" />
      </ElFormItem>
      <ElFormItem label="凭证分类" prop="voucherType">
        <ElRadioGroup v-model="formData.voucherType" class="flex flex-col items-start">
          <ElRadio v-for="item in voucherTypeOptions" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="“以前年度损益调整”科目" prop="priorYearAdjustmentSubjectId">
        <FmsSubjectSelect
          v-model="formData.priorYearAdjustmentSubjectId"
          :options="profitLossSubjects"
          class="!w-360px"
          placeholder="请选择科目"
        />
      </ElFormItem>
      <ElFormItem label="“以前年度损益调整”结转科目" prop="adjustmentClosingSubjectId">
        <FmsSubjectSelect
          v-model="formData.adjustmentClosingSubjectId"
          :options="closingSubjects"
          class="!w-360px"
          placeholder="请选择科目"
        />
      </ElFormItem>
      <ElFormItem label="其他损益科目的结转科目" prop="otherClosingSubjectId">
        <FmsSubjectSelect
          v-model="formData.otherClosingSubjectId"
          :options="closingSubjects"
          class="!w-360px"
          placeholder="请选择科目"
        />
      </ElFormItem>
      <ElFormItem label-width="0">
        <ElCheckbox v-model="formData.reverseBalance">
          结转方式：按余额反向结转
          <ElTooltip placement="top">
            <template #content>
              选中时按科目实际余额的相反方向结转<br />
              未选中时按科目属性中定义的余额方向反向结转
            </template>
            <Icon icon="ep:question-filled" class="ml-4px" />
          </ElTooltip>
        </ElCheckbox>
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton type="primary" :loading="submitting" @click="submitForm">确定</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
