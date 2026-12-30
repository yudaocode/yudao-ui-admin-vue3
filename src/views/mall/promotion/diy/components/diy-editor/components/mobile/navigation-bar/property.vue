<!-- 导航栏属性面板 -->
<script setup lang="ts">
import type { NavigationBarProperty } from './config'
import { useVModel } from '@vueuse/core'

import NavigationBarCellProperty from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/navigation-bar/components/cell-property.vue'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'

import { isNavigationBarAlwaysShow, isNavigationBarShowType } from './config'
defineOptions({ name: 'NavigationBarProperty' })

const props = defineProps<{ modelValue: NavigationBarProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: NavigationBarProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
if (!isNavigationBarShowType(formData.value.showType)) {
  formData.value.showType = isNavigationBarAlwaysShow(formData.value) ? 'always' : 'scroll'
}
formData.value.alwaysShow = formData.value.showType === 'always'
if (!formData.value._local) {
  formData.value._local = { previewMp: true, previewOther: false }
}

watch(
  () => formData.value.showType,
  (showType) => {
    formData.value.alwaysShow = showType === 'always'
  },
  { immediate: true }
)
</script>

<template>
  <ElForm label-width="80px" :model="formData">
    <ElFormItem label="样式" prop="styleType">
      <ElRadioGroup v-model="formData!.styleType">
        <ElRadio value="normal">标准</ElRadio>
        <ElTooltip
          content="沉侵式头部仅支持微信小程序、APP，建议页面第一个组件为图片展示类组件"
          placement="top"
        >
          <ElRadio value="inner">沉浸式</ElRadio>
        </ElTooltip>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="显示方式" prop="showType" v-if="formData.styleType === 'inner'">
      <ElRadioGroup v-model="formData!.showType">
        <ElTooltip content="头部导航栏固定显示" placement="top">
          <ElRadio value="always">常驻显示</ElRadio>
        </ElTooltip>
        <ElTooltip content="头部导航栏将在页面滑动时淡入" placement="top">
          <ElRadio value="scroll">滚动显示</ElRadio>
        </ElTooltip>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="背景类型" prop="bgType">
      <ElRadioGroup v-model="formData.bgType">
        <ElRadio value="color">纯色</ElRadio>
        <ElRadio value="img">图片</ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="背景颜色" prop="bgColor" v-if="formData.bgType === 'color'">
      <ColorInput v-model="formData.bgColor" />
    </ElFormItem>
    <ElFormItem label="背景图片" prop="bgImg" v-else>
      <div class="flex items-center">
        <ImageUpload v-model="formData.bgImg" width="56px" height="56px" />
        <span class="text-xs text-gray-400 ml-2 mb-2">建议宽度：750</span>
      </div>
    </ElFormItem>
    <ElCard class="property-group" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span>内容（小程序）</span>
          <ElFormItem prop="_local.previewMp" class="m-b-0!">
            <ElCheckbox
              v-model="formData._local.previewMp"
              @change="formData._local.previewOther = !formData._local.previewMp"
            >
              预览
            </ElCheckbox>
          </ElFormItem>
        </div>
      </template>
      <NavigationBarCellProperty v-model="formData.mpCells" is-mp />
    </ElCard>
    <ElCard class="property-group" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span>内容（非小程序）</span>
          <ElFormItem prop="_local.previewOther" class="m-b-0!">
            <ElCheckbox
              v-model="formData._local.previewOther"
              @change="formData._local.previewMp = !formData._local.previewOther"
            >
              预览
            </ElCheckbox>
          </ElFormItem>
        </div>
      </template>
      <NavigationBarCellProperty v-model="formData.otherCells" :is-mp="false" />
    </ElCard>
  </ElForm>
</template>
