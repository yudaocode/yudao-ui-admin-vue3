<script setup lang="ts">
import type { VideoPlayerProperty } from './config'
import { useVModel } from '@vueuse/core'

import ComponentContainerProperty from '../../component-container-property.vue'

// 视频播放属性面板
defineOptions({ name: 'VideoPlayerProperty' })

const props = defineProps<{ modelValue: VideoPlayerProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: VideoPlayerProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <template #style>
      <ElFormItem label="高度" prop="height">
        <ElSlider
          v-model="formData.style.height"
          :max="500"
          :min="100"
          show-input
          input-size="small"
          :show-input-controls="false"
        />
      </ElFormItem>
    </template>
    <ElForm label-width="80px" :model="formData">
      <ElFormItem label="上传视频" prop="videoUrl">
        <FileUpload
          v-model="formData.videoUrl"
          :accept="['mp4']"
          :max-size="100"
          class="min-w-80px"
        />
      </ElFormItem>
      <ElFormItem label="上传封面" prop="posterUrl">
        <ImageUpload
          v-model="formData.posterUrl"
          draggable="false"
          height="80px"
          width="100%"
          class="min-w-80px"
        >
          <template #tip> 建议宽度750 </template>
        </ImageUpload>
      </ElFormItem>
      <ElFormItem label="自动播放" prop="autoplay">
        <ElSwitch v-model="formData.autoplay" />
      </ElFormItem>
    </ElForm>
  </ComponentContainerProperty>
</template>
