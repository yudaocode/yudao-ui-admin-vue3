<!-- 主题表单项：主题、颜色、背景、页眉图片与视频 -->
<script lang="ts" setup>
import type { UploadProps } from 'element-plus'

import type { SurveyStyleConfig } from '@/api/survey/types'
import type { SurveyThemeStyle } from '@/views/survey/components/schema'

import { ImageUpload } from '@/components/upload'
import { useUpload } from '@/components/upload/use-upload'
import { SurveyBackgroundModeEnum } from '@/utils/constants'
import { checkFileSize, checkFileType, getAcceptString } from '@/utils/file'
import {
  isSafeSurveyUrl,
  isSameTheme,
  pickThemeFields,
  SURVEY_COLOR_PATTERN,
  SURVEY_HEADER_HEIGHT_DEFAULT,
  SURVEY_HEADER_HEIGHT_MAX,
  SURVEY_HEADER_HEIGHT_MIN,
  SURVEY_THEMES
} from '@/views/survey/components/schema'

/** 自定义主题 */
interface CustomTheme {
  id: number // 主题编号
  name: string // 名称
  style: SurveyStyleConfig // 主题样式
}

/** 主题选项 */
interface ThemeOption {
  key: string // 选项标识，区分内置与自定义主题
  name: string // 名称
  theme?: string // 套用后的主题标识，为空时沿用当前值
  style: SurveyThemeStyle // 配色与图片
  custom?: CustomTheme // 自定义主题，内置主题为空
}

defineOptions({ name: 'SurveyThemeFields' })

const props = defineProps<{
  modelValue: SurveyStyleConfig // 外观
  themes?: CustomTheme[] // 自定义主题，排在内置主题之后
}>()

const emit = defineEmits<{
  change: [patch: Partial<SurveyStyleConfig>, input?: boolean] // input 表示连续输入，可合并为一次修改
}>()

const message = useMessage()
const { uploadUrl, customRequest } = useUpload('survey-design')

const VIDEO_ACCEPT = ['mp4', 'webm']
const VIDEO_MAX_SIZE = 16 // 上传大小上限（MB），与服务端一致；更大的视频可以填写地址
const COLOR_FIELDS = [
  { key: 'primaryColor', label: '主色' },
  { key: 'progressColor', label: '进度条' },
  { key: 'backgroundColor', label: '背景色' }
] as const
const BACKGROUND_MODES: { value: string; label: string; tip?: string }[] = [
  { value: SurveyBackgroundModeEnum.COVER, label: '铺满' },
  { value: SurveyBackgroundModeEnum.REPEAT, label: '平铺' },
  {
    value: SurveyBackgroundModeEnum.FIXED,
    label: '固定',
    tip: '手机上按铺满显示'
  }
]

const themeOptions = computed<ThemeOption[]>(() => [
  ...SURVEY_THEMES.map((item) => ({
    key: `preset:${item.key}`,
    name: item.name,
    theme: item.key,
    style: item
  })),
  ...(props.themes ?? []).map((item) => ({
    key: `custom:${item.id}`,
    name: item.name,
    theme: item.style.theme,
    style: item.style,
    custom: item
  }))
])
const videoUrl = ref('') // 输入中的页眉视频地址，确认有效后才修改外观
const videoUploading = ref(false)
const keyword = ref('') // 主题搜索关键词
const filteredThemeOptions = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  return themeOptions.value.filter((item) => item.name.toLowerCase().includes(text))
})

/** 套用主题，只替换随主题变化的字段 */
function handleTheme(option: ThemeOption) {
  emit('change', {
    theme: option.theme || props.modelValue.theme,
    ...pickThemeFields(option.style)
  })
}

/** 修改颜色，只接受 6 位十六进制 */
function handleColor(key: (typeof COLOR_FIELDS)[number]['key'], value: string | null) {
  if (value && SURVEY_COLOR_PATTERN.test(value)) {
    emit('change', { [key]: value })
  }
}

/** 修改图片，删除后一并移除相关设置；页眉高度与视频共用，仍有视频时保留 */
function handleImage(
  key: 'backgroundImage' | 'headerImage',
  relatedKey: 'backgroundMode' | 'headerHeight',
  value: string | string[]
) {
  const url = typeof value === 'string' ? value : ''
  if (url || (key === 'headerImage' && props.modelValue.headerVideo)) {
    emit('change', { [key]: url || undefined })
    return
  }
  emit('change', { [key]: undefined, [relatedKey]: undefined })
}

/** 修改页眉视频；清除后没有页眉图片时，一并移除页眉高度 */
function handleVideo(value: string) {
  const url = value.trim()
  if (url && !isSafeSurveyUrl(url)) {
    message.warning('视频地址不正确，请输入 http(s) 地址')
    videoUrl.value = props.modelValue.headerVideo ?? ''
    return
  }
  videoUrl.value = url
  emit(
    'change',
    url || props.modelValue.headerImage
      ? { headerVideo: url || undefined }
      : { headerVideo: undefined, headerHeight: undefined }
  )
}

/** 上传视频前校验格式与大小 */
const beforeVideoUpload: UploadProps['beforeUpload'] = (file) => {
  if (!checkFileType(file, VIDEO_ACCEPT)) {
    message.error(`请上传 ${VIDEO_ACCEPT.join('、')} 格式的视频`)
    return false
  }
  if (!checkFileSize(file, VIDEO_MAX_SIZE)) {
    message.error(`上传的视频不能超过 ${VIDEO_MAX_SIZE} MB，更大的视频请填写地址`)
    return false
  }
  videoUploading.value = true
  return true
}

/** 视频上传成功 */
function handleVideoSuccess(url: string) {
  videoUploading.value = false
  handleVideo(url)
}

/** 套用主题、撤销等外部修改后，同步输入框 */
watch(
  () => props.modelValue.headerVideo,
  (value) => {
    videoUrl.value = value ?? ''
  },
  { immediate: true }
)
</script>

<template>
  <ElFormItem label="主题">
    <template #label>
      <span class="flex items-center justify-between">
        主题
        <slot name="theme-action"></slot>
      </span>
    </template>
    <ElInput
      v-model="keyword"
      size="small"
      clearable
      placeholder="搜索主题名称"
      aria-label="搜索主题名称"
      class="mb-8px"
      @keydown.enter.prevent
    >
      <template #prefix>
        <Icon icon="ep:search" />
      </template>
    </ElInput>
    <div
      v-if="filteredThemeOptions.length === 0"
      class="w-full py-8px text-center text-12px text-[var(--el-text-color-secondary)] leading-20px"
    >
      没有匹配的主题
    </div>
    <div v-else class="grid grid-cols-4 w-full gap-8px">
      <div v-for="option in filteredThemeOptions" :key="option.key" class="group relative">
        <button
          type="button"
          class="w-full flex flex-col cursor-pointer items-center gap-4px border rounded-4px border-solid bg-transparent p-4px text-12px text-[var(--el-text-color-regular)] leading-18px hover:border-[var(--el-color-primary)]"
          :class="
            isSameTheme(modelValue, option.style)
              ? 'border-[var(--el-color-primary)]'
              : 'border-[var(--el-border-color-lighter)]'
          "
          :aria-pressed="isSameTheme(modelValue, option.style)"
          :title="option.name"
          @click="handleTheme(option)"
        >
          <span
            class="h-32px w-full flex items-center justify-center rounded-2px"
            :style="{ background: option.style.backgroundColor }"
          >
            <span
              class="h-8px w-1/2 rounded-4px"
              :style="{ background: option.style.primaryColor }"
            ></span>
          </span>
          <span class="w-full truncate text-center">{{ option.name }}</span>
        </button>
        <slot v-if="option.custom" name="theme-extra" :theme="option.custom"></slot>
      </div>
    </div>
  </ElFormItem>
  <ElFormItem label="颜色">
    <div class="flex flex-wrap gap-16px">
      <span v-for="item in COLOR_FIELDS" :key="item.key" class="flex items-center gap-6px">
        <ElColorPicker
          :model-value="modelValue[item.key]"
          color-format="hex"
          :clearable="false"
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
      @update:model-value="(value) => handleImage('headerImage', 'headerHeight', value)"
    />
  </ElFormItem>
  <ElFormItem label="页眉视频">
    <template #label>
      <Tooltip
        title="页眉视频"
        message="设置后优先展示视频，页眉图片作为视频封面；支持 mp4、webm，建议使用 H.264 编码的 mp4"
      />
    </template>
    <ElInput
      v-model="videoUrl"
      placeholder="输入视频地址，或上传视频"
      aria-label="页眉视频地址"
      @change="handleVideo"
    />
    <div class="mt-6px flex items-center gap-12px">
      <ElUpload
        :accept="getAcceptString(VIDEO_ACCEPT)"
        :action="uploadUrl"
        :before-upload="beforeVideoUpload"
        :http-request="customRequest"
        :on-error="() => (videoUploading = false)"
        :on-success="handleVideoSuccess"
        :show-file-list="false"
      >
        <ElButton :loading="videoUploading">上传视频</ElButton>
      </ElUpload>
      <ElButton v-if="modelValue.headerVideo" link type="danger" @click="handleVideo('')">
        清除
      </ElButton>
    </div>
  </ElFormItem>
  <ElFormItem v-if="modelValue.headerImage || modelValue.headerVideo" label="页眉高度">
    <div class="w-full flex items-center gap-8px">
      <ElSlider
        :model-value="modelValue.headerHeight ?? SURVEY_HEADER_HEIGHT_DEFAULT"
        :min="SURVEY_HEADER_HEIGHT_MIN"
        :max="SURVEY_HEADER_HEIGHT_MAX"
        class="flex-1"
        @update:model-value="(value) => emit('change', { headerHeight: value as number }, true)"
      />
      <span class="w-48px tabular-nums"
        >{{ modelValue.headerHeight ?? SURVEY_HEADER_HEIGHT_DEFAULT }}px</span
      >
    </div>
  </ElFormItem>
</template>
