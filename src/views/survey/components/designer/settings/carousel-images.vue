<!-- 轮播图片：上传、说明、链接、排序与增删 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyCarouselImage } from '@/views/survey/components/schema'

import { ImageUpload } from '@/components/upload'
import { trimBlank } from '@/utils'
import {
  getCarouselImages,
  isSafeSurveyUrl,
  SURVEY_MAX_CAROUSEL_CAPTION_LENGTH,
  SURVEY_MAX_CAROUSEL_IMAGES
} from '@/views/survey/components/schema'

import PlainInput from '../common/plain-input.vue'
import { patchObject } from '../utils'

defineOptions({ name: 'SurveyDesignerCarouselImages' })

const props = defineProps<{
  question: SurveyQuestion // 图片轮播
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

const images = computed(() => getCarouselImages(props.question))

/** 提交图片列表 */
function change(list: SurveyCarouselImage[], input = false) {
  const questionProps = patchObject(props.question.props ?? {}, { images: list })
  emit('change', patchObject(props.question, { props: questionProps }), input)
}

/** 修改一张图片 */
function handleUpdate(index: number, patch: Partial<SurveyCarouselImage>, input = false) {
  change(
    images.value.map((image, imageIndex) =>
      imageIndex === index ? patchObject(image, patch) : image
    ),
    input
  )
}

/** 与相邻的图片交换位置 */
function handleMove(index: number, offset: -1 | 1) {
  const next = [...images.value]
  next.splice(index + offset, 0, ...next.splice(index, 1))
  change(next)
}
</script>

<template>
  <div class="w-full">
    <div
      v-for="(image, index) in images"
      :key="index"
      class="mb-8px flex gap-8px rounded-4px bg-[var(--el-fill-color-light)] p-8px"
    >
      <ImageUpload
        :model-value="image.url"
        height="72px"
        width="96px"
        directory="survey-design"
        :show-btn-text="false"
        @update:model-value="(value) => handleUpdate(index, { url: value as string })"
      />
      <div class="min-w-0 flex-1">
        <PlainInput
          :model-value="image.caption"
          :maxlength="SURVEY_MAX_CAROUSEL_CAPTION_LENGTH"
          placeholder="图片说明，选填"
          @update:model-value="
            (value) => handleUpdate(index, { caption: value || undefined }, true)
          "
        />
        <ElInput
          :model-value="image.link ?? ''"
          maxlength="500"
          placeholder="点击后打开的链接，选填"
          aria-label="点击后打开的链接"
          class="mt-6px"
          @update:model-value="
            (value) => handleUpdate(index, { link: trimBlank(value) || undefined }, true)
          "
        />
        <div
          v-if="image.link && !isSafeSurveyUrl(image.link)"
          class="text-12px leading-20px text-[var(--el-color-danger)]"
        >
          须以 http://、https:// 开头，或为 / 开头的站内地址
        </div>
        <div class="flex items-center justify-between">
          <span class="text-12px text-[var(--el-text-color-secondary)]">第 {{ index + 1 }} 张</span>
          <div>
            <ElButton
              link
              title="上移"
              aria-label="上移"
              :disabled="index === 0"
              @click="handleMove(index, -1)"
            >
              <Icon icon="ep:top" />
            </ElButton>
            <ElButton
              link
              title="下移"
              aria-label="下移"
              :disabled="index === images.length - 1"
              @click="handleMove(index, 1)"
            >
              <Icon icon="ep:bottom" />
            </ElButton>
            <ElButton
              link
              title="删除图片"
              aria-label="删除图片"
              @click="change(images.filter((_, imageIndex) => imageIndex !== index))"
            >
              <Icon icon="ep:delete" />
            </ElButton>
          </div>
        </div>
      </div>
    </div>
    <ElButton
      link
      type="primary"
      :disabled="images.length >= SURVEY_MAX_CAROUSEL_IMAGES"
      @click="change([...images, { url: '' }])"
    >
      <Icon icon="ep:plus" class="mr-2px" />添加图片（{{ images.length }}/{{
        SURVEY_MAX_CAROUSEL_IMAGES
      }}）
    </ElButton>
  </div>
</template>
