<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  FmsClosingSchemeRespVO,
  FmsSpecialClosingSettingsSaveReqVO
} from '@/api/fms/closing/scheme'
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'

import { updateSpecialClosingSettings } from '@/api/fms/closing/scheme'
import { FmsSubjectSelect } from '@/views/fms/config/subject/components'
import { FmsVoucherWordSelect } from '@/views/fms/config/voucher-word/components'
import { FMS_CLOSING_TYPE, FMS_DEBIT_CREDIT_DIRECTION } from '@/utils/constants'

defineOptions({ name: 'FmsSpecialClosingSettingsForm' })

/** 结转科目规则表单项，新增时科目尚未选择 */
type SpecialClosingRuleFormData = Omit<
  FmsSpecialClosingSettingsSaveReqVO['subjects'][number],
  'subjectId'
> & {
  subjectId?: number
}

/** 专用结转设置表单数据 */
type SpecialClosingSettingsFormData = Omit<FmsSpecialClosingSettingsSaveReqVO, 'subjects'> & {
  subjects: SpecialClosingRuleFormData[]
}

const props = defineProps<{
  accountSetId: number
  subjects: FmsSubjectRespVO[]
  voucherWords: FmsVoucherWordRespVO[]
}>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()
const { t } = useI18n()
const dialogVisible = ref(false)
const submitting = ref(false)
const formRef = ref<FormInstance>()
const schemeName = ref('专用结转')
const schemeType = ref<number>(FMS_CLOSING_TYPE.UNPAID_VAT)
const formData = reactive<SpecialClosingSettingsFormData>({
  id: 0,
  accountSetId: props.accountSetId,
  voucherWordId: 0,
  subjects: []
})
const formRules = reactive<FormRules>({
  voucherWordId: [{ required: true, message: '凭证字不能为空', trigger: 'change' }]
})
const ratioTip = computed(() =>
  schemeType.value === FMS_CLOSING_TYPE.UNPAID_VAT
    ? '转出未交增值税的借方和贷方比例必须分别等于 100%'
    : '借方和贷方比例必须相等，该比例同时作为本方案的计提税率'
)

/** 打开弹窗 */
function open(scheme: FmsClosingSchemeRespVO) {
  schemeName.value = scheme.name
  schemeType.value = scheme.type
  Object.assign(formData, {
    id: scheme.id,
    accountSetId: props.accountSetId,
    voucherWordId: scheme.voucherWordId,
    subjects: scheme.subjects.map((item) => ({ ...item }))
  })
  dialogVisible.value = true
  nextTick(() => formRef.value?.clearValidate())
}

/** 添加凭证分录规则 */
function handleAdd(direction: number = FMS_DEBIT_CREDIT_DIRECTION.DEBIT) {
  formData.subjects.push({
    subjectId: undefined,
    digest: schemeName.value,
    direction,
    amountRatio: schemeType.value === FMS_CLOSING_TYPE.UNPAID_VAT ? 100 : 1
  })
}

/** 移除凭证分录规则 */
function handleRemove(index: number) {
  formData.subjects.splice(index, 1)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (
    formData.subjects.length < 2 ||
    formData.subjects.some((item) => !item.digest || !item.subjectId)
  ) {
    message.warning('请完整填写至少两条凭证分录规则')
    return
  }
  const debitRatio = formData.subjects
    .filter((item) => item.direction === FMS_DEBIT_CREDIT_DIRECTION.DEBIT)
    .reduce((sum, item) => sum + Number(item.amountRatio), 0)
  const creditRatio = formData.subjects
    .filter((item) => item.direction === FMS_DEBIT_CREDIT_DIRECTION.CREDIT)
    .reduce((sum, item) => sum + Number(item.amountRatio), 0)
  if (
    debitRatio <= 0 ||
    debitRatio > 100 ||
    Math.abs(debitRatio - creditRatio) > 0.001 ||
    (schemeType.value === FMS_CLOSING_TYPE.UNPAID_VAT && Math.abs(debitRatio - 100) > 0.001)
  ) {
    message.warning(ratioTip.value)
    return
  }
  // 表单校验和分录规则校验都已通过，规则科目均已选择
  const data = formData as FmsSpecialClosingSettingsSaveReqVO
  submitting.value = true
  try {
    // 提交请求
    await updateSpecialClosingSettings(data)
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    emit('success')
  } finally {
    submitting.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`编辑${schemeName}`" width="880px">
    <!-- 凭证字 -->
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="90px">
      <ElFormItem label="凭证字" prop="voucherWordId">
        <FmsVoucherWordSelect
          v-model="formData.voucherWordId"
          :options="voucherWords"
          class="!w-260px"
        />
      </ElFormItem>
    </ElForm>

    <!-- 凭证分录规则 -->
    <div class="mb-10px flex items-center justify-between">
      <span class="font-600">凭证分录规则</span>
      <ElButton type="primary" link @click="handleAdd()">
        <Icon icon="ep:plus" class="mr-4px" />添加分录
      </ElButton>
    </div>
    <ElTable :data="formData.subjects" border max-height="420px">
      <ElTableColumn label="摘要" min-width="180">
        <template #default="{ row }">
          <ElInput v-model="row.digest" placeholder="请输入摘要" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="借/贷" width="105">
        <template #default="{ row }">
          <ElSelect v-model="row.direction">
            <ElOption label="借" :value="FMS_DEBIT_CREDIT_DIRECTION.DEBIT" />
            <ElOption label="贷" :value="FMS_DEBIT_CREDIT_DIRECTION.CREDIT" />
          </ElSelect>
        </template>
      </ElTableColumn>
      <ElTableColumn label="科目" min-width="280">
        <template #default="{ row }">
          <FmsSubjectSelect v-model="row.subjectId" :options="subjects" class="!w-full" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="金额比例%" width="130">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.amountRatio"
            :min="0.01"
            :max="100"
            :controls="false"
            :precision="2"
            class="!w-full"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="70" align="center">
        <template #default="{ $index }">
          <ElButton type="danger" link @click="handleRemove($index)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElText type="info" class="mt-10px block">{{ ratioTip }}</ElText>

    <template #footer>
      <ElButton type="primary" :loading="submitting" @click="submitForm">确定</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
