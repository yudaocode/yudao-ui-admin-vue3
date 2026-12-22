<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmEmployeeConvertToFullTimeReqVO, HrmEmployeeRespVO } from '@/api/hrm/employee'
import dayjs from 'dayjs'

import { convertEmployeeToFullTime } from '@/api/hrm/employee'
import {
  HRM_EMPLOYEE_NO_PROBATION_MONTHS,
  HrmEmployeeChangeReason,
  HrmEmployeeChangeReasonOptions
} from '@/utils/constants'
import { DeptSelect } from '@/views/system/dept/components'

import { HrmEmployeeSelect } from './components'

defineOptions({ name: 'HrmEmployeeFullTimeForm' })

const emit = defineEmits<{
  success: []
}>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<Partial<HrmEmployeeConvertToFullTimeReqVO>>({})
const formRules: FormRules = {
  reason: [{ required: true, message: '请选择异动原因', trigger: 'change' }],
  probation: [{ required: true, message: '请设置试用期', trigger: 'change' }],
  effectTime: [{ required: true, message: '请选择生效日期', trigger: 'change' }]
}
const formRef = ref<FormInstance>()
const employee = ref<HrmEmployeeRespVO>()
const changeReasonOptions = HrmEmployeeChangeReasonOptions

/** 打开弹窗 */
function open(row: HrmEmployeeRespVO) {
  dialogVisible.value = true
  employee.value = row
  resetForm(row)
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
    await convertEmployeeToFullTime(formData.value)
    message.success('转为全职办理成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(row: HrmEmployeeRespVO) {
  formData.value = {
    employeeId: row.id,
    reason: HrmEmployeeChangeReason.ORGANIZATION_ADJUSTMENT,
    probation: HRM_EMPLOYEE_NO_PROBATION_MONTHS,
    newDeptId: row.deptId,
    newPostName: row.postName,
    newPostLevel: row.postLevel,
    newWorkAddress: row.workAddress,
    newLeaderEmployeeId: row.leaderEmployeeId,
    effectTime: dayjs().startOf('day').valueOf()
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="转为全职" width="760px">
    <ElDescriptions :column="2" border class="mb-18px">
      <ElDescriptionsItem label="员工姓名">{{ employee?.name }}</ElDescriptionsItem>
      <ElDescriptionsItem label="当前岗位">{{ employee?.postName }}</ElDescriptionsItem>
    </ElDescriptions>

    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="112px"
    >
      <ElRow :gutter="18">
        <ElCol :span="12">
          <ElFormItem label="异动原因" prop="reason">
            <ElSelect v-model="formData.reason" class="!w-1/1">
              <ElOption
                v-for="item in changeReasonOptions"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="生效日期" prop="effectTime">
            <ElDatePicker
              v-model="formData.effectTime"
              class="!w-1/1"
              type="date"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="试用期（月）" prop="probation">
        <ElInputNumber v-model="formData.probation" :min="0" :max="6" class="!w-240px" />
      </ElFormItem>
      <ElRow :gutter="18">
        <ElCol :span="12">
          <ElFormItem label="转全职后部门" prop="newDeptId">
            <DeptSelect v-model="formData.newDeptId" class="!w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="转全职后岗位" prop="newPostName">
            <ElInput
              v-model="formData.newPostName"
              maxlength="255"
              placeholder="未调整则保持当前岗位"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="18">
        <ElCol :span="12">
          <ElFormItem label="转全职后职级" prop="newPostLevel">
            <ElInput
              v-model="formData.newPostLevel"
              maxlength="255"
              placeholder="未调整则保持当前职级"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="转全职后上级" prop="newLeaderEmployeeId">
            <HrmEmployeeSelect
              v-model="formData.newLeaderEmployeeId"
              :disabled-ids="formData.employeeId ? [formData.employeeId] : []"
              placeholder="未调整则保持当前直属上级"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="转全职后工作地点" prop="newWorkAddress">
        <ElInput
          v-model="formData.newWorkAddress"
          maxlength="255"
          placeholder="未调整则保持当前工作地点"
        />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="500"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>

    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">确认转为全职</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
