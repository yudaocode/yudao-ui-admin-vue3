<!-- 外观表单项：主题、颜色、背景与页眉；LOGO、页脚、显示项与分页方式属于问卷自身，编辑主题皮肤时不展示 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'

import { ImageUpload } from '@/components/upload'
import {
  SurveyBackgroundModeEnum,
  SurveyLogoPositionEnum,
  SurveyPaginationModeEnum
} from '@/utils/constants'
import {
  applyTheme,
  isSameTheme,
  SURVEY_COLOR_PATTERN,
  SURVEY_HEADER_HEIGHT_MAX,
  SURVEY_HEADER_HEIGHT_MIN,
  SURVEY_THEMES
} from '@/views/survey/components/schema'

import ThemeOption from './theme-option.vue'

defineOptions({ name: 'SurveyStyleForm' })

defineProps<{
  modelValue: SurveyStyleConfig // 外观
  themeOnly?: boolean // 是否只展示随主题皮肤套用的字段
}>()

const emit = defineEmits<{
  change: [patch: Partial<SurveyStyleConfig>, input?: boolean] // input 表示连续输入，可合并为一次修改
}>()

const COLOR_FIELDS = [
  { key: 'primaryColor', label: '主色' },
  { key: 'progressColor', label: '进度条' },
  { key: 'backgroundColor', label: '背景色' }
] as const
const SWITCH_FIELDS = [
  { key: 'showNumber', label: '题号' },
  { key: 'showProgress', label: '进度条' },
  { key: 'showTypeLabel', label: '题型标签' },
  { key: 'showDescription', label: '说明' }
] as const
const LOGO_POSITIONS: { value: string; label: string }[] = [
  { value: SurveyLogoPositionEnum.HEADER_LEFT, label: '页眉左侧' },
  { value: SurveyLogoPositionEnum.HEADER_CENTER, label: '页眉居中' },
  { value: SurveyLogoPositionEnum.HEADER_RIGHT, label: '页眉右侧' },
  { value: SurveyLogoPositionEnum.TITLE_TOP, label: '标题上方' },
  { value: SurveyLogoPositionEnum.FOOTER, label: '页脚' }
]
const BACKGROUND_MODES: { value: string; label: string; tip?: string }[] = [
  { value: SurveyBackgroundModeEnum.COVER, label: '铺满' },
  { value: SurveyBackgroundModeEnum.REPEAT, label: '平铺' },
  {
    value: SurveyBackgroundModeEnum.FIXED,
    label: '固定',
    tip: '手机上按铺满显示'
  }
]
const PAGINATION_MODES: { value: string; label: string }[] = [
  { value: SurveyPaginationModeEnum.SINGLE, label: '不分页' },
  { value: SurveyPaginationModeEnum.PAGE, label: '按分页符' },
  { value: SurveyPaginationModeEnum.ONE_BY_ONE, label: '一题一页' }
]

/** 修改颜色，只接受 6 位十六进制 */
function handleColor(key: (typeof COLOR_FIELDS)[number]['key'], value: string | null) {
  if (value && SURVEY_COLOR_PATTERN.test(value)) {
    emit('change', { [key]: value })
  }
}

/** 修改图片，删除后一并移除相关设置 */
function handleImage(
  key: 'backgroundImage' | 'headerImage' | 'logoUrl',
  relatedKey: 'backgroundMode' | 'headerHeight' | 'logoPosition',
  value: string | string[]
) {
  emit('change', value ? { [key]: value } : { [key]: undefined, [relatedKey]: undefined })
}
</script>

<template>
  <ElFormItem label="主题">
    <template #label>
      <span class="flex items-center justify-between">
        主题
        <slot name="theme-action"></slot>
      </span>
    </template>
    <div class="grid grid-cols-4 w-full gap-8px">
      <ThemeOption
        v-for="theme in SURVEY_THEMES"
        :key="theme.key"
        :name="theme.name"
        :theme="theme"
        :active="isSameTheme(modelValue, theme)"
        @click="emit('change', applyTheme(modelValue, theme.key))"
      />
      <slot name="themes"></slot>
    </div>
  </ElFormItem>
  <ElFormItem label="颜色">
    <div class="flex flex-wrap gap-16px">
      <span v-for="item in COLOR_FIELDS" :key="item.key" class="flex items-center gap-6px">
        <ElColorPicker
          :model-value="modelValue[item.key]"
          color-format="hex"
          @change="(value) => handleColor(item.key, value)"
        />
        {{ item.label }}
      </span>
    </div>
  </ElFormItem>
  <ElFormItem label="背景图片">
    <ImageUpload
      :model-value="modelValue.backgroundImage"
      height="80px"
      width="140px"
      directory="survey-design"
      :max-number="1"
      @update:model-value="(value) => handleImage('backgroundImage', 'backgroundMode', value)"
    />
    <ElRadioGroup
      v-if="modelValue.backgroundImage"
      :model-value="modelValue.backgroundMode ?? SurveyBackgroundModeEnum.COVER"
      class="mt-6px w-full"
      @change="(value) => emit('change', { backgroundMode: value as string })"
    >
      <ElRadio
        v-for="item in BACKGROUND_MODES"
        :key="item.value"
        :value="item.value"
        :title="item.tip"
      >
        {{ item.label }}
      </ElRadio>
    </ElRadioGroup>
  </ElFormItem>
  <ElFormItem label="页眉图片">
    <template #label>
      <Tooltip title="页眉图片" message="建议尺寸 1500 × 400" />
    </template>
    <ImageUpload
      :model-value="modelValue.headerImage"
      height="80px"
      width="280px"
      directory="survey-design"
      :max-number="1"
      @update:model-value="(value) => handleImage('headerImage', 'headerHeight', value)"
    />
    <div v-if="modelValue.headerImage" class="mt-6px w-full flex items-center gap-8px">
      高度
      <ElSlider
        :model-value="modelValue.headerHeight ?? 160"
        :min="SURVEY_HEADER_HEIGHT_MIN"
        :max="SURVEY_HEADER_HEIGHT_MAX"
        class="ml-8px flex-1"
        @update:model-value="(value) => emit('change', { headerHeight: value as number }, true)"
      />
      <span class="w-48px tabular-nums">{{ modelValue.headerHeight ?? 160 }}px</span>
    </div>
  </ElFormItem>
  <template v-if="!themeOnly">
    <ElFormItem label="LOGO">
      <ImageUpload
        :model-value="modelValue.logoUrl"
        height="60px"
        width="140px"
        directory="survey-design"
        :max-number="1"
        @update:model-value="(value) => handleImage('logoUrl', 'logoPosition', value)"
      />
      <ElSelect
        v-if="modelValue.logoUrl"
        :model-value="modelValue.logoPosition ?? SurveyLogoPositionEnum.HEADER_LEFT"
        aria-label="LOGO 位置"
        class="mt-6px !w-140px"
        @change="(value) => emit('change', { logoPosition: value })"
      >
        <ElOption
          v-for="item in LOGO_POSITIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="页脚文字">
      <ElInput
        :model-value="modelValue.footerText"
        maxlength="100"
        show-word-limit
        placeholder="选填"
        @update:model-value="(value) => emit('change', { footerText: value || undefined }, true)"
      />
    </ElFormItem>
    <ElFormItem label="显示">
      <ElCheckbox
        v-for="item in SWITCH_FIELDS"
        :key="item.key"
        :model-value="modelValue[item.key]"
        @change="(value) => emit('change', { [item.key]: !!value })"
      >
        {{ item.label }}
      </ElCheckbox>
    </ElFormItem>
    <ElFormItem label="分页方式">
      <ElRadioGroup
        :model-value="modelValue.paginationMode"
        @change="(value) => emit('change', { paginationMode: value as string })"
      >
        <ElRadio v-for="item in PAGINATION_MODES" :key="item.value" :value="item.value">
          {{ item.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
  </template>
</template>
