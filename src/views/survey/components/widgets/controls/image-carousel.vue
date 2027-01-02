<!-- 图片轮播：说明叠加在图片底部，设置了链接的图片可以点击打开 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { toPlainText } from '@/utils'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import {
  getCarouselImages,
  getIntProp,
  getProp,
  isSafeSurveyUrl,
  SURVEY_CAROUSEL_HEIGHT,
  SURVEY_CAROUSEL_INTERVAL
} from '../../schema'
import { useRenderContext } from '../context'

defineOptions({ name: 'SurveyImageCarousel' })

const props = defineProps<{
  question: SurveyQuestion // 图片轮播
  readonly?: boolean // 是否只读回看，此时不自动切换
}>()

const t = useSurveyText()
const { mode } = useRenderContext()

const images = computed(() =>
  getCarouselImages(props.question)
    .filter((image) => isSafeSurveyUrl(image.url))
    .map((image) => ({
      url: image.url,
      caption: toPlainText(image.caption),
      link: isSafeSurveyUrl(image.link) ? image.link : undefined
    }))
)
const multiple = computed(() => images.value.length > 1)
const autoplay = computed(
  () => multiple.value && !props.readonly && getProp(props.question, 'autoplay') !== false
)
const interval = computed(() => {
  const { default: defaultValue, max, min } = SURVEY_CAROUSEL_INTERVAL
  const seconds = getIntProp(props.question, 'interval', defaultValue)
  return Math.max(min, Math.min(max, seconds)) * 1000
})
const height = computed(() => {
  const { default: defaultValue, max, min } = SURVEY_CAROUSEL_HEIGHT
  const pixels = getIntProp(props.question, 'height', defaultValue)
  return `${Math.max(min, Math.min(max, pixels))}px`
})
</script>

<template>
  <ElCarousel
    v-if="images.length > 0"
    class="survey-carousel"
    :autoplay="autoplay"
    :interval="interval"
    :height="height"
    :arrow="multiple ? 'hover' : 'never'"
    :indicator-position="multiple ? undefined : 'none'"
  >
    <ElCarouselItem v-for="(image, index) in images" :key="`${index}-${image.url}`">
      <component
        :is="image.link ? 'a' : 'div'"
        class="survey-carousel__item"
        :href="image.link"
        :target="image.link ? '_blank' : undefined"
        :rel="image.link ? 'noopener noreferrer' : undefined"
      >
        <img
          class="survey-carousel__image"
          :src="image.url"
          :alt="image.caption || t('imageNumber', { index: index + 1 })"
          draggable="false"
        />
        <span v-if="image.caption" class="survey-carousel__caption">{{ image.caption }}</span>
      </component>
    </ElCarouselItem>
  </ElCarousel>
  <div
    v-else-if="mode === 'preview' || mode === 'structure'"
    class="survey-carousel__empty"
    :style="{ height }"
  >
    <Icon icon="ep:picture" :size="28" />
    暂无轮播图片
  </div>
</template>

<style lang="scss" scoped>
.survey-carousel {
  overflow: hidden;
  background: var(--survey-bg);
  border-radius: 6px;

  &__item {
    position: relative;
    display: block;
    height: 100%;
  }

  &__image {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: contain;
  }

  // 底部留出指示器的位置
  &__caption {
    position: absolute;
    right: 0;
    bottom: 0;
    left: 0;
    padding: 8px 16px 24px;
    font-size: 14px;
    line-height: 1.5;
    color: #fff;
    background: rgb(0 0 0 / 50%);
    overflow-wrap: anywhere;
  }

  &__empty {
    display: flex;
    flex-direction: column;
    font-size: 13px;
    color: var(--survey-text-secondary);
    background: var(--survey-bg);
    border: 1px dashed var(--survey-border);
    border-radius: 6px;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }
}
</style>
