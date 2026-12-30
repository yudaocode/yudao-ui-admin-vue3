<!-- 列表导航属性面板 -->
<script setup lang="ts">
import type { MenuListProperty } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/menu-list/config'
import { useVModel } from '@vueuse/core'

import { EMPTY_MENU_LIST_ITEM_PROPERTY } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/menu-list/config'
import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'
import Draggable from '@/views/mall/promotion/diy/components/draggable/index.vue'
import InputWithColor from '@/views/mall/promotion/diy/components/input-with-color/index.vue'

import ComponentContainerProperty from '../../component-container-property.vue'

defineOptions({ name: 'MenuListProperty' })

const props = defineProps<{ modelValue: MenuListProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: MenuListProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <ElText tag="p"> 菜单设置 </ElText>
    <ElText type="info" size="small"> 拖动左侧的小圆点可以调整顺序 </ElText>

    <!-- 表单 -->
    <ElForm label-width="60px" :model="formData" class="m-t-8px">
      <Draggable v-model="formData.list" :empty-item="EMPTY_MENU_LIST_ITEM_PROPERTY">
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
        </template>
      </Draggable>
    </ElForm>
  </ComponentContainerProperty>
</template>
