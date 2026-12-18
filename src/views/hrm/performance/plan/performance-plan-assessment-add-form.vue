<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeRespVO } from '@/api/hrm/employee'
import {
  addPerformancePlanEmployees,
  getPerformancePlanUnassignedEmployeeIdList
} from '@/api/hrm/performance/assessment'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'

defineOptions({ name: 'HrmPerformancePlanAssessmentAddForm' })

const emit = defineEmits<{
  success: []
}>()

const message = useMessage()
const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const planId = ref<number>()
const selectableEmployeeIds = ref(new Set<number>())
const formData = ref({
  employeeIds: [] as number[]
})
const formRules: FormRules = {
  employeeIds: [{ required: true, message: '请选择参评员工', trigger: 'change' }]
}

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  formLoading.value = true
  planId.value = id
  formData.value.employeeIds = []
  formRef.value?.resetFields()
  try {
    // 获取可添加员工编号
    selectableEmployeeIds.value = new Set(await getPerformancePlanUnassignedEmployeeIdList(id))
  } finally {
    formLoading.value = false
  }
}

/** 判断员工是否允许加入当前计划 */
function isEmployeeSelectable(employee: HrmEmployeeRespVO) {
  return !!employee.id && selectableEmployeeIds.value.has(employee.id)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!planId.value) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await addPerformancePlanEmployees({
      planId: planId.value,
      employeeIds: formData.value.employeeIds
    })
    message.success('参评员工添加成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="添加参评员工" width="620px">
    <el-form
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <el-form-item label="参评员工" prop="employeeIds">
        <HrmEmployeeSelect
          v-model="formData.employeeIds"
          multiple
          :selectable="isEmployeeSelectable"
          placeholder="请选择未加入当前计划的员工"
          title="选择参评员工"
        />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
