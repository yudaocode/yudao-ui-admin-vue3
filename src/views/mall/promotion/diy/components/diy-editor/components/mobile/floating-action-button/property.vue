<script setup lang="ts">
import type { FloatingActionButtonProperty } from './config'
import { useVModel } from '@vueuse/core'

import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'
import Draggable from '@/views/mall/promotion/diy/components/draggable/index.vue'
import InputWithColor from '@/views/mall/promotion/diy/components/input-with-color/index.vue'

// 悬浮按钮属性面板
defineOptions({ name: 'FloatingActionButtonProperty' })

const props = defineProps<{ modelValue: FloatingActionButtonProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: FloatingActionButtonProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ElForm label-width="80px" :model="formData">
    <ElCard header="按钮配置" class="property-group" shadow="never">
      <ElFormItem label="展开方向" prop="direction">
        <ElRadioGroup v-model="formData.direction">
          <ElRadio value="vertical">垂直</ElRadio>
          <ElRadio value="horizontal">水平</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="显示文字" prop="showText">
        <ElSwitch v-model="formData.showText" />
      </ElFormItem>
    </ElCard>
    <ElCard header="按钮列表" class="property-group" shadow="never">
      <Draggable v-model="formData.list" :empty-item="{ textColor: '#fff' }">
        <template #default="{ element, index }">
          <ElFormItem label="图标" :prop="`list[${index}].imgUrl`">
            <ImageUpload v-model="element.imgUrl" height="56px" width="56px" />
          </ElFormItem>
          <ElFormItem label="文字" :prop="`list[${index}].text`">
            <InputWithColor v-model="element.text" v-model:color="element.textColor" />
          </ElFormItem>
          <ElFormItem label="跳转链接" :prop="`list[${index}].url`">
            <AppLinkInput v-model="element.url" />
          </ElFormItem>
        </template>
      </Draggable>
    </ElCard>
  </ElForm>
</template>
