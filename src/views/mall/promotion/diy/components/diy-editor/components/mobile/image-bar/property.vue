<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'

import { ImageBarProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 图片展示属性面板
defineOptions({ name: 'ImageBarProperty' })

const props = defineProps<{ modelValue: ImageBarProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: ImageBarProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <el-form label-width="80px" :model="formData">
      <el-form-item label="上传图片" prop="imgUrl">
        <ImageUpload
          v-model="formData.imgUrl"
          draggable="false"
          height="80px"
          width="100%"
          class="min-w-80px"
        >
          <template #tip> 建议宽度750 </template>
        </ImageUpload>
      </el-form-item>
      <el-form-item label="链接" prop="url">
        <AppLinkInput v-model="formData.url" />
      </el-form-item>
    </el-form>
  </ComponentContainerProperty>
</template>
