<script lang="ts" setup>
import type { NavigationBarCellProperty } from '../config'
import { useVModel } from '@vueuse/core'

import AppLinkInput from '@/views/mall/promotion/diy/components/app-link-input/index.vue'
import ColorInput from '@/views/mall/promotion/diy/components/color-input/index.vue'
import MagicCubeEditor from '@/views/mall/promotion/diy/components/magic-cube-editor/index.vue'

// 导航栏属性面板
defineOptions({ name: 'NavigationBarCellProperty' })

const props = withDefaults(
  defineProps<{
    modelValue?: NavigationBarCellProperty[]
    isMp?: boolean
  }>(),
  {
    modelValue: () => [],
    isMp: true
  }
)
const emit = defineEmits<{ 'update:modelValue': [value: NavigationBarCellProperty[]] }>()
const cellList = useVModel(props, 'modelValue', emit)

const cellCount = computed(() => (props.isMp ? 6 : 8)) // 单元格数量：小程序6个（右侧胶囊按钮占了2个），其它平台8个

const selectedHotAreaIndex = ref(0) // 选中的热区

/** 选中热区，未设置类型时默认为文字 */
function handleHotAreaSelected(cellValue: NavigationBarCellProperty, index: number) {
  selectedHotAreaIndex.value = index
  // 默认设置为选中文字，并设置属性
  if (!cellValue.type) {
    cellValue.type = 'text'
    cellValue.textColor = '#111111'
  }
  // 如果点击的是搜索框，则初始化搜索框的属性
  if (cellValue.type === 'search') {
    cellValue.placeholderPosition = 'left'
    cellValue.backgroundColor = '#EEEEEE'
    cellValue.textColor = '#969799'
  }
}
</script>

<template>
  <div class="h-40px flex items-center justify-center">
    <MagicCubeEditor
      v-model="cellList"
      :cols="cellCount"
      :cube-size="38"
      :rows="1"
      class="m-b-16px"
      @hot-area-selected="handleHotAreaSelected"
    />
    <img v-if="isMp" alt="" class="h-30px w-76px" src="@/assets/mall/diy/app-nav-bar-mp.png" />
  </div>
  <template v-for="(cell, cellIndex) in cellList" :key="cellIndex">
    <template v-if="selectedHotAreaIndex === cellIndex">
      <ElFormItem :prop="`cell[${cellIndex}].type`" label="类型">
        <ElRadioGroup v-model="cell.type" @change="handleHotAreaSelected(cell, cellIndex)">
          <ElRadio value="text">文字</ElRadio>
          <ElRadio value="image">图片</ElRadio>
          <ElRadio value="search">搜索框</ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <!-- 1. 文字 -->
      <template v-if="cell.type === 'text'">
        <ElFormItem :prop="`cell[${cellIndex}].text`" label="内容">
          <ElInput v-model="cell!.text" maxlength="10" show-word-limit />
        </ElFormItem>
        <ElFormItem :prop="`cell[${cellIndex}].text`" label="颜色">
          <ColorInput v-model="cell!.textColor" />
        </ElFormItem>
        <ElFormItem :prop="`cell[${cellIndex}].url`" label="链接">
          <AppLinkInput v-model="cell.url" />
        </ElFormItem>
      </template>
      <!-- 2. 图片 -->
      <template v-else-if="cell.type === 'image'">
        <ElFormItem :prop="`cell[${cellIndex}].imgUrl`" label="图片">
          <ImageUpload v-model="cell.imgUrl" height="56px" width="56px">
            <template #tip>建议尺寸 56*56</template>
          </ImageUpload>
        </ElFormItem>
        <ElFormItem :prop="`cell[${cellIndex}].url`" label="链接">
          <AppLinkInput v-model="cell.url" />
        </ElFormItem>
      </template>
      <!-- 3. 搜索框 -->
      <template v-else>
        <ElFormItem label="框体颜色" prop="backgroundColor">
          <ColorInput v-model="cell.backgroundColor" />
        </ElFormItem>
        <ElFormItem class="lef" label="文本颜色" prop="textColor">
          <ColorInput v-model="cell.textColor" />
        </ElFormItem>
        <ElFormItem :prop="`cell[${cellIndex}].placeholder`" label="提示文字">
          <ElInput v-model="cell.placeholder" maxlength="10" show-word-limit />
        </ElFormItem>
        <ElFormItem label="文本位置" prop="placeholderPosition">
          <ElRadioGroup v-model="cell!.placeholderPosition">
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
          <ElSwitch v-model="cell!.showScan" />
        </ElFormItem>
        <ElFormItem :prop="`cell[${cellIndex}].borderRadius`" label="圆角">
          <ElSlider
            v-model="cell.borderRadius"
            :max="100"
            :min="0"
            :show-input-controls="false"
            input-size="small"
            show-input
          />
        </ElFormItem>
      </template>
    </template>
  </template>
</template>
