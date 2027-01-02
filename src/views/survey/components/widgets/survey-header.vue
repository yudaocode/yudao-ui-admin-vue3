<!-- 问卷页眉：页眉视频或图片、LOGO、标题与说明 -->
<script lang="ts" setup>
import type { SurveySchema } from '@/api/survey/types'

import { SurveyLogoPositionEnum } from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { isSafeSurveyUrl } from '../schema'
import { vSurveyHtml } from './survey-html'

defineOptions({ name: 'SurveyHeader' })

const props = defineProps<{
  schema: SurveySchema // 问卷内容
  title?: string // 问卷标题
  description?: string // 问卷说明
  showIntro?: boolean // 是否展示说明，翻页后只保留标题
}>()

const t = useSurveyText()

const style = computed(() => props.schema.style)
const position = computed(() => style.value.logoPosition ?? SurveyLogoPositionEnum.HEADER_LEFT)
const inHeader = computed(() => !!style.value.logoUrl && position.value.startsWith('header-'))
const videoUrl = computed(() => getSafeUrl(style.value.headerVideo)) // 页眉视频，优先于页眉图展示
const posterUrl = computed(() => getSafeUrl(style.value.headerImage)) // 视频封面

/** 取安全的地址，其它协议返回 undefined */
function getSafeUrl(url?: string): string | undefined {
  return isSafeSurveyUrl(url) ? url : undefined
}
</script>

<template>
  <div>
    <div
      v-if="videoUrl || style.headerImage || inHeader"
      class="survey-header"
      :class="`is-${position}`"
    >
      <video
        v-if="videoUrl"
        class="survey-header__video"
        :src="videoUrl"
        :poster="posterUrl"
        controls
        playsinline
        preload="metadata"
        :aria-label="t('headerVideo')"
      ></video>
      <div v-else-if="style.headerImage" class="survey-header__image"></div>
      <img v-if="inHeader" class="survey-header__logo" :src="style.logoUrl" alt="LOGO" />
    </div>
    <div v-if="title || (showIntro && description)" class="survey-intro">
      <img
        v-if="style.logoUrl && position === SurveyLogoPositionEnum.TITLE_TOP"
        class="survey-intro__logo"
        :src="style.logoUrl"
        alt="LOGO"
      />
      <h1 v-if="title" class="survey-intro__title">{{ title }}</h1>
      <div
        v-if="showIntro && description && style.showDescription"
        v-survey-html="description"
        class="survey-intro__description"
      ></div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.survey-header {
  position: relative;
  min-height: 72px;
  overflow: hidden;
  border-radius: 8px 8px 0 0;

  &__image {
    height: var(--survey-header-height);
    background-image: var(--survey-header-image);
    background-position: center;
    background-size: cover;
  }

  &__video {
    display: block;
    width: 100%;
    height: var(--survey-header-height);
    background: #000;
    object-fit: cover;

    &:fullscreen {
      object-fit: contain;
    }
  }

  &__logo {
    position: absolute;
    top: 16px;
    left: 24px;
    max-width: 200px;
    max-height: 48px;
    pointer-events: none; // 不遮挡视频的播放控件
  }

  &.is-header-center &__logo {
    left: 50%;
    transform: translateX(-50%);
  }

  &.is-header-right &__logo {
    right: 24px;
    left: auto;
  }
}

.survey-intro {
  padding: 28px 40px 0;

  &__logo {
    display: block;
    max-width: 200px;
    max-height: 56px;
    margin: 0 auto 16px;
  }

  &__title {
    margin: 0;
    font-size: 24px;
    font-weight: 600;
    line-height: 1.4;
    text-align: center;
    overflow-wrap: anywhere;
  }

  &__description {
    margin-top: 12px;
    color: var(--survey-text-secondary);
    overflow-wrap: anywhere;

    :deep(p) {
      margin: 0 0 4px;
    }

    :deep(img) {
      height: auto;
      max-width: 100%;
    }
  }
}

:global(.survey-root.is-compact .survey-intro) {
  padding: 20px 16px 0;
}

:global(.survey-root.is-compact .survey-intro h1) {
  font-size: 20px;
}
</style>
