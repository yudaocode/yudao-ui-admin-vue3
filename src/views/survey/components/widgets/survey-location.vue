<!-- 地理定位：浏览器定位，无法定位时可手动填写经纬度 -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asMap, isEmptyValue, toText } from '../schema'
import AnswerText from './controls/answer-text.vue'
import NumberField from './controls/number-field.vue'

defineOptions({ name: 'SurveyLocation' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const TIMEOUT = 15000 // 定位超时，毫秒

const t = useSurveyText()

const locating = ref(false)
const failure = ref('') // 定位失败的原因
const manual = ref(false) // 是否手动填写经纬度

const data = computed(() => asMap(modelValue.value))
const hasPoint = computed(() => toText(data.value.lng) !== '' && toText(data.value.lat) !== '')
const pointText = computed(() =>
  hasPoint.value
    ? t('locatePoint', { lng: toText(data.value.lng), lat: toText(data.value.lat) })
    : ''
)
const answerText = computed(() =>
  [toText(data.value.addr), pointText.value].filter(Boolean).join('\n')
)
const invalid = computed(() => (props.errors?.length ?? 0) > 0)

/** 更新部分字段 */
function updateData(values: Record<string, any>) {
  const result = { ...data.value, ...values }
  modelValue.value = isEmptyValue(result) ? undefined : result
}

/** 保留 6 位小数，约 0.1 米 */
function roundDegree(value: number): number {
  return Math.round(value * 1e6) / 1e6
}

/** 定位失败，改为手动填写 */
function handleFailure(message: string) {
  locating.value = false
  failure.value = message
  manual.value = true
}

/** 获取当前位置 */
function handleLocate() {
  failure.value = ''
  if (!window.isSecureContext || !navigator.geolocation) {
    handleFailure(t('locateUnsupported'))
    return
  }
  locating.value = true
  navigator.geolocation.getCurrentPosition(
    ({ coords }) => {
      locating.value = false
      updateData({ lng: roundDegree(coords.longitude), lat: roundDegree(coords.latitude) })
    },
    (error) => {
      const denied = error.code === error.PERMISSION_DENIED
      handleFailure(denied ? t('locateDenied') : t('locateFailed'))
    },
    { enableHighAccuracy: true, timeout: TIMEOUT }
  )
}

/** 清除定位 */
function handleClear() {
  modelValue.value = undefined
}
</script>

<template>
  <AnswerText v-if="readonly" :text="answerText" />
  <div v-else class="survey-location">
    <div class="survey-location__actions">
      <button
        type="button"
        class="survey-location__button"
        :disabled="disabled || locating"
        :aria-invalid="invalid || undefined"
        @click="handleLocate"
      >
        <Icon icon="ep:location" />
        {{ locating ? t('locating') : hasPoint ? t('relocate') : t('locate') }}
      </button>
      <button
        type="button"
        class="survey-location__link"
        :disabled="disabled"
        :aria-expanded="manual"
        @click="manual = !manual"
      >
        {{ t('locateManual') }}
      </button>
      <button
        v-if="modelValue"
        type="button"
        class="survey-location__link"
        :disabled="disabled"
        @click="handleClear"
      >
        {{ t('clear') }}
      </button>
    </div>
    <div v-if="failure" class="survey-location__error" role="alert">{{ failure }}</div>
    <div v-if="pointText" class="survey-location__point">{{ pointText }}</div>
    <div v-if="manual" class="survey-location__manual">
      <NumberField
        :model-value="data.lng"
        :min="-180"
        :disabled="disabled"
        :invalid="invalid"
        :placeholder="t('longitudePlaceholder')"
        :aria-label="t('longitude')"
        @update:model-value="updateData({ lng: $event })"
      />
      <NumberField
        :model-value="data.lat"
        :min="-90"
        :disabled="disabled"
        :invalid="invalid"
        :placeholder="t('latitudePlaceholder')"
        :aria-label="t('latitude')"
        @update:model-value="updateData({ lat: $event })"
      />
    </div>
    <ElInput
      v-if="hasPoint"
      class="mt-8px"
      :model-value="toText(data.addr)"
      :disabled="disabled"
      :placeholder="t('locationAddressPlaceholder')"
      :aria-label="t('locationAddress')"
      maxlength="200"
      @update:model-value="updateData({ addr: $event })"
    />
  </div>
</template>

<style lang="scss" scoped>
.survey-location {
  max-width: 560px;

  &__actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px 16px;
  }

  &__button {
    display: inline-flex;
    height: 44px;
    padding: 0 16px;
    font-size: 14px;
    color: var(--survey-text);
    cursor: pointer;
    background: transparent;
    border: 1px solid var(--survey-border);
    border-radius: 6px;
    align-items: center;
    gap: 6px;

    &:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }
  }

  &__link {
    min-height: 44px;
    padding: 0;
    color: var(--survey-primary);
    cursor: pointer;
    background: transparent;
    border: 0;
  }

  &__point {
    margin-top: 8px;
    font-variant-numeric: tabular-nums;
  }

  &__error {
    margin-top: 8px;
    font-size: 13px;
    color: var(--el-color-danger);
  }

  &__manual {
    display: grid;
    margin-top: 8px;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }
}
</style>
