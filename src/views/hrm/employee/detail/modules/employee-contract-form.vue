<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type {
  HrmEmployeeContractRespVO,
  HrmEmployeeContractSaveReqVO
} from '@/api/hrm/employee/contract'
import { createEmployeeContract, updateEmployeeContract } from '@/api/hrm/employee/contract'
import {
  HrmEmployeeContractStatus,
  HrmEmployeeContractStatusOptions,
  HrmEmployeeContractTermOptions,
  HrmEmployeeContractType,
  HrmEmployeeContractTypeOptions
} from '@/utils/constants'

defineOptions({ name: 'HrmEmployeeContractForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<HrmEmployeeContractSaveReqVO & { fileUrls: string[] }>({ fileUrls: [] }) // 表单数据
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '合同类型不能为空', trigger: 'change' }],
  startTime: [{ required: true, message: '开始日期不能为空', trigger: 'change' }],
  endTime: [
    { required: true, message: '结束日期不能为空', trigger: 'change' },
    {
      validator: (_rule, _value, callback) => {
        if (
          formData.value.startTime != null &&
          formData.value.endTime != null &&
          Number(formData.value.endTime) < Number(formData.value.startTime)
        ) {
          callback(new Error('合同结束日期不能早于开始日期'))
          return
        }
        callback()
      },
      trigger: 'change'
    }
  ],
  term: [{ required: true, message: '合同期限不能为空', trigger: 'change' }],
  status: [{ required: true, message: '合同状态不能为空', trigger: 'change' }],
  signTime: [{ required: true, message: '签订日期不能为空', trigger: 'change' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改合同' : '新增合同')) // 弹窗的标题

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeContractRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置表单数据
  formData.value = {
    ...formData.value,
    employeeId,
    ...row,
    fileUrls: row?.fileUrls ?? []
  }
}

/** 处理合同类型变更 */
function handleContractTypeChange(type?: number) {
  if (type === HrmEmployeeContractType.NON_FIXED_TERM_LABOR_CONTRACT) {
    formData.value.term = undefined
    formRef.value?.clearValidate('term')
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
    if (formData.value.id) {
      await updateEmployeeContract(formData.value)
    } else {
      await createEmployeeContract(formData.value)
    }
    message.success(t('common.saveSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = {
    sort: 1,
    type: HrmEmployeeContractType.FIXED_TERM_LABOR_CONTRACT,
    term: 1,
    status: HrmEmployeeContractStatus.NOT_PERFORMED,
    expireRemind: false,
    fileUrls: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="680px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElFormItem label="合同编号">
        <ElInput v-model="formData.no" :maxlength="128" placeholder="请输入合同编号" />
      </ElFormItem>
      <ElFormItem label="合同类型" prop="type">
        <ElSelect
          v-model="formData.type"
          class="!w-1/1"
          clearable
          placeholder="请选择合同类型"
          @change="handleContractTypeChange"
        >
          <ElOption
            v-for="item in HrmEmployeeContractTypeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="开始日期" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          class="!w-1/1"
          placeholder="请选择开始日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="结束日期" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          class="!w-1/1"
          placeholder="请选择结束日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem
        v-if="formData.type !== HrmEmployeeContractType.NON_FIXED_TERM_LABOR_CONTRACT"
        label="期限（年）"
        prop="term"
      >
        <ElSelect v-model="formData.term" class="!w-1/1" placeholder="请选择合同期限">
          <ElOption
            v-for="item in HrmEmployeeContractTermOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="formData.status" class="!w-1/1" clearable placeholder="请选择状态">
          <ElOption
            v-for="item in HrmEmployeeContractStatusOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="签约公司">
        <ElInput v-model="formData.signCompany" :maxlength="255" placeholder="请输入签约公司" />
      </ElFormItem>
      <ElFormItem label="签订日期" prop="signTime">
        <ElDatePicker
          v-model="formData.signTime"
          class="!w-1/1"
          placeholder="请选择签订日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="到期提醒">
        <ElSwitch v-model="formData.expireRemind" />
      </ElFormItem>
      <ElFormItem label="附件">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </ElFormItem>
      <ElFormItem label="备注">
        <ElInput
          v-model="formData.remark"
          :maxlength="500"
          :rows="3"
          placeholder="请输入备注"
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="排序">
        <ElInputNumber v-model="formData.sort" :min="0" class="!w-1/1" placeholder="请输入排序" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
