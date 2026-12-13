<!-- 网页 iframe 组件 (Element Plus 版本 - Vue3) -->
<script lang="ts" setup>
import { computed } from 'vue'
import { isHttpUrl } from '@/utils'

defineOptions({ name: 'IframeComponent' })

interface Props {
  modelValue?: string
  url?: string
  height?: string
  width?: string
  frameborder?: string
  allowfullscreen?: boolean
  loading?: 'eager' | 'lazy'
  sandbox?: string
  formCreateInject?: any
}

const props = withDefaults(defineProps<Props>(), {
  modelValue: '',
  url: '',
  height: '500px',
  width: '100%',
  frameborder: '0',
  allowfullscreen: true,
  loading: 'lazy',
  sandbox: ''
})

const displayUrl = computed(() => props.url || props.modelValue || '') // 显示的 URL（优先使用 url prop，其次使用 modelValue）
const showPreview = computed(() => {
  return displayUrl.value && isHttpUrl(displayUrl.value)
}) // 是否显示预览
</script>

<template>
  <div class="w-full">
    <!-- iframe 预览 -->
    <div
      v-if="showPreview"
      class="overflow-hidden border border-[#dcdfe6] rounded-4px border-solid"
    >
      <iframe
        :src="displayUrl"
        :width="width"
        :height="height"
        :frameborder="frameborder"
        :allowfullscreen="allowfullscreen"
        :loading="loading"
        :sandbox="sandbox || undefined"
        class="block border-none"
      ></iframe>
    </div>

    <!-- 无 URL 或无效 URL 提示 -->
    <div
      v-else
      class="min-h-200px flex items-center justify-center border border-[#dcdfe6] rounded-4px border-dashed bg-[#fafafa]"
    >
      <el-empty description="请在右侧属性面板配置 URL 地址" />
    </div>
  </div>
</template>
