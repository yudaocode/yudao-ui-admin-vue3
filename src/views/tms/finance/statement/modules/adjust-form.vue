<!-- 对账单调差弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsStatementAddAdjustReqVO } from '@/api/tms/finance/statement'

import { addStatementAdjust } from '@/api/tms/finance/statement'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { yuanToFen } from '@/utils/number'

defineOptions({ name: 'TmsStatementAdjustForm' })
const props = defineProps<{ statementId?: number }>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsStatementAddAdjustReqVO> = {
  amount: undefined,
  adjustReason: undefined,
  remark: undefined
}
const formData = ref<Partial<TmsStatementAddAdjustReqVO>>({ ...defaultData }) // 金额以元为单位，减免为负数
const formRules = reactive<FormRules>({
  adjustReason: [{ required: true, message: '调差原因不能为空', trigger: 'change' }],
  amount: [{ required: true, message: '调差金额不能为空', trigger: 'blur' }],
  remark: [{ required: true, message: '说明不能为空', trigger: 'blur' }]
})

/** 打开表单 */
function open() {
  resetForm()
  dialogVisible.value = true
  formData.value.id = props.statementId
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
    await addStatementAdjust({
      ...formData.value,
      amount: yuanToFen(formData.value.amount!)
    } as TmsStatementAddAdjustReqVO)
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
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

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" append-to-body title="新增调差" width="560px">
    <ElAlert
      :closable="false"
      class="!mb-16px"
      show-icon
      title="仅用于抹零、尾差、整单让利；能归到具体订单的差异，请在费用页录入增补或扣款"
      type="info"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="调差原因" prop="adjustReason">
            <ElSelect v-model="formData.adjustReason" class="w-1/1" placeholder="请选择调差原因">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_STATEMENT_ADJUST_REASON)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="调差金额(元)" prop="amount">
            <ElInputNumber
              v-model="formData.amount"
              :controls="false"
              :precision="2"
              :value-on-clear="null"
              class="!w-1/1"
              placeholder="减免填写负数"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="说明" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="255"
              placeholder="请输入说明"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
