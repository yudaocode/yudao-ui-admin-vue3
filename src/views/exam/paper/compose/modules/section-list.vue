<!-- 大题列表：切换、拖拽排序、新增与删除大题 -->
<script lang="ts" setup>
import type { ComposeSection } from './section'

import draggable from 'vuedraggable'

import { DICT_TYPE, ExamPaperModeEnum } from '@/utils/constants'
import { getDictLabel } from '@/utils/dict'

import { createRule, getSectionCount, getSectionScore } from './section'

defineOptions({ name: 'ExamPaperSectionList' })

defineProps<{
  editable: boolean // 是否可编辑：草稿且有更新权限
  disabled: boolean // 是否禁用操作：保存、发布中
}>()

const sections = defineModel<ComposeSection[]>({ required: true }) // 大题列表
const activeKey = defineModel<string>('activeKey', { required: true }) // 当前编辑的大题标识

const message = useMessage()

/** 新增大题：随机大题默认带一条抽题规则 */
function handleSectionAdd(mode: number) {
  const key = `s${Date.now().toString(36)}`
  const title = `${getDictLabel(DICT_TYPE.EXAM_PAPER_MODE, mode)}大题`
  const rules = mode === ExamPaperModeEnum.RANDOM ? [createRule()] : []
  sections.value = [...sections.value, { key, title, mode, questions: [], rules }]
  activeKey.value = key
}

/** 删除大题 */
async function handleSectionDelete(section: ComposeSection) {
  if (getSectionCount(section) > 0) {
    try {
      await message.confirm(`确认要删除「${section.title}」以及其中的试题吗？`)
    } catch {
      return
    }
  }
  sections.value = sections.value.filter((item) => item.key !== section.key)
  if (activeKey.value === section.key) {
    activeKey.value = sections.value[0]?.key ?? ''
  }
}
</script>

<template>
  <ContentWrap title="大题">
    <draggable
      v-model="sections"
      :disabled="disabled"
      handle=".drag-handle"
      item-key="key"
      :animation="200"
    >
      <template #item="{ element }">
        <div
          class="mb-8px flex cursor-pointer items-center gap-10px rounded-6px border border-solid p-10px"
          :class="
            element.key === activeKey
              ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)]'
              : 'border-[var(--el-border-color-lighter)]'
          "
          @click="activeKey = element.key"
        >
          <Icon v-if="editable" icon="ep:rank" class="drag-handle cursor-move" />
          <div class="min-w-0 flex-1">
            <div class="truncate font-bold">{{ element.title }}</div>
            <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
              {{ getDictLabel(DICT_TYPE.EXAM_PAPER_MODE, element.mode) }}
              · {{ getSectionCount(element) }} 题 · {{ getSectionScore(element) }} 分
            </div>
          </div>
          <ElButton
            v-if="editable"
            :disabled="disabled"
            link
            type="danger"
            @click.stop="handleSectionDelete(element)"
          >
            删除
          </ElButton>
        </div>
      </template>
    </draggable>
    <ElEmpty v-if="sections.length === 0" :image-size="60" description="请先新增大题" />
    <div v-if="editable" class="mt-10px flex">
      <ElButton
        :disabled="disabled"
        class="flex-1"
        plain
        @click="handleSectionAdd(ExamPaperModeEnum.FIXED)"
      >
        + 固定大题
      </ElButton>
      <ElButton
        :disabled="disabled"
        class="flex-1"
        plain
        @click="handleSectionAdd(ExamPaperModeEnum.RANDOM)"
      >
        + 随机大题
      </ElButton>
    </div>
  </ContentWrap>
</template>
