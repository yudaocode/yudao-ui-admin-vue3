<!-- 公开统计报表设置弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import { getSurveySetting, updateSurveyReportShareSetting } from '@/api/survey/survey'
import { useClipboard } from '@/hooks/web/useClipboard'
import { getPasswordError, getSurveyReportUrl, MIN_PASSWORD_LENGTH } from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataReportShareDialog' })

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { survey, surveyId } = useDataContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const sharing = ref(false) // 已保存的开启状态，保存前不展示链接
const savedPassword = ref('') // 已保存的访问密码
const defaultData = {
  enabled: false,
  password: ''
}
const formData = ref({ ...defaultData })
const formRules: FormRules = {
  password: [
    { whitespace: true, message: '访问密码不能全为空格', trigger: 'blur' },
    {
      validator: (_rule, value, callback) => {
        // 没有修改时沿用原密码，不限制历史密码的长度
        const error = value === savedPassword.value ? '' : getPasswordError(value)
        callback(error ? new Error(error) : undefined)
      },
      trigger: 'blur'
    }
  ]
}
const formRef = ref<FormInstance>()

const url = computed(() => getSurveyReportUrl(router, survey.value.code))

/** 打开弹窗，加载失败时关闭，避免用默认值覆盖已有设置 */
async function open() {
  resetForm()
  dialogVisible.value = true
  formLoading.value = true
  try {
    const { reportShare } = await getSurveySetting(surveyId.value)
    sharing.value = !!reportShare?.enabled
    savedPassword.value = reportShare?.password ?? ''
    formData.value = { enabled: sharing.value, password: savedPassword.value }
  } catch {
    dialogVisible.value = false
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  sharing.value = false
  savedPassword.value = ''
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 提交表单，保存后保留弹窗，便于复制链接 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    await updateSurveyReportShareSetting({ surveyId: surveyId.value, ...formData.value })
    sharing.value = formData.value.enabled
    savedPassword.value = formData.value.password
    message.success('保存成功')
  } finally {
    formLoading.value = false
  }
}

/** 复制链接 */
async function handleCopy() {
  if (await copy(url.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 供父组件打开公开统计报表设置弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="公开统计" width="560">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="130px"
      @submit.prevent
    >
      <ElFormItem prop="enabled">
        <template #label>
          <Tooltip
            title="公开统计报表"
            message="开启后，获得链接的人无需登录即可查看汇总统计，不展示填写人信息与文本题的原始作答"
          />
        </template>
        <ElSwitch v-model="formData.enabled" />
      </ElFormItem>
      <ElFormItem label="访问密码" prop="password">
        <ElInput
          v-model="formData.password"
          type="password"
          show-password
          autocomplete="new-password"
          maxlength="32"
          :placeholder="`至少 ${MIN_PASSWORD_LENGTH} 位，留空表示免密访问`"
        />
      </ElFormItem>
    </ElForm>

    <!-- 链接 -->
    <div v-if="sharing" class="border-t border-[var(--el-border-color-lighter)] pt-16px">
      <ElAlert
        v-if="!survey.version"
        type="warning"
        show-icon
        :closable="false"
        class="!mb-12px"
        title="问卷还没有发布，发布后才能打开公开统计报表"
      />
      <ElInput :model-value="url" readonly aria-label="公开统计报表链接" />
      <div class="mt-12px flex items-center gap-12px">
        <ElButton type="primary" @click="handleCopy">复制链接</ElButton>
        <a :href="url" target="_blank" rel="noopener">
          <ElButton>新窗口打开</ElButton>
        </a>
      </div>
      <div class="mt-12px flex flex-col items-center">
        <Qrcode :text="url" :width="200" :options="{ width: 200, margin: 2 }" />
        <span class="text-12px text-[var(--el-text-color-secondary)]">扫码查看统计报表</span>
      </div>
    </div>
    <template #footer>
      <ElButton type="primary" :loading="formLoading" @click="submitForm">保存</ElButton>
      <ElButton @click="dialogVisible = false">关闭</ElButton>
    </template>
  </Dialog>
</template>
