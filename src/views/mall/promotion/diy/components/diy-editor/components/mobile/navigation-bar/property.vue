<script setup lang="ts">
import { isNavigationBarAlwaysShow, isNavigationBarShowType, NavigationBarProperty } from './config'
import { useVModel } from '@vueuse/core'
import NavigationBarCellProperty from '@/views/mall/promotion/diy/components/diy-editor/components/mobile/navigation-bar/components/cell-property.vue'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'
// 导航栏属性面板
defineOptions({ name: 'NavigationBarProperty' })
// 表单校验
const rules = {
  name: [{ required: true, message: '请输入页面名称', trigger: 'blur' }]
}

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
  <el-form label-width="80px" :model="formData" :rules="rules">
    <el-form-item label="样式" prop="styleType">
      <el-radio-group v-model="formData!.styleType">
        <el-radio value="normal">标准</el-radio>
        <el-tooltip
          content="沉侵式头部仅支持微信小程序、APP，建议页面第一个组件为图片展示类组件"
          placement="top"
        >
          <el-radio value="inner">沉浸式</el-radio>
        </el-tooltip>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="显示方式" prop="showType" v-if="formData.styleType === 'inner'">
      <el-radio-group v-model="formData!.showType">
        <el-tooltip content="头部导航栏固定显示" placement="top">
          <el-radio value="always">常驻显示</el-radio>
        </el-tooltip>
        <el-tooltip content="头部导航栏将在页面滑动时淡入" placement="top">
          <el-radio value="scroll">滚动显示</el-radio>
        </el-tooltip>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="背景类型" prop="bgType">
      <el-radio-group v-model="formData.bgType">
        <el-radio value="color">纯色</el-radio>
        <el-radio value="img">图片</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="背景颜色" prop="bgColor" v-if="formData.bgType === 'color'">
      <ColorInput v-model="formData.bgColor" />
    </el-form-item>
    <el-form-item label="背景图片" prop="bgImg" v-else>
      <div class="flex items-center">
        <ImageUpload v-model="formData.bgImg" :max-number="1" width="56px" height="56px" />
        <span class="text-xs text-gray-400 ml-2 mb-2">建议宽度：750</span>
      </div>
    </el-form-item>
    <el-card class="property-group" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span>内容（小程序）</span>
          <el-form-item prop="_local.previewMp" class="m-b-0!">
            <el-checkbox
              v-model="formData._local.previewMp"
              @change="formData._local.previewOther = !formData._local.previewMp"
            >
              预览
            </el-checkbox>
          </el-form-item>
        </div>
      </template>
      <NavigationBarCellProperty v-model="formData.mpCells" is-mp />
    </el-card>
    <el-card class="property-group" shadow="never">
      <template #header>
        <div class="flex items-center justify-between">
          <span>内容（非小程序）</span>
          <el-form-item prop="_local.previewOther" class="m-b-0!">
            <el-checkbox
              v-model="formData._local.previewOther"
              @change="formData._local.previewMp = !formData._local.previewOther"
            >
              预览
            </el-checkbox>
          </el-form-item>
        </div>
      </template>
      <NavigationBarCellProperty v-model="formData.otherCells" :is-mp="false" />
    </el-card>
  </el-form>
</template>
