<!-- 学员签到弹窗：输入 6 位口令，或用扫码枪录入二维码内容 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { LmsPortalPlanRespVOSchedule, LmsPortalSignInReqVO } from '@/api/lms/portal/study'

import { signIn } from '@/api/lms/portal/study'
import { parseId } from '@/utils'

defineOptions({ name: 'LmsPortalSignInDialog' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const CODE_PATTERN = /^\d{6}$/ // 6 位数字口令
const QR_PATTERN = /^LMS_SIGN:(\d+):(\d{6})$/ // 二维码内容，依次为排课编号与 6 位口令

const dialogVisible = ref(false)
const formLoading = ref(false)
const schedule = ref<LmsPortalPlanRespVOSchedule>()
const formData = reactive({ code: '' })
const formRules = reactive<FormRules>({
  code: [
    { required: true, message: '签到口令不能为空', trigger: 'blur' },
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
function open(row: LmsPortalPlanRespVOSchedule) {
  schedule.value = row
  formData.code = ''
  formRef.value?.clearValidate()
  dialogVisible.value = true
}

/** 构建签到请求，二维码不属于当前场次时返回空 */
function buildSignInReqVO(): LmsPortalSignInReqVO | undefined {
  const scheduleId = schedule.value!.id
  const matched = QR_PATTERN.exec(formData.code)
  if (!matched) {
    return {
      scheduleId,
      code: formData.code
    }
  }
  return parseId(matched[1]) === scheduleId ? { scheduleId, code: matched[2] } : undefined
}

/** 提交签到 */
async function submitForm() {
  // 校验表单
  formData.code = formData.code.trim()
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
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开弹窗 */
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
