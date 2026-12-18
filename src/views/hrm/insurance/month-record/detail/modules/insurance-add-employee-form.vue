<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import {
  createInsuranceMonthEmployeeRecordList,
  getUninsuredEmployeeList
} from '@/api/hrm/insurance/month-record/employee'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'

defineOptions({ name: 'HrmInsuranceAddEmployeeForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const monthRecordId = ref<number>()
const formData = ref({ employeeIds: [] as number[] })
const selectableEmployeeIds = ref<Set<number>>(new Set()) // 本月可添加的员工编号
const formRules = reactive<FormRules>({
  employeeIds: [{ required: true, message: '请选择员工', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(recordId: number) {
  dialogVisible.value = true
  monthRecordId.value = recordId
  formData.value.employeeIds = []
  formLoading.value = true
  try {
    // 获取可添加员工
    const employeeList = await getUninsuredEmployeeList(recordId)
    selectableEmployeeIds.value = new Set(
      employeeList.map((employee) => employee.id).filter((id): id is number => id !== undefined)
    )
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!monthRecordId.value) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await createInsuranceMonthEmployeeRecordList({
      monthRecordId: monthRecordId.value,
      employeeIds: formData.value.employeeIds
    })
    message.success(t('common.createSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 员工是否可添加到本月社保表 */
function isEmployeeSelectable(employee: HrmEmployeeRespVO) {
  return employee.id !== undefined && selectableEmployeeIds.value.has(employee.id)
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加参保人员" width="560">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="76px"
    >
      <el-form-item label="员工" prop="employeeIds">
        <HrmEmployeeSelect
          v-model="formData.employeeIds"
          multiple
          placeholder="请选择员工"
          :selectable="isEmployeeSelectable"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
