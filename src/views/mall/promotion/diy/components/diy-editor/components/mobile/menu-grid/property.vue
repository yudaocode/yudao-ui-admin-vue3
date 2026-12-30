<!-- 宫格导航属性面板 -->
<script setup lang="ts">
import type { MenuGridProperty } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/menu-grid/config'
import { useVModel } from '@vueuse/core'

import { EMPTY_MENU_GRID_ITEM_PROPERTY } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/menu-grid/config'
import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'
import Draggable from '@/views/mall/promotion/diy/components/draggable/index.vue'
import InputWithColor from '@/views/mall/promotion/diy/components/input-with-color/index.vue'

import ComponentContainerProperty from '../../component-container-property.vue'

defineOptions({ name: 'MenuGridProperty' })

const props = defineProps<{ modelValue: MenuGridProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: MenuGridProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <!-- 表单 -->
    <ElForm label-width="80px" :model="formData" class="m-t-8px">
      <ElFormItem label="每行数量" prop="column">
        <ElRadioGroup v-model="formData.column">
          <ElRadio :value="3">3个</ElRadio>
          <ElRadio :value="4">4个</ElRadio>
        </ElRadioGroup>
      </ElFormItem>

      <ElCard header="菜单设置" class="property-group" shadow="never">
        <Draggable v-model="formData.list" :empty-item="EMPTY_MENU_GRID_ITEM_PROPERTY">
          <template #default="{ element }">
            <ElFormItem label="图标" prop="iconUrl">
              <ImageUpload v-model="element.iconUrl" height="80px" width="80px">
                <template #tip> 建议尺寸：44 * 44 </template>
              </ImageUpload>
            </ElFormItem>
            <ElFormItem label="标题" prop="title">
              <InputWithColor v-model="element.title" v-model:color="element.titleColor" />
            </ElFormItem>
            <ElFormItem label="副标题" prop="subtitle">
              <InputWithColor v-model="element.subtitle" v-model:color="element.subtitleColor" />
            </ElFormItem>
            <ElFormItem label="链接" prop="url">
              <AppLinkInput v-model="element.url" />
            </ElFormItem>
            <ElFormItem label="显示角标" prop="badge.show">
              <ElSwitch v-model="element.badge.show" />
            </ElFormItem>
            <template v-if="element.badge.show">
              <ElFormItem label="角标内容" prop="badge.text">
                <InputWithColor
                  v-model="element.badge.text"
                  v-model:color="element.badge.textColor"
                />
              </ElFormItem>
              <ElFormItem label="背景颜色" prop="badge.bgColor">
                <ColorInput v-model="element.badge.bgColor" />
              </ElFormItem>
            </template>
          </template>
        </Draggable>
      </ElCard>
    </ElForm>
  </ComponentContainerProperty>
</template>
