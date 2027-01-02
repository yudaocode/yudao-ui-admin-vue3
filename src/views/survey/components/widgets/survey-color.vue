<!-- 颜色选择：取色器、色值输入框与预设色板，答案为 #RRGGBB -->
<script lang="ts" setup>
import type { SurveyWidgetProps } from './types'

import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { asKeys, getProp, isSurveyColor, normalizeSurveyColor, toText } from '../schema'
import { useRenderContext } from './context'
import AnswerText from './controls/answer-text.vue'
import ColorSwatch from './controls/color-swatch.vue'

defineOptions({ name: 'SurveyColor' })

const props = defineProps<SurveyWidgetProps>()
const modelValue = defineModel<any>()

const POPPER_OPTIONS = { strategy: 'fixed' as const } // 避免被外层容器裁切

const t = useSurveyText()
const { popupContainer } = useRenderContext()

const text = computed(() => toText(modelValue.value))
const color = computed(() => {
  const value = normalizeSurveyColor(text.value)
  return isSurveyColor(value) ? value : ''
}) // 当前有效的颜色，输入过程中格式不正确时为空
const presets = computed(() => asKeys(getProp(props.question, 'presets')).filter(isSurveyColor))
const invalid = computed(() => (props.errors?.length ?? 0) > 0)

/** 更新颜色，清空时为 undefined */
function handleChange(value: string | null) {
  modelValue.value = value ? normalizeSurveyColor(value) : undefined
}
</script>

<template>
  <div v-if="readonly" class="flex items-center gap-6px">
    <ColorSwatch :color="text" />
    <AnswerText :text="text" />
  </div>
  <div v-else>
    <div class="flex items-center gap-8px">
      <ElColorPicker
        :model-value="color"
        :predefine="presets"
        :disabled="disabled"
        :append-to="popupContainer"
        :popper-options="POPPER_OPTIONS"
        color-format="hex"
        :aria-label="t('colorSelect')"
        @change="handleChange"
      />
      <!-- 输入过程中保留原文，离开输入框后统一写法 -->
      <ElInput
        class="!w-160px"
        :model-value="text"
        :disabled="disabled"
        :placeholder="t('colorPlaceholder')"
        autocomplete="off"
        :aria-labelledby="labelId"
        :aria-invalid="invalid || undefined"
        @update:model-value="modelValue = $event === '' ? undefined : $event"
        @change="handleChange"
      />
    </div>
    <div v-if="presets.length > 0" class="mt-10px flex flex-wrap gap-8px">
      <button
        v-for="item in presets"
        :key="item"
        type="button"
        class="h-28px w-28px cursor-pointer border border-[var(--survey-border)] rounded-4px border-solid p-0 outline-offset-2 disabled:cursor-not-allowed"
        :class="{ 'outline outline-2 outline-[var(--survey-primary)]': item === color }"
        :style="{ backgroundColor: item }"
        :disabled="disabled"
        :title="item"
        :aria-label="t('colorItem', { color: item })"
        :aria-pressed="item === color"
        @click="handleChange(item)"
      ></button>
    </div>
  </div>
</template>
