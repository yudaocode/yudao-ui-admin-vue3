<!-- 问卷预览：答案只保留在当前弹窗，不提交 -->
<script lang="ts" setup>
import type { SurveyPublicQuotaRespVO } from '@/api/survey/public'
import type { SurveyAnswers } from '@/api/survey/types'

import type { SurveyPreviewOptions } from './types'

import { getSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { getPublicAreaTree } from '@/api/survey/public'
import { SurveyRenderer } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveyPreviewDialog' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const device = ref<'mobile' | 'pc'>('pc')
const options = ref<SurveyPreviewOptions>()
const answers = ref<SurveyAnswers>({})
const quotas = ref<SurveyPublicQuotaRespVO[]>([])
const serverTime = ref(Date.now())
const rendererKey = ref(0) // 重新作答时重建填报组件，回到第一页

/** 打开预览 */
async function open(data: SurveyPreviewOptions) {
  options.value = data
  quotas.value = []
  dialogVisible.value = true
  handleReset()
  if (!data.surveyId) {
    return
  }
  loading.value = true
  try {
    const list = await getSurveyOptionQuotaList(data.surveyId)
    // 只按配置的上限演示，不使用真实占用
    quotas.value = list
      .filter((item) => !item.removed)
      .map((item) => ({
        questionKey: item.questionKey,
        type: item.type,
        itemKey: item.itemKey,
        remain: item.limitCount,
        full: item.limitCount <= 0,
        expired: false
      }))
  } finally {
    loading.value = false
  }
}

/** 重新作答 */
function handleReset() {
  answers.value = {}
  serverTime.value = Date.now()
  rendererKey.value++
}

/** 提交校验 */
function handleSubmit() {
  message.success('校验通过，预览不会提交答卷')
}

/** 供父组件打开预览弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="问卷预览" width="1000" destroy-on-close>
    <div class="mb-12px flex items-center justify-between">
      <ElRadioGroup v-model="device" size="small">
        <ElRadioButton value="pc">电脑</ElRadioButton>
        <ElRadioButton value="mobile">手机</ElRadioButton>
      </ElRadioGroup>
      <ElButton size="small" @click="handleReset">重新作答</ElButton>
    </div>
    <ElAlert
      v-if="quotas.length > 0"
      type="info"
      show-icon
      :closable="false"
      title="名额按设置的上限演示，不代表实时余量"
      class="!mb-12px"
    />
    <div v-loading="loading" class="bg-[var(--el-fill-color-light)]">
      <div class="mx-auto h-[65vh] overflow-auto" :class="device === 'mobile' ? 'w-375px' : ''">
        <SurveyRenderer
          v-if="options && !loading"
          :key="rendererKey"
          v-model="answers"
          mode="preview"
          :schema="options.schema"
          :title="options.title"
          :description="options.description ?? ''"
          :anonymous="options.anonymous ?? false"
          :quotas="quotas"
          :server-time="serverTime"
          :load-area-tree="getPublicAreaTree"
          @submit="handleSubmit"
        />
      </div>
    </div>
  </Dialog>
</template>
