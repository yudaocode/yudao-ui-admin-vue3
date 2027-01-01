<!-- 微信扫码引导：仅允许微信内填写的问卷，在微信外打开时展示 -->
<script lang="ts" setup>
import { Qrcode } from '@/components/qrcode'
import { SurveyPanel } from '@/views/survey/components/form'

defineOptions({ name: 'SurveyWechatGuide' })

defineProps<{
  title?: string // 问卷标题
  url: string // 当前问卷的完整链接
}>()
</script>

<template>
  <SurveyPanel title="请使用微信扫一扫填写" :description="title">
    <div class="mt-24px flex justify-center">
      <Qrcode :text="url" :width="200" />
    </div>
    <div class="mt-12px text-13px text-[var(--survey-text-secondary)]">
      手机浏览器可以截图后用微信识别，或复制链接到微信中打开
    </div>
  </SurveyPanel>
</template>
