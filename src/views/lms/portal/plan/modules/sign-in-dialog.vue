<!-- 学员签到弹窗：输入 6 位口令，或用扫码枪录入二维码内容 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPortalPlanRespVO, LmsPortalSignInReqVO } from '@/api/lms/portal/plan'

import { signIn } from '@/api/lms/portal/plan'
import { parseId } from '@/utils'

defineOptions({ name: 'LmsPortalSignInDialog' })
const emit = defineEmits<{ success: [] }>()

type SignInSchedule = Pick<LmsPortalPlanRespVO['schedules'][number], 'id' | 'title'> // 签到所需的排课信息

const message = useMessage()

const CODE_PATTERN = /^\d{6}$/ // 6 位数字口令
const QR_PATTERN = /^LMS_SIGN:(\d+):(\d{6})$/ // 二维码内容，依次为排课编号与 6 位口令

const dialogVisible = ref(false)
const formLoading = ref(false)
const schedule = ref<SignInSchedule>()
const defaultData: Partial<LmsPortalSignInReqVO> = {
  scheduleId: undefined,
  code: ''
}
const formData = ref<Partial<LmsPortalSignInReqVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [
    { required: true, whitespace: true, message: '签到口令不能为空', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        const valid = !value || CODE_PATTERN.test(value) || QR_PATTERN.test(value)
        callback(valid ? undefined : new Error('请输入 6 位数字口令'))
      },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
function open(row: SignInSchedule) {
  resetForm()
  formData.value.scheduleId = row.id
  schedule.value = row
  dialogVisible.value = true
}

/** 构建签到请求，二维码不属于当前场次时返回空 */
function buildSignInReqVO(): LmsPortalSignInReqVO | undefined {
  const data = formData.value as LmsPortalSignInReqVO
  const matched = QR_PATTERN.exec(data.code)
  if (!matched) {
    return data
  }
  return parseId(matched[1]) === data.scheduleId
    ? { scheduleId: data.scheduleId, code: matched[2] }
    : undefined
}

/** 提交签到 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const data = buildSignInReqVO()
  if (!data) {
    message.warning('二维码不属于当前场次，请核对后重试')
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    await signIn(data)
    message.success('签到成功')
    dialogVisible.value = false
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

/** 供父组件打开签到弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="签到" width="440">
    <div data-testid="lms-signin-dialog">
      <p class="mb-16px text-center text-16px font-bold">{{ schedule?.title }}</p>
      <ElForm
        ref="formRef"
        v-loading="formLoading"
        :model="formData"
        :rules="formRules"
        label-width="80px"
        @submit.prevent
      >
        <ElFormItem label="签到口令" prop="code">
          <ElInput
            v-model="formData.code"
            autofocus
            placeholder="请输入讲师出示的 6 位口令"
            @keyup.enter="submitForm"
          />
        </ElFormItem>
      </ElForm>
    </div>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">签 到</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
