<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeCertificateRespVO } from '@/api/hrm/employee/certificate'
import {
  createEmployeeCertificate,
  updateEmployeeCertificate
} from '@/api/hrm/employee/certificate'

defineOptions({ name: 'HrmEmployeeCertificateForm' })

const emit = defineEmits<{
  success: []
}>() // 定义 success 事件，用于操作成功后的回调

const message = useMessage() // 消息弹窗
const { t } = useI18n()

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 表单的加载中
const formData = ref<Partial<HrmEmployeeCertificateRespVO>>({}) // 表单数据
const formRules = reactive<FormRules>({
  name: [{ required: true, message: '证书名称不能为空', trigger: 'blur' }],
  startTime: [{ validator: validateTimeRange, trigger: 'change' }],
  endTime: [{ validator: validateTimeRange, trigger: 'change' }]
}) // 表单校验规则
const formRef = ref<FormInstance>() // 表单 Ref
const dialogTitle = computed(() => (formData.value.id ? '修改证书' : '新增证书')) // 弹窗的标题

/** 校验证书有效期 */
function validateTimeRange(_rule: unknown, _value: unknown, callback: (error?: Error) => void) {
  if (
    formData.value.startTime &&
    formData.value.endTime &&
    new Date(formData.value.endTime).getTime() < new Date(formData.value.startTime).getTime()
  ) {
    callback(new Error('有效结束日期不能早于有效开始日期'))
    return
  }
  callback()
}

/** 打开弹窗 */
function open(employeeId: number, row?: HrmEmployeeCertificateRespVO) {
  dialogVisible.value = true
  resetForm()
  // 设置表单数据
  formData.value = {
    ...formData.value,
    employeeId,
    ...row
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
      await updateEmployeeCertificate(formData.value)
    } else {
      await createEmployeeCertificate(formData.value)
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
    sort: 1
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
      <ElFormItem label="证书名称" prop="name">
        <ElInput v-model="formData.name" :maxlength="255" placeholder="请输入证书名称" />
      </ElFormItem>
      <ElFormItem label="证书级别">
        <ElInput v-model="formData.level" :maxlength="255" placeholder="请输入证书级别" />
      </ElFormItem>
      <ElFormItem label="证书编号">
        <ElInput v-model="formData.no" :maxlength="255" placeholder="请输入证书编号" />
      </ElFormItem>
      <ElFormItem label="有效开始日期" prop="startTime">
        <ElDatePicker
          v-model="formData.startTime"
          class="!w-1/1"
          placeholder="请选择有效开始日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="有效结束日期" prop="endTime">
        <ElDatePicker
          v-model="formData.endTime"
          class="!w-1/1"
          placeholder="请选择有效结束日期"
          type="date"
          value-format="x"
        />
      </ElFormItem>
      <ElFormItem label="发证机构">
        <ElInput
          v-model="formData.issuingAuthority"
          :maxlength="255"
          placeholder="请输入发证机构"
        />
      </ElFormItem>
      <ElFormItem label="发证日期">
        <ElDatePicker
          v-model="formData.issuingTime"
          class="!w-1/1"
          placeholder="请选择发证日期"
          type="date"
          value-format="x"
        />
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
