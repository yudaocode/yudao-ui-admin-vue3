<!-- 外部填报对象新增和编辑表单；新增后展示专属链接 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  SurveyRespondentExternalSaveReqVO,
  SurveyRespondentRespVO
} from '@/api/survey/survey/respondent'

import {
  createSurveyRespondentExternal,
  updateSurveyRespondentExternal
} from '@/api/survey/survey/respondent'
import { SilentRequestError } from '@/config/axios/service'
import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyShareParamEnum } from '@/utils/constants'
import { getSurveyShareUrl } from '@/views/survey/utils'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyRespondentExternalForm' })
const emit = defineEmits<{ success: [] }>()

const CODE_LENGTH = 12
const CODE_CHARS = 'abcdefghijkmnpqrstuvwxyz23456789' // 32 个字符，去掉易混淆的 l、o、0、1

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { survey } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const submitError = ref('') // 保存失败的原因，在弹窗内展示
const extKeyMask = ref('')
const formData = ref<SurveyRespondentExternalSaveReqVO>(getDefaultData())
const formRules: FormRules = {
  extKey: [{ validator: validateKey, trigger: 'blur' }],
  extEmail: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()
const linkVisible = ref(false)
const link = ref('')

/** 表单默认值 */
function getDefaultData(): SurveyRespondentExternalSaveReqVO {
  return {
    surveyId: survey.value.id,
    extKey: '',
    extName: '',
    extEmail: ''
  }
}

/** 校验凭证 */
function validateKey(_rule: unknown, value: string, callback: (error?: Error) => void) {
  const missing = !formData.value.id && !value?.trim()
  callback(missing ? new Error('凭证不能为空') : undefined)
}

/** 生成凭证，使用密码学安全的随机数 */
function handleGenerate() {
  const bytes = crypto.getRandomValues(new Uint8Array(CODE_LENGTH))
  formData.value.extKey = Array.from(bytes, (byte) => CODE_CHARS[byte % CODE_CHARS.length]).join('')
}

/** 打开表单 */
function open(row?: SurveyRespondentRespVO) {
  formData.value = getDefaultData()
  extKeyMask.value = row?.extKeyMask ?? ''
  if (row) {
    formData.value.id = row.id
    formData.value.extName = row.extName ?? ''
    formData.value.extEmail = row.extEmail ?? ''
  } else {
    handleGenerate()
  }
  submitError.value = ''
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
  const { extKey, ...data } = formData.value
  submitError.value = ''
  formLoading.value = true
  try {
    // 提交请求
    if (data.id) {
      await updateSurveyRespondentExternal(data)
    } else {
      await createSurveyRespondentExternal({ ...data, extKey })
    }
  } catch (error) {
    if (!(error instanceof SilentRequestError)) {
      throw error
    }
    submitError.value = error.message
    return
  } finally {
    formLoading.value = false
  }
  message.success('操作成功')
  dialogVisible.value = false
  if (!data.id && extKey) {
    link.value = getSurveyShareUrl(router, survey.value.code, {
      [SurveyShareParamEnum.CREDENTIAL]: extKey.trim()
    })
    linkVisible.value = true
  }
  // 发送操作成功的事件
  emit('success')
}

/** 复制专属链接 */
async function handleCopy() {
  if (await copy(link.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 修改内容后清除上次保存失败的提示 */
watch(
  formData,
  () => {
    submitError.value = ''
  },
  { deep: true }
)

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    :title="formData.id ? '编辑外部人员' : '添加外部人员'"
    width="560"
  >
    <ElAlert
      v-if="submitError"
      type="error"
      show-icon
      :closable="false"
      :title="submitError"
      class="!mb-12px"
    />
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="90px"
    >
      <ElFormItem v-if="formData.id" label="凭证">{{ extKeyMask }}</ElFormItem>
      <ElFormItem v-else label="凭证" prop="extKey" required>
        <ElInput v-model="formData.extKey" maxlength="128" placeholder="区分大小写">
          <template #append>
            <ElButton @click="handleGenerate">重新生成</ElButton>
          </template>
        </ElInput>
        <div class="text-12px text-[var(--el-text-color-secondary)]">
          默认随机生成，也可以改为手机号、工号等。保存后不能修改，列表只显示部分内容
        </div>
      </ElFormItem>
      <ElFormItem label="姓名" prop="extName">
        <ElInput v-model="formData.extName" maxlength="50" placeholder="请输入姓名" />
      </ElFormItem>
      <ElFormItem label="邮箱" prop="extEmail">
        <ElInput
          v-model="formData.extEmail"
          maxlength="128"
          placeholder="用于发送邀请邮件，可不填"
        />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton type="primary" :disabled="formLoading" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 专属链接 -->
  <Dialog v-model="linkVisible" title="专属链接" width="560">
    <ElAlert
      type="warning"
      show-icon
      :closable="false"
      title="链接包含完整凭证，关闭后不再显示，请复制后单独发给本人"
      class="!mb-12px"
    />
    <ElInput :model-value="link" readonly>
      <template #append><ElButton @click="handleCopy">复制</ElButton></template>
    </ElInput>
    <div v-if="!survey.version" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
      问卷发布后，链接才能打开
    </div>
  </Dialog>
</template>
