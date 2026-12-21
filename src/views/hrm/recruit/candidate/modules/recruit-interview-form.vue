<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'
import type { HrmRecruitInterviewRespVO } from '@/api/hrm/recruit/interview'
import { DICT_TYPE, HrmEmployeeEntryStatus, HrmRecruitInterviewType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { createRecruitInterview, updateRecruitInterview } from '@/api/hrm/recruit/interview'
import { HrmEmployeeSelect } from '@/views/hrm/employee/components'
import { useBatchOperation } from '@/views/hrm/utils'

defineOptions({ name: 'HrmRecruitInterviewForm' })

const emit = defineEmits<{
  success: []
}>()

const message = useMessage()
const { t } = useI18n()
const { executeBatch } = useBatchOperation()

type FormType = 'create' | 'update' | 'batch'

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref<FormType>('create') // 表单的类型：create - 新增；update - 修改；batch - 批量新增
const candidateIds = ref<number[]>([])
const formData = ref<HrmRecruitInterviewRespVO>({
  id: undefined,
  candidateId: 0,
  type: HrmRecruitInterviewType.VIDEO,
  interviewEmployeeId: undefined,
  otherInterviewEmployeeIds: [],
  interviewTime: undefined,
  address: '',
  remark: ''
})
const formRules = reactive<FormRules>({
  type: [{ required: true, message: '面试方式不能为空', trigger: 'change' }],
  interviewEmployeeId: [{ required: true, message: '主面试官不能为空', trigger: 'change' }],
  interviewTime: [{ required: true, message: '面试时间不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(
  type: FormType,
  candidateIdOrIds: number | number[],
  interview?: HrmRecruitInterviewRespVO,
  createTitle = '安排面试'
) {
  const isBatch = Array.isArray(candidateIdOrIds)
  formType.value = type
  candidateIds.value = isBatch ? [...candidateIdOrIds] : [candidateIdOrIds]
  dialogTitle.value =
    type === 'update' ? '更改面试安排' : type === 'batch' ? '批量安排面试' : createTitle
  dialogVisible.value = true
  resetForm(candidateIds.value[0])
  if (interview) {
    formData.value = {
      ...interview,
      otherInterviewEmployeeIds: interview.otherInterviewEmployeeIds ?? []
    }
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
    if (formType.value === 'update') {
      await updateRecruitInterview(formData.value)
      message.success(t('common.updateSuccess'))
    } else if (formType.value === 'batch') {
      const hasSuccess = await executeBatch(
        candidateIds.value.map((candidateId) =>
          createRecruitInterview({ ...formData.value, candidateId })
        )
      )
      if (!hasSuccess) {
        return
      }
    } else {
      await createRecruitInterview({
        ...formData.value,
        candidateId: candidateIds.value[0]
      })
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(candidateId: number) {
  formData.value = {
    id: undefined,
    candidateId,
    type: HrmRecruitInterviewType.VIDEO,
    interviewEmployeeId: undefined,
    otherInterviewEmployeeIds: [],
    interviewTime: undefined,
    address: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="dialogTitle" width="760">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElFormItem v-if="formType === 'batch'" label="候选人数">
        <ElInput :model-value="`${candidateIds.length} 人`" disabled />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="面试方式" prop="type">
            <ElSelect v-model="formData.type" class="!w-1/1" placeholder="请选择面试方式">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.HRM_RECRUIT_INTERVIEW_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="面试时间" prop="interviewTime">
            <ElDatePicker
              v-model="formData.interviewTime"
              class="!w-1/1"
              placeholder="请选择面试时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="主面试官" prop="interviewEmployeeId">
            <HrmEmployeeSelect
              v-model="formData.interviewEmployeeId"
              class="!w-1/1"
              :entry-status="HrmEmployeeEntryStatus.ACTIVE"
              placeholder="请选择主面试官"
              title="选择主面试官"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="其他面试官" prop="otherInterviewEmployeeIds">
            <HrmEmployeeSelect
              v-model="formData.otherInterviewEmployeeIds"
              class="!w-1/1"
              :entry-status="HrmEmployeeEntryStatus.ACTIVE"
              multiple
              placeholder="请选择其他面试官"
              title="选择其他面试官"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="面试地址" prop="address">
        <ElInput v-model="formData.address" maxlength="255" placeholder="请输入面试地址" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput
          v-model="formData.remark"
          :rows="3"
          maxlength="255"
          placeholder="请输入备注"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">取消</ElButton>
    </template>
  </Dialog>
</template>
