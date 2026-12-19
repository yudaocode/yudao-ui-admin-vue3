<!-- 页面设置属性面板 -->
<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'

import { PageConfigProperty } from './config'
defineOptions({ name: 'PageConfigProperty' })

const props = defineProps<{ modelValue: PageConfigProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: PageConfigProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <el-form label-width="80px" :model="formData">
    <el-form-item label="页面描述" prop="description">
      <el-input
        type="textarea"
        v-model="formData!.description"
        placeholder="用户通过微信分享给朋友时，会自动显示页面描述"
      />
    </el-form-item>
    <el-form-item label="背景颜色" prop="backgroundColor">
      <ColorInput v-model="formData!.backgroundColor" />
    </el-form-item>
    <el-form-item label="背景图片" prop="backgroundImage">
      <ImageUpload v-model="formData!.backgroundImage">
        <template #tip>建议宽度 750px</template>
      </ImageUpload>
    </el-form-item>
  </el-form>
</template>
