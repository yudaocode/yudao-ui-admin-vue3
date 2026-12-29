<!-- 题型面板：按分组列出题型，点击或拖入画布添加 -->
<script lang="ts" setup>
import type { SurveyQuestionTypeMeta } from '@/views/survey/components/schema'

import VueDraggable from 'vuedraggable'

import { SURVEY_QUESTION_GROUPS, SURVEY_QUESTION_TYPES } from '@/views/survey/components/schema'

import { QUESTION_DRAG_GROUP, useDesigner } from '../composables/use-designer'

defineOptions({ name: 'SurveyDesignerQuestionPalette' })

const { addQuestion } = useDesigner()

const keyword = ref('')
const groups = computed(() => {
  const text = keyword.value.trim().toLowerCase()
  return SURVEY_QUESTION_GROUPS.map((group) => ({
    ...group,
    types: SURVEY_QUESTION_TYPES.filter(
      (item) => item.group === group.key && item.name.toLowerCase().includes(text)
    )
  })).filter((group) => group.types.length > 0)
})
</script>

<template>
  <div class="h-full flex flex-col">
    <ElInput v-model="keyword" clearable placeholder="搜索题型" class="flex-none p-12px">
      <template #prefix><Icon icon="ep:search" /></template>
    </ElInput>
    <ElScrollbar class="min-h-0 flex-1">
      <div class="px-12px pb-12px">
        <section v-for="group in groups" :key="group.key" class="mb-12px">
          <div class="mb-6px text-12px text-[var(--el-text-color-secondary)]">{{ group.name }}</div>
          <VueDraggable
            :model-value="group.types"
            item-key="type"
            :group="{ name: QUESTION_DRAG_GROUP, pull: 'clone', put: false }"
            :sort="false"
            :clone="(item: SurveyQuestionTypeMeta) => item"
            class="grid grid-cols-2 gap-6px"
          >
            <template #item="{ element }: { element: SurveyQuestionTypeMeta }">
              <button
                type="button"
                class="palette-item h-32px min-w-0 flex cursor-pointer items-center gap-6px border border-transparent rounded-4px border-solid bg-[var(--el-fill-color-light)] px-8px text-13px text-[var(--el-text-color-regular)] focus-visible:border-[var(--el-color-primary)] hover:border-[var(--el-color-primary)] focus-visible:text-[var(--el-color-primary)] hover:text-[var(--el-color-primary)]"
                :title="`点击或拖入画布，添加${element.name}`"
                @click="addQuestion(element.type)"
              >
                <Icon :icon="element.icon" :size="14" class="flex-none" />
                <span class="truncate">{{ element.name }}</span>
              </button>
            </template>
          </VueDraggable>
        </section>
        <ElEmpty v-if="groups.length === 0" :image-size="60" description="没有匹配的题型" />
      </div>
    </ElScrollbar>
  </div>
</template>
