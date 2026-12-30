<!-- 统计报表的访问密码 -->
<script lang="ts" setup>
import type { SurveyShareReportRespVO } from '@/api/survey/share/report'

import { SurveyPanel } from '@/views/survey/components/form'

defineOptions({ name: 'SurveyShareReportPasswordForm' })

defineProps<{
  error?: string // 校验失败的提示
  info: SurveyShareReportRespVO // 报表信息
  loading?: boolean // 是否校验中
}>()

const emit = defineEmits<{
  submit: [password: string]
}>()

const password = ref('')
const tip = ref('') // 未填写时的提示

/** 提交密码 */
function handleSubmit() {
  tip.value = password.value ? '' : '请输入访问密码'
  if (tip.value) {
    return
  }
  emit('submit', password.value)
}
</script>

<template>
  <SurveyPanel :title="info.title" description="查看统计报表需要访问密码">
    <form class="mt-24px flex flex-col gap-12px text-left" @submit.prevent="handleSubmit">
      <ElInput
        v-model="password"
        type="password"
        size="large"
        show-password
        autocomplete="off"
        maxlength="32"
        placeholder="请输入访问密码"
        aria-label="访问密码"
      />
      <div v-if="tip || error" class="text-13px text-[var(--el-color-danger)]" role="alert">
        {{ tip || error }}
      </div>
      <ElButton type="primary" size="large" native-type="submit" :loading="loading">
        查看报表
      </ElButton>
    </form>
  </SurveyPanel>
</template>
