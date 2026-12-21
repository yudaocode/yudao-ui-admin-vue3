<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import type { FmsVoucherTidyReqVO } from '@/api/fms/voucher'

import { tidyVoucher } from '@/api/fms/voucher'
import { FMS_VOUCHER_TIDY_TYPE } from '@/utils/constants'
import { FmsVoucherWordSelect } from '@/views/fms/config/voucher-word/components'

defineOptions({ name: 'FmsVoucherTidyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const voucherWords = ref<FmsVoucherWordRespVO[]>([])
const formData = ref<FmsVoucherTidyReqVO>({
  accountSetId: 0,
  month: '',
  voucherWordId: undefined,
  startNumber: 1,
  type: FMS_VOUCHER_TIDY_TYPE.FILL_GAPS
})
const formRules = reactive<FormRules>({
  month: [{ required: true, message: '请选择整理范围', trigger: 'change' }],
  voucherWordId: [{ required: true, message: '请选择凭证字', trigger: 'change' }],
  startNumber: [{ required: true, message: '请输入起始编号', trigger: 'blur' }],
  type: [{ required: true, message: '请选择整理方式', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开凭证整理弹窗 */
function open(accountSetId: number, defaultMonth: string, words: FmsVoucherWordRespVO[]) {
  dialogVisible.value = true
  voucherWords.value = words
  resetForm(accountSetId, defaultMonth, words)
}

/** 提交凭证整理 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 整理凭证
  formLoading.value = true
  try {
    await tidyVoucher(formData.value)
    message.success('整理成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(accountSetId = 0, month = '', words: FmsVoucherWordRespVO[] = []) {
  formRef.value?.resetFields()
  formData.value = {
    accountSetId,
    month,
    voucherWordId: words.find((item) => item.defaultStatus)?.id || words[0]?.id,
    startNumber: 1,
    type: FMS_VOUCHER_TIDY_TYPE.FILL_GAPS
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="整理凭证" width="500px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="88px"
    >
      <ElFormItem label="整理范围" prop="month">
        <ElDatePicker
          v-model="formData.month"
          :clearable="false"
          class="!w-1/1"
          placeholder="请选择月份"
          type="month"
          value-format="YYYY-MM"
        />
      </ElFormItem>
      <ElFormItem label="凭证字" prop="voucherWordId">
        <FmsVoucherWordSelect
          v-model="formData.voucherWordId"
          :options="voucherWords"
          class="!w-1/1"
        />
      </ElFormItem>
      <ElFormItem label="起始编号" prop="startNumber">
        <ElInputNumber v-model="formData.startNumber" :controls="false" :min="1" class="!w-1/1" />
      </ElFormItem>
      <ElFormItem label-width="20px" prop="type">
        <ElRadioGroup v-model="formData.type" class="flex flex-col items-start">
          <ElRadio :value="FMS_VOUCHER_TIDY_TYPE.FILL_GAPS"> 按凭证号顺次前移补齐断号 </ElRadio>
          <ElRadio :value="FMS_VOUCHER_TIDY_TYPE.REORDER_BY_TIME"> 按凭证日期重新顺次编号 </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
