<!-- 草稿预览页，免登录 -->
<script lang="ts" setup>
import type { SurveyAnswers, SurveyFormRespVO } from '@/api/survey/types'

import { getShareAreaTree, getSurveySharePreview } from '@/api/survey/share'
import { getErrorCode } from '@/config/axios/error'
import { SurveyShareErrorCodeEnum } from '@/utils/constants'
import {
  getQueryLocale,
  SurveyLocaleSwitch,
  SurveyPageShell,
  SurveyPanel,
  useSurveyLocale
} from '@/views/survey/components/form'
import {
  buildDrawnSchema,
  createDefaultAnswers,
  parseSchema
} from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'

defineOptions({ name: 'SurveySharePreview' })

const route = useRoute()
const message = useMessage()

const loading = ref(true)
const expired = ref(false) // 预览码无效或已过期，重试没有意义
const form = shallowRef<SurveyFormRespVO>()
const { locale, locales, localized, requestedLocale } = useSurveyLocale(() => form.value)
const answers = ref<SurveyAnswers>({})
const rendererKey = ref(0) // 重新作答时重建填报组件，回到第一页

requestedLocale.value = getQueryLocale(route.query)

/** 创建初始答案，只包含抽中的题目 */
function createInitialAnswers(): SurveyAnswers {
  return form.value
    ? createDefaultAnswers(buildDrawnSchema(form.value.schema, form.value.drawnQuestionKeys))
    : {}
}

/** 加载草稿 */
async function loadPreview() {
  loading.value = true
  expired.value = false
  try {
    const data = await getSurveySharePreview(String(route.params.code))
    const schema = parseSchema(data.schema)
    form.value = { ...data, schema }
    answers.value = createInitialAnswers()
  } catch (error) {
    expired.value = getErrorCode(error) === SurveyShareErrorCodeEnum.CODE_INVALID
  } finally {
    loading.value = false
  }
}

/** 重新作答 */
function handleReset() {
  answers.value = createInitialAnswers()
  rendererKey.value++
}

/** 提交校验 */
function handleSubmit() {
  message.success('校验通过，预览不会提交答卷')
}

/** 页面标题跟随问卷语言 */
watch(localized, (value) => {
  if (value) {
    document.title = value.title
  }
})

/** 初始化 */
onMounted(loadPreview)
</script>

<template>
  <SurveyPageShell :survey-style="form?.schema.style">
    <div
      v-if="loading"
      class="h-full flex items-center justify-center text-[var(--survey-text-secondary)]"
      role="status"
    >
      问卷加载中
    </div>
    <SurveyPanel
      v-else-if="expired"
      icon="ep:warning-filled"
      title="预览链接已失效或已过期"
      description="请在问卷预览中刷新二维码后重新扫码"
    />
    <SurveyPanel
      v-else-if="!form || !localized"
      icon="ep:warning-filled"
      title="问卷加载失败"
      description="网络异常，请稍后重试"
    >
      <ElButton class="mt-24px" type="primary" @click="loadPreview">重新加载</ElButton>
    </SurveyPanel>
    <template v-else>
      <div
        class="flex items-center justify-between gap-12px bg-[var(--el-color-warning-light-9)] px-16px py-8px text-13px text-[var(--el-color-warning-dark-2)]"
        role="status"
      >
        <span>草稿预览模式 · 填写内容仅本地校验演示，不会提交答卷</span>
        <ElButton class="shrink-0" size="small" @click="handleReset">重新作答</ElButton>
      </div>
      <SurveyLocaleSwitch v-model="locale" :locales="locales" />
      <SurveyRenderer
        :key="rendererKey"
        v-model="answers"
        mode="preview"
        :schema="localized.schema"
        :drawn-question-keys="form.drawnQuestionKeys"
        :title="localized.title"
        :description="localized.description"
        :anonymous="form.anonymous"
        :quotas="form.quotas"
        :server-time="form.serverTime"
        :max-upload-mb="form.maxUploadMb"
        :ocr-enabled="form.ocrEnabled"
        :load-area-tree="getShareAreaTree"
        :vote-stats="form.voteStats"
        @submit="handleSubmit"
      />
    </template>
  </SurveyPageShell>
</template>
