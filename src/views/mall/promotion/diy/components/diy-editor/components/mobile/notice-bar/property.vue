<!-- 通知栏属性面板 -->
<script setup lang="ts">
import type { NoticeBarProperty } from './config'
import { useVModel } from '@vueuse/core'

import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'
import Draggable from '@/views/mall/promotion/diy/components/draggable/index.vue'

import ComponentContainerProperty from '../../component-container-property.vue'
defineOptions({ name: 'NoticeBarProperty' })

const props = defineProps<{ modelValue: NoticeBarProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: NoticeBarProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <ElForm label-width="80px" :model="formData">
      <ElFormItem label="公告图标" prop="iconUrl">
        <ImageUpload v-model="formData.iconUrl" height="48px">
          <template #tip>建议尺寸：24 * 24</template>
        </ImageUpload>
      </ElFormItem>
      <ElFormItem label="背景颜色" prop="backgroundColor">
        <ColorInput v-model="formData.backgroundColor" />
      </ElFormItem>
      <ElFormItem label="文字颜色" prop="textColor">
        <ColorInput v-model="formData.textColor" />
      </ElFormItem>
      <ElCard header="公告内容" class="property-group" shadow="never">
        <Draggable v-model="formData.contents">
          <template #default="{ element }">
            <ElFormItem label="公告" prop="text" label-width="40px">
              <ElInput v-model="element.text" placeholder="请输入公告" />
            </ElFormItem>
            <ElFormItem label="链接" prop="url" label-width="40px">
              <AppLinkInput v-model="element.url" />
            </ElFormItem>
          </template>
        </Draggable>
      </ElCard>
    </ElForm>
  </ComponentContainerProperty>
</template>
