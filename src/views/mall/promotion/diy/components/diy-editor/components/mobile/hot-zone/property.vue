<!-- 热区属性面板 -->
<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { HotZoneProperty } from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/hot-zone/config'

import HotZoneEditDialog from './components/hot-zone-edit-dialog/index.vue'
import ComponentContainerProperty from '../../component-container-property.vue'

defineOptions({ name: 'HotZoneProperty' })

const props = defineProps<{ modelValue: HotZoneProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: HotZoneProperty] }>()
const formData = useVModel(props, 'modelValue', emit)

// 热区编辑对话框
const editDialogRef = ref<InstanceType<typeof HotZoneEditDialog>>()
/** 打开热区编辑对话框 */
function handleOpenEditDialog() {
  editDialogRef.value?.open()
}
</script>

<template>
  <ComponentContainerProperty v-model="formData.style">
    <!-- 表单 -->
    <el-form label-width="80px" :model="formData" class="m-t-8px">
      <el-form-item label="上传图片" prop="imgUrl">
        <ImageUpload v-model="formData.imgUrl" height="50px" width="auto" class="min-w-80px">
          <template #tip>
            <el-text type="info" size="small"> 推荐宽度 750</el-text>
          </template>
        </ImageUpload>
      </el-form-item>
    </el-form>

    <el-button type="primary" plain class="w-full" @click="handleOpenEditDialog">
      设置热区
    </el-button>
  </ComponentContainerProperty>
  <!-- 热区编辑对话框 -->
  <HotZoneEditDialog ref="editDialogRef" v-model="formData.list" :img-url="formData.imgUrl" />
</template>

<style scoped lang="scss">
.hot-zone {
  position: absolute;
  display: flex;
  font-size: 12px;
  color: #fff;
  cursor: move;
  background: #409effbf;
  border: 1px solid var(--el-color-primary);
  align-items: center;
  justify-content: center;

  /* 控制点 */
  .ctrl-dot {
    position: absolute;
    width: 4px;
    height: 4px;
    background-color: #fff;
    border-radius: 50%;
  }
}
</style>
