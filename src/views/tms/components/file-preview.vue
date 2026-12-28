<!-- TMS 业务凭证，图片可轮播，PDF 单独打开 -->
<script lang="ts" setup>
import { createImageViewer } from '@/components/image-viewer'
import { isPdf } from '@/views/tms/utils'

defineOptions({ name: 'TmsFilePreview' })
const props = defineProps<{ urls: string[]; label?: string }>()
const files = computed(() => props.urls.filter((url) => /^(https?:\/\/|\/(?![\/\\]))/i.test(url)))
const images = computed(() => files.value.filter((url) => !isPdf(url)))
const documents = computed(() => files.value.filter(isPdf))
</script>

<template>
  <div class="inline-flex flex-wrap items-center gap-8px">
    <ElButton
      v-if="label && images.length"
      link
      type="primary"
      @click="createImageViewer({ urlList: images })"
    >
      {{ label }}（{{ images.length }}）
    </ElButton>
    <template v-if="!label">
      <ElImage
        v-for="(url, index) in images"
        :key="url"
        :src="url"
        :initial-index="index"
        :preview-src-list="images"
        class="h-120px w-120px"
        fit="cover"
        preview-teleported
      />
    </template>
    <ElLink
      v-for="(url, index) in documents"
      :key="url"
      :href="url"
      target="_blank"
      rel="noopener noreferrer"
      type="primary"
    >
      {{ label || '查看凭证' }} PDF {{ index + 1 }}
    </ElLink>
  </div>
</template>
