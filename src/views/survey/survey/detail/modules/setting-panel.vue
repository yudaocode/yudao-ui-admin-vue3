<!-- 设置面板外框：标题、说明、内容与保存栏 -->
<script lang="ts" setup>
import { useSettingContext } from '../use-setting-context'

defineOptions({ name: 'SurveySettingPanel' })
defineProps<{
  description?: string
  savable?: boolean // 是否显示保存栏
  title: string
}>()
const emit = defineEmits<{
  reset: []
  save: []
}>()

const { dirty, readonly, saving } = useSettingContext()
</script>

<template>
  <section v-loading="saving" class="h-full min-w-0 flex flex-col">
    <header class="flex items-start justify-between gap-16px px-24px pb-12px pt-16px">
      <div class="min-w-0">
        <div class="text-16px font-600">{{ title }}</div>
        <div v-if="description" class="mt-4px text-13px text-[var(--el-text-color-secondary)]">
          {{ description }}
        </div>
      </div>
      <div class="flex-none"><slot name="extra"></slot></div>
    </header>
    <ElScrollbar class="min-h-0 flex-1">
      <div class="px-24px pb-24px"><slot></slot></div>
    </ElScrollbar>
    <footer
      v-if="savable && !readonly"
      class="flex items-center gap-12px border-t border-[var(--el-border-color-lighter)] px-24px py-10px"
    >
      <ElButton type="primary" :disabled="!dirty || saving" @click="emit('save')">保存</ElButton>
      <ElButton :disabled="!dirty || saving" @click="emit('reset')">放弃修改</ElButton>
      <span v-if="dirty" class="text-13px text-[var(--el-color-warning)]">有未保存的修改</span>
    </footer>
  </section>
</template>
