<!-- 填写门禁：访问密码与白名单凭证 -->
<script lang="ts" setup>
import type { SurveyShareGateReqVO, SurveyShareRespVO } from '@/api/survey/share'

import { toPlainText } from '@/utils'
import { SurveyAccessModeEnum } from '@/utils/constants'
import { SurveyPanel } from '@/views/survey/components/form'

defineOptions({ name: 'SurveyGateForm' })

const props = defineProps<{
  error?: string // 校验失败的提示
  info: SurveyShareRespVO // 问卷信息
  loading?: boolean // 是否校验中
}>()

const emit = defineEmits<{
  submit: [gate: Omit<SurveyShareGateReqVO, 'channelCode' | 'code' | 'k'>]
}>()

const formData = reactive({ password: '', extKey: '' })
const tip = ref('') // 未填写时的提示

const isPassword = computed(() => props.info.accessMode === SurveyAccessModeEnum.PASSWORD)

/** 提交门禁信息 */
function handleSubmit() {
  tip.value = ''
  const { password, extKey } = formData
  if (isPassword.value && !password) {
    tip.value = '请输入访问密码'
    return
  }
  if (!isPassword.value && !extKey.trim()) {
    tip.value = '请输入凭证'
    return
  }
  emit('submit', isPassword.value ? { password } : { extKey })
}
</script>

<template>
  <SurveyPanel :title="info.title" :description="toPlainText(info.description)">
    <form class="mt-24px flex flex-col gap-12px text-left" @submit.prevent="handleSubmit">
      <ElInput
        v-if="isPassword"
        v-model="formData.password"
        type="password"
        size="large"
        show-password
        autocomplete="off"
        maxlength="64"
        placeholder="请输入访问密码"
        aria-label="访问密码"
      />
      <ElInput
        v-else
        v-model="formData.extKey"
        size="large"
        autocomplete="off"
        maxlength="128"
        placeholder="请输入发放给你的凭证"
        aria-label="凭证"
      />
      <div v-if="tip || error" class="text-13px text-[var(--el-color-danger)]" role="alert">
        {{ tip || error }}
      </div>
      <ElButton type="primary" size="large" native-type="submit" :loading="loading">
        开始填写
      </ElButton>
    </form>
  </SurveyPanel>
</template>
