<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type {
  HrmInsuranceMonthEmployeeProjectRespVO,
  InsuranceMonthEmployeeProjectUpdateReqVO
} from '@/api/hrm/insurance/month-record/employee'
import type { HrmInsuranceSchemeRespVO } from '@/api/hrm/insurance/scheme'
import { DICT_TYPE, HrmInsuranceSchemeType } from '@/utils/constants'
import { updateInsuranceMonthEmployeeRecord } from '@/api/hrm/insurance/month-record/employee'
import { getInsuranceScheme } from '@/api/hrm/insurance/scheme'
import { formatHrmRate, useBatchOperation } from '@/views/hrm/utils'

import { InsuranceSchemeSelect } from '../../../scheme/components'

defineOptions({ name: 'HrmInsuranceBatchEmployeeRecordForm' })

const emit = defineEmits<{
  success: []
}>()

const { executeBatch } = useBatchOperation()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formData = ref({ ids: [] as number[], schemeId: undefined as number | undefined })
const schemeType = ref<number>()
const projectList = ref<HrmInsuranceMonthEmployeeProjectRespVO[]>([])
const formRules = reactive<FormRules>({
  schemeId: [{ required: true, message: '请选择社保方案', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(ids: number[]) {
  if (!ids.length) {
    return
  }
  dialogVisible.value = true
  formData.value = { ids: [...ids], schemeId: undefined }
  schemeType.value = undefined
  projectList.value = []
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!formData.value.schemeId) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const schemeId = formData.value.schemeId
    const projects = buildProjectUpdateList()
    const hasSuccess = await executeBatch(
      formData.value.ids.map((id) =>
        updateInsuranceMonthEmployeeRecord({
          id,
          schemeId,
          projects
        })
      )
    )
    if (hasSuccess) {
      dialogVisible.value = false
      // 发送操作成功的事件
      emit('success')
    }
  } finally {
    formLoading.value = false
  }
}

/** 切换参保方案 */
async function handleSchemeChange(scheme?: HrmInsuranceSchemeRespVO) {
  if (!scheme?.id) {
    projectList.value = []
    schemeType.value = undefined
    return
  }
  const detail = await getInsuranceScheme(scheme.id)
  schemeType.value = detail.type
  projectList.value = (detail.projectList || []).map((project) => ({
    ...project,
    schemeProjectId: project.id
  }))
}

/** 构建参保项目修改参数 */
function buildProjectUpdateList(): InsuranceMonthEmployeeProjectUpdateReqVO[] {
  return projectList.value.map((project) => ({
    schemeProjectId: project.schemeProjectId!,
    ...(schemeType.value === HrmInsuranceSchemeType.PROPORTION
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
  <Dialog v-model="dialogVisible" title="批量调整参保方案" width="960px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="86px"
    >
      <ElRow :gutter="20">
        <ElCol :span="8">
          <ElFormItem label="已选员工">
            <ElInput :model-value="`${formData.ids.length} 人`" disabled />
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
      </ElRow>
      <ElTable :data="projectList" border>
        <ElTableColumn label="类型" width="130">
          <template #default="scope">
            <dict-tag :type="DICT_TYPE.HRM_INSURANCE_PROJECT_TYPE" :value="scope.row.type" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="项目名称" min-width="150" prop="name" />
        <ElTableColumn
          v-if="schemeType === HrmInsuranceSchemeType.PROPORTION"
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
          v-if="schemeType === HrmInsuranceSchemeType.PROPORTION"
          label="公司比例"
          width="120"
        >
          <template #default="scope">{{ formatHrmRate(scope.row.corporateRate) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="schemeType === HrmInsuranceSchemeType.PROPORTION"
          label="个人比例"
          width="120"
        >
          <template #default="scope">{{ formatHrmRate(scope.row.personalRate) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="schemeType === HrmInsuranceSchemeType.AMOUNT"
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
          v-if="schemeType === HrmInsuranceSchemeType.AMOUNT"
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
