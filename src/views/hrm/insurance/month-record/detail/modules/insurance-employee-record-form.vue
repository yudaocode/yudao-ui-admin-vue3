<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type {
  HrmInsuranceMonthEmployeeProjectRespVO,
  HrmInsuranceMonthEmployeeRecordRespVO,
  InsuranceMonthEmployeeProjectUpdateReqVO
} from '@/api/hrm/insurance/month-record/employee'
import type { HrmInsuranceSchemeRespVO } from '@/api/hrm/insurance/scheme'
import { DICT_TYPE, HrmInsuranceSchemeType } from '@/utils/constants'
import {
  getInsuranceMonthEmployeeRecord,
  updateInsuranceMonthEmployeeRecord
} from '@/api/hrm/insurance/month-record/employee'
import { getInsuranceScheme } from '@/api/hrm/insurance/scheme'
import { formatHrmRate } from '@/views/hrm/utils'

import { InsuranceSchemeSelect } from '../../../scheme/components'

defineOptions({ name: 'HrmInsuranceEmployeeRecordForm' })

const emit = defineEmits<{
  success: []
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref<HrmInsuranceMonthEmployeeRecordRespVO>({
  socialSecurityProjectList: [],
  providentFundProjectList: []
})
const projectList = ref<HrmInsuranceMonthEmployeeProjectRespVO[]>([])
const formRules = reactive<FormRules>({
  schemeId: [{ required: true, message: '请选择社保方案', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(row: HrmInsuranceMonthEmployeeRecordRespVO) {
  if (!row.id) {
    return
  }
  dialogVisible.value = true
  formLoading.value = true
  try {
    // 获取表单数据
    const detail = await getInsuranceMonthEmployeeRecord(row.id)
    if (!detail) {
      message.warning('记录不存在或已删除')
      dialogVisible.value = false
      return
    }
    formData.value = { ...detail }
    projectList.value = [
      ...(detail.socialSecurityProjectList || []),
      ...(detail.providentFundProjectList || [])
    ].map((project) => ({ ...project }))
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
  if (!formData.value.id || !formData.value.schemeId) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await updateInsuranceMonthEmployeeRecord({
      id: formData.value.id,
      schemeId: formData.value.schemeId,
      projects: buildProjectUpdateList()
    })
    message.success(t('common.updateSuccess'))
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 切换参保方案 */
async function handleSchemeChange(scheme?: HrmInsuranceSchemeRespVO) {
  if (!scheme?.id) {
    projectList.value = []
    return
  }
  const detail = await getInsuranceScheme(scheme.id)
  formData.value.schemeType = detail.type
  projectList.value = (detail.projectList || []).map((project) => ({
    ...project,
    schemeProjectId: project.id
  }))
}

/** 构建参保项目修改参数 */
function buildProjectUpdateList(): InsuranceMonthEmployeeProjectUpdateReqVO[] {
  return projectList.value.map((project) => ({
    schemeProjectId: project.schemeProjectId!,
    ...(formData.value.schemeType === HrmInsuranceSchemeType.PROPORTION
      ? { baseAmount: project.baseAmount }
      : {
          corporateAmount: project.corporateAmount,
          personalAmount: project.personalAmount
        })
  }))
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="调整参保方案" width="960px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="86px"
    >
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="员工">
            <ElInput
              :model-value="`${formData.employeeName || ''}${formData.jobNumber ? ' / ' + formData.jobNumber : ''}`"
              disabled
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="社保方案" prop="schemeId">
            <InsuranceSchemeSelect
              v-model="formData.schemeId"
              placeholder="请选择方案"
              @change="handleSchemeChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="状态">
            <dict-tag :type="DICT_TYPE.HRM_INSURANCE_EMP_STATUS" :value="formData.status ?? ''" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElTable :data="projectList" border>
        <ElTableColumn label="类型" width="130">
          <template #default="scope">
            <dict-tag :type="DICT_TYPE.HRM_INSURANCE_PROJECT_TYPE" :value="scope.row.type" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="项目名称" min-width="150" prop="name" />
        <ElTableColumn
          v-if="formData.schemeType === HrmInsuranceSchemeType.PROPORTION"
          label="缴纳基数"
          width="150"
        >
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.baseAmount"
              :min="0"
              :precision="2"
              :controls="false"
              class="!w-1/1"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="formData.schemeType === HrmInsuranceSchemeType.PROPORTION"
          label="公司比例"
          width="120"
        >
          <template #default="scope">{{ formatHrmRate(scope.row.corporateRate) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="formData.schemeType === HrmInsuranceSchemeType.PROPORTION"
          label="个人比例"
          width="120"
        >
          <template #default="scope">{{ formatHrmRate(scope.row.personalRate) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="formData.schemeType === HrmInsuranceSchemeType.AMOUNT"
          label="公司金额"
          width="150"
        >
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.corporateAmount"
              :min="0"
              :precision="2"
              :controls="false"
              class="!w-1/1"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="formData.schemeType === HrmInsuranceSchemeType.AMOUNT"
          label="个人金额"
          width="150"
        >
          <template #default="scope">
            <ElInputNumber
              v-model="scope.row.personalAmount"
              :min="0"
              :precision="2"
              :controls="false"
              class="!w-1/1"
            />
          </template>
        </ElTableColumn>
      </ElTable>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
