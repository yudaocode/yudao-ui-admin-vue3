<!-- 选项列表：增删、排序、批量编辑、图片、填写与互斥；画布与属性面板共用 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import VueDraggable from 'vuedraggable'

import { ImageUpload } from '@/components/upload'
import { toPlainText } from '@/utils'
import { createSurveyOption } from '@/views/survey/components/schema'

import LinesDialog from '../common/lines-dialog.vue'
import PipingPicker from '../common/piping-picker.vue'
import PlainInput from '../common/plain-input.vue'
import { applyOptionLines, mapList, patchObject, toRichText } from '../utils'

defineOptions({ name: 'SurveyDesignerOptionList' })

const props = defineProps<{
  options?: SurveyOption[] // 选项
  questionKey?: string // 所在题目，用于插入引用；缺省时不提供
  fixed?: boolean // 是否固定个数，不能增删
  image?: boolean // 是否可设置图片
  other?: boolean // 是否可设置补充填写
  exclusive?: boolean // 是否可设置互斥
  inline?: boolean // 是否在画布中编辑，只保留常用操作
}>()

const emit = defineEmits<{ change: [options: SurveyOption[], input?: boolean] }>()

const MAX_OPTIONS = 200 // 单题选项上限，超出后填写页难以选择

const message = useMessage()

const linesRef = ref<InstanceType<typeof LinesDialog>>()
const focusedKey = ref<string>() // 最近编辑的选项，引用插入到该选项
const inputRefs = new Map<string, InstanceType<typeof PlainInput>>()

const list = computed(() => props.options ?? [])

/** 记录输入框，用于新增后聚焦 */
function setInputRef(key: string, element: unknown) {
  if (element) {
    inputRefs.set(key, element as InstanceType<typeof PlainInput>)
  } else {
    inputRefs.delete(key)
  }
}

/** 聚焦选项 */
async function focusOption(key?: string) {
  await nextTick()
  inputRefs.get(key ?? '')?.focus()
}

/** 修改单个选项 */
function handleUpdate(key: string, patch: Partial<SurveyOption>, input = false) {
  const next = mapList(list.value, (item) => (item.key === key ? patchObject(item, patch) : item))
  emit('change', next, input)
}

/** 在指定位置之后插入选项 */
function handleInsert(index: number, labels?: string[]) {
  if (props.fixed) {
    return
  }
  const names = labels ?? [`选项 ${list.value.length + 1}`]
  if (list.value.length + names.length > MAX_OPTIONS) {
    message.warning(`一道题最多 ${MAX_OPTIONS} 个选项`)
    return
  }
  const items = names.map((label) => createSurveyOption(toRichText(label)))
  const next = [...list.value]
  next.splice(index + 1, 0, ...items)
  emit('change', next)
  focusOption(items[items.length - 1].key)
}

/** 粘贴多行：第一行写入当前选项，其余逐行新增 */
function handlePasteLines(index: number, lines: string[]) {
  const [first, ...rest] = lines
  const items = rest.map((label) => createSurveyOption(toRichText(label)))
  if (list.value.length + items.length > MAX_OPTIONS) {
    message.warning(`一道题最多 ${MAX_OPTIONS} 个选项`)
    return
  }
  const next = [...list.value]
  const current = toPlainText(next[index].label)
  next.splice(index, 1, { ...next[index], label: toRichText(current + first) }, ...items)
  emit('change', next)
}

/** 删除选项，至少保留 1 个 */
function handleDelete(index: number) {
  if (props.fixed || list.value.length <= 1) {
    return
  }
  emit(
    'change',
    list.value.filter((_, itemIndex) => itemIndex !== index)
  )
  focusOption(list.value[Math.max(0, index - 1)]?.key)
}

/** 批量编辑 */
function handleBatch() {
  linesRef.value?.open({
    title: '批量编辑选项',
    text: list.value.map((option) => toPlainText(option.label)).join('\n'),
    tip: '每行一个选项。只修改文案的选项保留原有的逻辑与名额设置。',
    onConfirm: (text) => {
      const next = applyOptionLines(list.value, text)
      if (next.length === 0 || next.length > MAX_OPTIONS) {
        message.warning(`选项数量须为 1 到 ${MAX_OPTIONS}`)
        return false
      }
      emit('change', next)
    }
  })
}

/** 在最近编辑的选项中插入引用 */
function handleInsertPiping(token: string) {
  const key = inputRefs.has(focusedKey.value ?? '') ? focusedKey.value : list.value[0]?.key
  inputRefs.get(key ?? '')?.insert(token)
}
</script>

<template>
  <div class="w-full">
    <VueDraggable
      :model-value="list"
      item-key="key"
      handle=".option-list__handle"
      :animation="150"
      @update:model-value="(value: SurveyOption[]) => emit('change', value)"
    >
      <template #item="{ element, index }: { element: SurveyOption; index: number }">
        <div class="option-list__item">
          <span class="option-list__handle" title="拖动排序">
            <Icon icon="ic:round-drag-indicator" :size="16" />
          </span>
          <ImageUpload
            v-if="image"
            :model-value="element.image"
            height="44px"
            width="44px"
            directory="survey-design"
            :max-number="1"
            :show-btn-text="false"
            @update:model-value="
              (value) => handleUpdate(element.key, { image: (value as string) || undefined })
            "
          />
          <PlainInput
            :ref="(instance) => setInputRef(element.key, instance)"
            :model-value="element.label"
            placeholder="选项文案"
            class="min-w-0 flex-1"
            @focusin="focusedKey = element.key"
            @update:model-value="(label) => handleUpdate(element.key, { label }, true)"
            @enter="handleInsert(index)"
            @remove="handleDelete(index)"
            v-on="fixed ? {} : { pasteLines: (lines: string[]) => handlePasteLines(index, lines) }"
          />
          <button
            v-if="other"
            type="button"
            class="option-list__flag"
            :class="{ 'is-active': element.other }"
            :aria-pressed="!!element.other"
            title="选中后可以填写补充内容"
            @click="handleUpdate(element.key, { other: element.other ? undefined : true })"
          >
            填写
          </button>
          <button
            v-if="exclusive"
            type="button"
            class="option-list__flag"
            :class="{ 'is-active': element.exclusive }"
            :aria-pressed="!!element.exclusive"
            title="选中后自动取消其它选项"
            @click="handleUpdate(element.key, { exclusive: element.exclusive ? undefined : true })"
          >
            互斥
          </button>
          <ElButton
            v-if="!fixed"
            link
            title="删除选项"
            aria-label="删除选项"
            class="!ml-0"
            :disabled="list.length <= 1"
            @click="handleDelete(index)"
          >
            <Icon icon="ep:close" />
          </ElButton>
        </div>
      </template>
    </VueDraggable>
    <div class="flex flex-wrap items-center gap-8px">
      <template v-if="!fixed">
        <ElButton link type="primary" @click="handleInsert(list.length - 1)">
          <Icon icon="ep:plus" class="mr-2px" />添加选项
        </ElButton>
        <ElButton link type="primary" class="!ml-0" @click="handleBatch">批量编辑</ElButton>
      </template>
      <PipingPicker
        v-if="questionKey && !inline"
        :question-key="questionKey"
        class="ml-auto"
        @select="handleInsertPiping"
      />
    </div>
    <LinesDialog ref="linesRef" />
  </div>
</template>

<style lang="scss" scoped>
.option-list {
  &__item {
    display: flex;
    margin-bottom: 6px;
    align-items: center;
    gap: 6px;
  }

  &__handle {
    display: inline-flex;
    color: var(--el-text-color-placeholder);
    cursor: grab;
  }

  &__flag {
    height: 22px;
    padding: 0 5px;
    font-size: 12px;
    color: var(--el-text-color-secondary);
    white-space: nowrap;
    cursor: pointer;
    background: none;
    border: 1px solid var(--el-border-color);
    border-radius: 3px;

    &.is-active {
      color: var(--el-color-primary);
      border-color: var(--el-color-primary);
    }
  }
}
</style>
