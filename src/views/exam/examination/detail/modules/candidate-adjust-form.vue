<!-- 考生个人调整表单：加时、加考、个人截止时间；批量调整时，只修改勾选的项 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  ExamCandidateAdjustReqVO,
  ExamCandidateRespVO
} from '@/api/exam/examination/candidate'

import { adjustCandidateList } from '@/api/exam/examination/candidate'

defineOptions({ name: 'ExamCandidateAdjustForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const names = ref('')
const batch = ref(false) // 是否批量调整
const checked = reactive({ extraMinutes: true, extraAttempts: true, customEndTime: true }) // 批量调整时，需要修改的项
const formData = ref({
  examinationId: 0,
  ids: [] as number[],
  extraMinutes: 0,
  extraAttempts: 0,
  customEndTime: undefined as number | undefined, // 时间戳
  reason: ''
})
const formRules = reactive<FormRules>({
  reason: [
    { required: true, message: '调整原因不能为空', trigger: 'blur' },
    { max: 255, message: '调整原因长度不能超过 255 个字符', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开表单；只有一名考生时，回显当前的调整 */
function open(examinationId: number, rows: ExamCandidateRespVO[]) {
  names.value = rows.map((row) => row.nickname).join('、')
  batch.value = rows.length > 1
  const row = batch.value ? undefined : rows[0]
  checked.extraMinutes = !batch.value
  checked.extraAttempts = !batch.value
  checked.customEndTime = !batch.value
  // TODO @AI：是不是后端已经可以保证？row 的值了呀。没必要这么防御性？
  formData.value = {
    examinationId,
    ids: rows.map((item) => item.id),
    extraMinutes: row?.extraMinutes ?? 0,
    extraAttempts: row?.extraAttempts ?? 0,
    customEndTime: row?.customEndTime ? Number(row.customEndTime) : undefined,
    reason: ''
  }
  formRef.value?.clearValidate()
  dialogVisible.value = true
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  if (!checked.extraMinutes && !checked.extraAttempts && !checked.customEndTime) {
    message.warning('请勾选需要调整的项')
    return
  }
  formLoading.value = true
  try {
    // 提交请求；没有勾选的项不传，避免覆盖考生原有的调整
    const { extraMinutes, extraAttempts, customEndTime, ...rest } = formData.value
    await adjustCandidateList({
      ...rest,
      extraMinutes: checked.extraMinutes ? extraMinutes : undefined,
      extraAttempts: checked.extraAttempts ? extraAttempts : undefined,
      updateCustomEndTime: checked.customEndTime,
      customEndTime: checked.customEndTime ? customEndTime : undefined
    } as unknown as ExamCandidateAdjustReqVO)
    message.success('操作成功')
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
  <Dialog v-model="dialogVisible" title="个人调整" width="560">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem label="考生">{{ names }}</ElFormItem>
      <ElAlert
        v-if="batch"
        :closable="false"
        class="!mb-15px"
        show-icon
        title="批量调整时，只修改勾选的项，其它项保持考生原有的设置"
        type="info"
      />
      <ElFormItem label="个人加时" prop="extraMinutes">
        <template #label>
          <Tooltip message="单位：分钟，每次作答都增加" title="个人加时" />
        </template>
        <div class="flex w-full items-center">
          <ElCheckbox v-if="batch" v-model="checked.extraMinutes" class="!mr-10px" />
          <ElInputNumber
            v-model="formData.extraMinutes"
            :disabled="!checked.extraMinutes"
            :max="1440"
            :min="0"
            :precision="0"
            class="!flex-1"
            controls-position="right"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="加考次数" prop="extraAttempts">
        <div class="flex w-full items-center">
          <ElCheckbox v-if="batch" v-model="checked.extraAttempts" class="!mr-10px" />
          <ElInputNumber
            v-model="formData.extraAttempts"
            :disabled="!checked.extraAttempts"
            :max="10"
            :min="0"
            :precision="0"
            class="!flex-1"
            controls-position="right"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="个人截止" prop="customEndTime">
        <div class="flex w-full items-center">
          <ElCheckbox v-if="batch" v-model="checked.customEndTime" class="!mr-10px" />
          <ElDatePicker
            v-model="formData.customEndTime"
            :disabled="!checked.customEndTime"
            class="!flex-1"
            placeholder="不填写表示使用考试的截止时间"
            type="datetime"
            value-format="x"
          />
        </div>
      </ElFormItem>
      <ElFormItem label="调整原因" prop="reason">
        <ElInput v-model="formData.reason" placeholder="请输入调整原因" type="textarea" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
