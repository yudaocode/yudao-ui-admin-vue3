<!-- 填写门禁：访问密码与白名单凭证 -->
<script lang="ts" setup>
import type { SurveyShareGateReqVO, SurveyShareRespVO } from '@/api/survey/share'

import { toPlainText } from '@/utils'
import { SurveyAccessModeEnum } from '@/utils/constants'
import { SurveyPanel } from '@/views/survey/components/form'
import { useSurveyText } from '@/views/survey/utils'

defineOptions({ name: 'SurveyGateForm' })

const props = defineProps<{
  error?: string // 校验失败的提示
  info: SurveyShareRespVO // 问卷信息
  loading?: boolean // 是否校验中
}>()

const emit = defineEmits<{
  submit: [gate: Omit<SurveyShareGateReqVO, 'channelCode' | 'code' | 'k'>]
}>()

const t = useSurveyText()

const formData = reactive({ password: '', extKey: '' })
const tip = ref('') // 未填写时的提示

const isPassword = computed(() => props.info.accessMode === SurveyAccessModeEnum.PASSWORD)

/** 提交门禁信息 */
function handleSubmit() {
  tip.value = ''
  const { password, extKey } = formData
  if (isPassword.value && !password) {
    tip.value = t('passwordPlaceholder')
    return
  }
  if (!isPassword.value && !extKey.trim()) {
    tip.value = t('credentialRequired')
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
        :placeholder="t('passwordPlaceholder')"
        :aria-label="t('password')"
      />
      <ElInput
        v-else
        v-model="formData.extKey"
        size="large"
        autocomplete="off"
        maxlength="128"
        :placeholder="t('credentialPlaceholder')"
        :aria-label="t('credential')"
      />
      <div v-if="tip || error" class="text-13px text-[var(--el-color-danger)]" role="alert">
        {{ tip || error }}
      </div>
      <ElButton type="primary" size="large" native-type="submit" :loading="loading">
        {{ t('startFill') }}
      </ElButton>
    </form>
  </SurveyPanel>
</template>
