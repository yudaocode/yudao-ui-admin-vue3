<!-- 搜索框属性面板 -->
<script setup lang="ts">
import type { SearchProperty } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/search-bar/config'
import { useVModel } from '@vueuse/core'

import { isString } from '@/utils'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'
import Draggable from '@/views/mall/promotion/diy/components/draggable/index.vue'

import ComponentContainerProperty from '../../component-container-property.vue'

defineOptions({ name: 'SearchProperty' })

const props = defineProps<{ modelValue: SearchProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: SearchProperty] }>()
const formData = useVModel(props, 'modelValue', emit)

watch(
  () => formData.value.hotKeywords,
  (newVal) => {
    // 找到非字符串项的索引
    const nonStringIndex = newVal.findIndex((item) => !isString(item))
    if (nonStringIndex !== -1) {
      formData.value.hotKeywords[nonStringIndex] = ''
    }
  },
  { deep: true, flush: 'post' }
)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <!-- 表单 -->
    <ElForm label-width="80px" :model="formData" class="m-t-8px">
      <ElCard header="搜索热词" class="property-group" shadow="never">
        <Draggable v-model="formData.hotKeywords" :empty-item="''" :min="0">
          <template #default="{ index }">
            <ElInput v-model="formData.hotKeywords[index]" placeholder="请输入热词" />
          </template>
        </Draggable>
      </ElCard>
      <ElCard header="搜索样式" class="property-group" shadow="never">
        <ElFormItem label="框体样式">
          <ElRadioGroup v-model="formData!.borderRadius">
            <ElTooltip content="方形" placement="top">
              <ElRadioButton :value="0">
                <Icon icon="tabler:input-search" />
              </ElRadioButton>
            </ElTooltip>
            <ElTooltip content="圆形" placement="top">
              <ElRadioButton :value="10">
                <Icon icon="iconoir:input-search" />
              </ElRadioButton>
            </ElTooltip>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="提示文字" prop="placeholder">
          <ElInput v-model="formData.placeholder" />
        </ElFormItem>
        <ElFormItem label="文本位置" prop="placeholderPosition">
          <ElRadioGroup v-model="formData!.placeholderPosition">
            <ElTooltip content="居左" placement="top">
              <ElRadioButton value="left">
                <Icon icon="ant-design:align-left-outlined" />
              </ElRadioButton>
            </ElTooltip>
            <ElTooltip content="居中" placement="top">
              <ElRadioButton value="center">
                <Icon icon="ant-design:align-center-outlined" />
              </ElRadioButton>
            </ElTooltip>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="扫一扫" prop="showScan">
          <ElSwitch v-model="formData!.showScan" />
        </ElFormItem>
        <ElFormItem label="框体高度" prop="height">
          <ElSlider v-model="formData!.height" :max="50" :min="28" show-input input-size="small" />
        </ElFormItem>
        <ElFormItem label="框体颜色" prop="backgroundColor">
          <ColorInput v-model="formData.backgroundColor" />
        </ElFormItem>
        <ElFormItem class="lef" label="文本颜色" prop="textColor">
          <ColorInput v-model="formData.textColor" />
        </ElFormItem>
      </ElCard>
    </ElForm>
  </ComponentContainerProperty>
</template>
