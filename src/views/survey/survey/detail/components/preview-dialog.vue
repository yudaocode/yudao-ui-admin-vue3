<!-- 问卷预览：答案只保留在当前弹窗，不提交 -->
<script lang="ts" setup>
import type { SurveyQuotaRespVO } from '@/api/survey/types'
import type { SurveyAnswers } from '@/api/survey/types'

import type { SurveyPreviewOptions } from './types'

import { getSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { getAreaTree } from '@/api/system/area'
import { SurveyPreviewDeviceEnum, SurveyPreviewDeviceOptions } from '@/utils/constants'
import { SurveyRenderer } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveyPreviewDialog' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const device = ref<string>(SurveyPreviewDeviceEnum.PC)
const options = shallowRef<SurveyPreviewOptions>()
const answers = ref<SurveyAnswers>({})
const quotas = ref<SurveyQuotaRespVO[]>([])
const serverTime = ref(Date.now())
const rendererKey = ref(0) // 重新作答时重建填报组件，回到第一页

/** 打开预览 */
async function open(data: SurveyPreviewOptions) {
  options.value = data
  quotas.value = []
  dialogVisible.value = true
  handleReset()
  loading.value = !!data.surveyId
  if (!data.surveyId) {
    return
  }
  try {
    const list = await getSurveyOptionQuotaList(data.surveyId)
    // 加载期间已关闭或打开其它问卷，不再更新
    if (!dialogVisible.value || options.value !== data) {
      return
    }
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
  } catch {
    // 名额只用于演示，加载失败时仍可预览题目
    if (options.value === data) {
      quotas.value = []
    }
  } finally {
    if (options.value === data) {
      loading.value = false
    }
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
        <ElRadioButton
          v-for="item in SurveyPreviewDeviceOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadioButton>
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
      <div
        class="mx-auto h-[65vh] overflow-auto"
        :class="device === SurveyPreviewDeviceEnum.MOBILE ? 'w-375px' : ''"
      >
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
          :load-area-tree="getAreaTree"
          @submit="handleSubmit"
        />
      </div>
    </div>
  </Dialog>
</template>
