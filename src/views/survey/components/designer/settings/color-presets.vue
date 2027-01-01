<!-- 预设色板：填写者可以直接点选的颜色 -->
<script lang="ts" setup>
import { normalizeSurveyColor, SURVEY_MAX_COLOR_PRESETS } from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyDesignerColorPresets' })

const props = defineProps<{
  colors: string[] // 已设置的颜色，格式为 #RRGGBB
}>()

const emit = defineEmits<{ change: [colors: string[]] }>()

const RECOMMENDED_COLORS = [
  '#F56C6C',
  '#E6A23C',
  '#FADB14',
  '#67C23A',
  '#13C2C2',
  '#409EFF',
  '#2F54EB',
  '#722ED1',
  '#EB2F96',
  '#8B5A2B',
  '#909399',
  '#000000'
] // 添加时依次带出的颜色

/** 提交色板，重复的颜色只保留一个 */
function change(colors: string[]) {
  emit('change', [...new Set(colors)])
}

/** 修改颜色，清空时移除 */
function handleUpdate(index: number, value: string | null) {
  const next = [...props.colors]
  next.splice(index, 1, ...(value ? [normalizeSurveyColor(value)] : []))
  change(next)
}

/** 添加一个尚未使用的颜色 */
function handleAdd() {
  const color = RECOMMENDED_COLORS.find((item) => !props.colors.includes(item))
  change([...props.colors, color ?? '#FFFFFF'])
}
</script>

<template>
  <div class="w-full">
    <div v-if="colors.length > 0" class="mb-6px flex flex-wrap gap-8px">
      <div v-for="(color, index) in colors" :key="color" class="flex items-center">
        <ElColorPicker
          :model-value="color"
          color-format="hex"
          size="small"
          :aria-label="`预设颜色 ${color}`"
          @change="(value) => handleUpdate(index, value)"
        />
        <ElButton
          link
          title="删除颜色"
          :aria-label="`删除颜色 ${color}`"
          @click="handleUpdate(index, null)"
        >
          <Icon icon="ep:close" :size="12" />
        </ElButton>
      </div>
    </div>
    <ElButton
      link
      type="primary"
      :disabled="colors.length >= SURVEY_MAX_COLOR_PRESETS"
      @click="handleAdd"
    >
      <Icon icon="ep:plus" class="mr-2px" />添加颜色（{{ colors.length }}/{{
        SURVEY_MAX_COLOR_PRESETS
      }}）
    </ElButton>
  </div>
</template>
