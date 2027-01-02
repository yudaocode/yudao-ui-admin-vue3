<!-- OCR 识图填表：识别场景，以及各识别字段回填的题目 -->
<script lang="ts" setup>
import type { SurveyOcrConfig, SurveyQuestion } from '@/api/survey/types'

import {
  SurveyOcrSceneEnum,
  SurveyOcrSceneOptions,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { SURVEY_OCR_TARGET_TYPES } from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'
import { useOcrStatus } from '../composables/use-ocr-status'
import { patchObject } from '../utils'

defineOptions({ name: 'SurveyDesignerOcrConfig' })

const props = defineProps<{
  question: SurveyQuestion // 顶层题目
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion] }>()

const { labels, questions } = useDesigner()
const { loadOcrStatus, ocrStatus } = useOcrStatus()

const isUpload = computed(() => props.question.type === SurveyQuestionTypeEnum.UPLOAD)
const config = computed<SurveyOcrConfig>(() => props.question.props?.ocr ?? { enabled: false })
const scene = computed(() =>
  SurveyOcrSceneOptions.find((item) => item.value === config.value.scene)
)
const targetMap = computed(
  () => new Map((config.value.mappings ?? []).map(({ field, targetKey }) => [field, targetKey]))
) // 识别字段 → 回填的题目 Key
const targets = computed(() =>
  questions.value.filter((question) => SURVEY_OCR_TARGET_TYPES.includes(question.type))
)

/** 获取没有选择题目时的提示；文本题没有设置任何回填时，主要字段回填到本题 */
function getPlaceholder(field: string): string {
  const isDefault =
    !isUpload.value && targetMap.value.size === 0 && field === scene.value?.defaultField
  return isDefault ? '默认回填到本题' : '不回填'
}

/** 获取目标题的名称 */
function getTargetLabel(key: string): string {
  const label = labels.value.get(key) ?? key
  return key === props.question.key ? `${label}（本题）` : label
}

/** 题目是否已被其它字段选用；一道题只能回填一个字段 */
function isTargetUsed(field: string, key: string): boolean {
  return [...targetMap.value].some(([name, targetKey]) => name !== field && targetKey === key)
}

/** 修改配置 */
function updateConfig(patch: Partial<SurveyOcrConfig>) {
  const ocr = patchObject(config.value, patch)
  emit('change', { ...props.question, props: { ...props.question.props, ocr } })
}

/** 开启或关闭；关闭后保留已有的设置 */
function handleEnabled(enabled: boolean) {
  const defaultScene = isUpload.value ? SurveyOcrSceneEnum.ID_CARD : SurveyOcrSceneEnum.GENERAL_TEXT
  updateConfig({ enabled, scene: config.value.scene ?? defaultScene })
}

/** 切换场景，只保留新场景也有的字段 */
function handleScene(value: string) {
  const fields = SurveyOcrSceneOptions.find((item) => item.value === value)?.fields ?? []
  updateConfig({
    scene: value,
    mappings: config.value.mappings?.filter((mapping) =>
      fields.some((item) => item.field === mapping.field)
    )
  })
}

/** 修改字段回填的题目，清空时不回填 */
function handleTarget(field: string, targetKey?: string) {
  const mappings = (config.value.mappings ?? []).filter((mapping) => mapping.field !== field)
  updateConfig({ mappings: targetKey ? [...mappings, { field, targetKey }] : mappings })
}

/** 初始化 */
onMounted(loadOcrStatus)
</script>

<template>
  <div>
    <ElFormItem label="OCR 识图填表">
      <template #label>
        <Tooltip
          title="OCR 识图填表"
          message="填写者拍照或选择图片后，自动识别证照、文字并回填到题目；发布后生效"
        />
      </template>
      <ElSwitch
        :model-value="config.enabled"
        active-text="启用 OCR 识图回填"
        @change="(value) => handleEnabled(!!value)"
      />
      <div v-if="ocrStatus" class="mt-4px w-full leading-24px">
        <ElTag :type="ocrStatus.enabled ? 'success' : 'info'">
          当前引擎：{{ ocrStatus.clientName }}
        </ElTag>
      </div>
    </ElFormItem>
    <template v-if="config.enabled">
      <ElAlert
        v-if="ocrStatus && !ocrStatus.enabled"
        title="当前后端未配置 OCR 服务商（yudao.survey.ocr.client），配置后填写页自动显示识图按钮"
        type="warning"
        :closable="false"
        class="!mb-14px"
      />
      <ElFormItem label="识别场景">
        <ElSelect :model-value="config.scene" class="!w-full" @change="handleScene">
          <ElOption
            v-for="item in SurveyOcrSceneOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="scene" label="字段回填">
        <template #label>
          <Tooltip
            title="字段回填"
            message="可回填到文本、身份证、数字、单选、下拉单选与日期题；选择题按选项名称匹配，日期自动统一格式"
          />
        </template>
        <div
          v-for="item in scene.fields"
          :key="item.field"
          class="mb-8px w-full flex items-center gap-8px"
        >
          <span class="w-90px flex-none text-13px leading-18px">{{ item.label }}</span>
          <ElSelect
            :model-value="targetMap.get(item.field)"
            clearable
            filterable
            :placeholder="getPlaceholder(item.field)"
            :aria-label="`${item.label}回填的题目`"
            class="min-w-0 flex-1"
            @change="(key?: string) => handleTarget(item.field, key)"
          >
            <ElOption
              v-for="target in targets"
              :key="target.key"
              :label="getTargetLabel(target.key)"
              :value="target.key"
              :disabled="isTargetUsed(item.field, target.key)"
            />
          </ElSelect>
        </div>
        <div
          v-if="isUpload && targetMap.size === 0"
          class="text-12px text-[var(--el-color-warning)] leading-18px"
        >
          还没有选择回填的题目，识别后不会回填任何内容
        </div>
      </ElFormItem>
    </template>
  </div>
</template>
