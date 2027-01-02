<!-- 问卷预览：答案只保留在当前弹窗，不提交 -->
<script lang="ts" setup>
import type { SurveyQuotaRespVO } from '@/api/survey/types'
import type { SurveyAnswers } from '@/api/survey/types'

import type { SurveyPreviewOptions } from './types'

import {
  getPortalAnswerDeptSimpleList,
  getPortalAnswerUserSimpleList
} from '@/api/survey/portal/answer'
import { createSurveyPreviewCode, getSurveyOcrStatus } from '@/api/survey/survey'
import { getSurveyOptionQuotaList } from '@/api/survey/survey/option-quota'
import { getAreaTree } from '@/api/system/area'
import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyPreviewDeviceEnum, SurveyPreviewDeviceOptions } from '@/utils/constants'
import { SurveyLocaleSwitch, useSurveyLocale } from '@/views/survey/components/form'
import {
  buildDrawnSchema,
  createDefaultAnswers,
  drawQuestionKeys,
  hasOcrQuestion
} from '@/views/survey/components/schema'
import { SurveyRenderer } from '@/views/survey/components/widgets'
import { getSurveyPreviewUrl } from '@/views/survey/utils'

defineOptions({ name: 'SurveyPreviewDialog' })

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()

const dialogVisible = ref(false)
const loading = ref(false)
const device = ref<string>(SurveyPreviewDeviceEnum.PC)
const options = shallowRef<SurveyPreviewOptions>()
const { locale, locales, localized, requestedLocale } = useSurveyLocale(
  () =>
    options.value && {
      ...options.value,
      description: options.value.description ?? ''
    }
)
const answers = ref<SurveyAnswers>({})
const drawnQuestionKeys = ref<string[]>() // 本次预览抽中的题目，重新作答时重新抽取
const quotas = ref<SurveyQuotaRespVO[]>([])
const serverTime = ref(Date.now())
const ocrEnabled = ref(false) // 后端是否已配置 OCR 服务商
const rendererKey = ref(0) // 重新作答时重建填报组件，回到第一页
const previewUrl = ref('') // 手机预览链接，关闭弹窗后清空
const previewLoading = ref(false)

/** 打开预览 */
async function open(data: SurveyPreviewOptions) {
  options.value = data
  requestedLocale.value = ''
  quotas.value = []
  ocrEnabled.value = false
  previewLoading.value = false
  dialogVisible.value = true
  handleReset()
  loadOcrStatus(data)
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
        fullStrategy: item.fullStrategy,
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

/** 加载 OCR 配置状态；没有题目启用识图填表时不需要 */
async function loadOcrStatus(data: SurveyPreviewOptions) {
  if (!hasOcrQuestion(data.schema.questions)) {
    return
  }
  try {
    const { enabled } = await getSurveyOcrStatus()
    if (options.value === data) {
      ocrEnabled.value = enabled
    }
  } catch {
    // 加载失败时不展示识图按钮，仍可预览题目
  }
}

/** 重新作答 */
function handleReset() {
  const schema = options.value?.schema
  drawnQuestionKeys.value = schema && drawQuestionKeys(schema)
  answers.value = schema
    ? createDefaultAnswers(buildDrawnSchema(schema, drawnQuestionKeys.value))
    : {}
  serverTime.value = Date.now()
  rendererKey.value++
}

/** 提交校验 */
function handleSubmit() {
  message.success('校验通过，预览不会提交答卷')
}

/** 生成手机预览链接 */
async function loadPreviewUrl() {
  const current = options.value
  if (!current?.surveyId || previewLoading.value) {
    return
  }
  previewLoading.value = true
  try {
    const code = await createSurveyPreviewCode(current.surveyId)
    // 生成期间已关闭或打开其它问卷，不再更新
    if (dialogVisible.value && options.value === current) {
      previewUrl.value = getSurveyPreviewUrl(router, code)
    }
  } finally {
    if (options.value === current) {
      previewLoading.value = false
    }
  }
}

/** 展开二维码，本次打开弹窗期间复用同一个链接 */
async function handleQrcodeShow() {
  if (!previewUrl.value) {
    await loadPreviewUrl()
  }
}

/** 复制预览链接 */
async function handleCopy() {
  if (await copy(previewUrl.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 关闭弹窗后清空预览链接，避免再次打开时使用旧的二维码 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    previewUrl.value = ''
  }
})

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
      <div class="flex items-center gap-8px">
        <ElPopover
          v-if="options?.surveyId"
          trigger="click"
          placement="bottom-end"
          :width="240"
          @show="handleQrcodeShow"
        >
          <template #reference>
            <ElButton size="small">
              <Icon icon="ep:iphone" class="mr-5px" />
              手机扫码预览
            </ElButton>
          </template>
          <div class="flex flex-col items-center">
            <div
              v-loading="previewLoading"
              class="h-180px w-180px flex items-center justify-center text-12px text-[var(--el-text-color-secondary)]"
            >
              <Qrcode v-if="previewUrl" :text="previewUrl" :width="180" />
              <span v-else-if="!previewLoading">二维码生成失败，请刷新</span>
            </div>
            <div class="my-8px text-center text-12px text-[var(--el-text-color-secondary)]">
              微信/手机扫码可预览当前已保存草稿（30 分钟有效）
            </div>
            <div>
              <ElButton link type="primary" :disabled="!previewUrl" @click="handleCopy">
                复制链接
              </ElButton>
              <ElButton link type="primary" :disabled="previewLoading" @click="loadPreviewUrl">
                刷新二维码
              </ElButton>
            </div>
          </div>
        </ElPopover>
        <ElButton size="small" class="!ml-0" @click="handleReset">重新作答</ElButton>
      </div>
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
        <SurveyLocaleSwitch v-if="!loading" v-model="locale" :locales="locales" />
        <SurveyRenderer
          v-if="options && localized && !loading"
          :key="rendererKey"
          v-model="answers"
          mode="preview"
          :schema="localized.schema"
          :drawn-question-keys="drawnQuestionKeys"
          :title="localized.title"
          :description="localized.description"
          :anonymous="options.anonymous ?? false"
          :quotas="quotas"
          :server-time="serverTime"
          :ocr-enabled="ocrEnabled"
          :load-area-tree="getAreaTree"
          :load-user-list="getPortalAnswerUserSimpleList"
          :load-dept-list="getPortalAnswerDeptSimpleList"
          @submit="handleSubmit"
        />
      </div>
    </div>
  </Dialog>
</template>
