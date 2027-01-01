<!-- 级联选项：逐级增删改、缩进文本批量编辑与路径批量导入 -->
<script lang="ts" setup>
import type { SurveyOption, SurveyQuestion } from '@/api/survey/types'

import {
  createSurveyOption,
  getNestedKeys,
  SURVEY_MAX_CASCADER_DEPTH
} from '@/views/survey/components/schema'

import LinesDialog from '../common/lines-dialog.vue'
import PlainInput from '../common/plain-input.vue'
import { mapList, parseCascader, patchObject, stringifyCascader } from '../utils'
import CascaderPathDialog from './cascader-path-dialog.vue'

defineOptions({ name: 'SurveyDesignerCascaderOptions' })

const props = defineProps<{
  question: SurveyQuestion // 级联题
}>()

const emit = defineEmits<{ change: [question: SurveyQuestion, input?: boolean] }>()

/** 展平后的一行 */
interface CascaderRow {
  option: SurveyOption // 选项
  depth: number // 层级，从 0 开始
}

const MAX_EXPANDED_COUNT = 200 // 批量导入后超过此数量时收起一级选项，避免一次渲染过多

const message = useMessage()

const linesRef = ref<InstanceType<typeof LinesDialog>>()
const pathRef = ref<InstanceType<typeof CascaderPathDialog>>()
const collapsedKeys = ref<string[]>([]) // 收起的选项

const rows = computed(() => flatten(props.question.options, 0))

/** 按展示顺序展平，收起的选项不含下级 */
function flatten(options: SurveyOption[] | undefined, depth: number): CascaderRow[] {
  return (options ?? []).flatMap((option) => [
    { option, depth },
    ...(collapsedKeys.value.includes(option.key) ? [] : flatten(option.children, depth + 1))
  ])
}

/** 提交选项 */
function change(options: SurveyOption[], input = false) {
  emit('change', patchObject(props.question, { options }), input)
}

/** 改写指定选项，返回空数组表示删除，返回多个表示在其后插入 */
function replaceOption(
  options: SurveyOption[],
  key: string,
  mapper: (option: SurveyOption) => SurveyOption[]
): SurveyOption[] {
  return options.flatMap((option) => {
    if (option.key === key) {
      return mapper(option)
    }
    if (!option.children) {
      return [option]
    }
    const children = replaceOption(option.children, key, mapper)
    return [patchObject(option, { children: children.length > 0 ? children : undefined })]
  })
}

/** 修改文案 */
function handleLabel(key: string, label: string) {
  const update = (option: SurveyOption): SurveyOption =>
    option.key === key
      ? patchObject(option, { label })
      : patchObject(option, { children: mapList(option.children, update) })
  change(mapList(props.question.options ?? [], update), true)
}

/** 在其后添加同级 */
function handleInsert(key?: string) {
  const options = props.question.options ?? []
  const created = createSurveyOption('新选项')
  change(key ? replaceOption(options, key, (option) => [option, created]) : [...options, created])
}

/** 添加下级 */
function handleAddChild(key: string) {
  collapsedKeys.value = collapsedKeys.value.filter((item) => item !== key)
  change(
    replaceOption(props.question.options ?? [], key, (option) => [
      { ...option, children: [...(option.children ?? []), createSurveyOption('新选项')] }
    ])
  )
}

/** 移除选项及其下级，至少保留 1 个 */
function handleRemove(key: string) {
  const next = replaceOption(props.question.options ?? [], key, () => [])
  if (next.length > 0) {
    change(next)
  }
}

/** 展开、收起 */
function handleToggle(key: string) {
  const collapsed = collapsedKeys.value.includes(key)
  collapsedKeys.value = collapsed
    ? collapsedKeys.value.filter((item) => item !== key)
    : [...collapsedKeys.value, key]
}

/** 批量编辑 */
function handleBatch() {
  linesRef.value?.open({
    title: '批量编辑级联选项',
    text: stringifyCascader(props.question.options),
    tip: `每行一个选项，行首每 2 个空格（或 1 个 Tab）表示一级，最多 ${SURVEY_MAX_CASCADER_DEPTH} 级。`,
    onConfirm: (text) => {
      const next = parseCascader(text, props.question.options, SURVEY_MAX_CASCADER_DEPTH)
      if (next.length === 0) {
        message.warning('请至少填写 1 个选项')
        return false
      }
      change(next)
    }
  })
}

/** 批量导入路径 */
function handlePathImport(options: SurveyOption[]) {
  if (getNestedKeys(options).length > MAX_EXPANDED_COUNT) {
    collapsedKeys.value = options.map((option) => option.key)
  }
  change(options)
}
</script>

<template>
  <div class="w-full">
    <ElScrollbar max-height="420px">
      <div
        v-for="{ option, depth } in rows"
        :key="option.key"
        class="mb-6px flex items-center gap-4px"
        :style="{ paddingLeft: `${depth * 16}px` }"
      >
        <ElButton
          link
          :class="{ invisible: !option.children?.length }"
          :title="collapsedKeys.includes(option.key) ? '展开' : '收起'"
          :aria-label="collapsedKeys.includes(option.key) ? '展开' : '收起'"
          @click="handleToggle(option.key)"
        >
          <Icon
            :icon="collapsedKeys.includes(option.key) ? 'ep:arrow-right' : 'ep:arrow-down'"
            :size="12"
          />
        </ElButton>
        <PlainInput
          :model-value="option.label"
          placeholder="选项文案"
          class="min-w-0 flex-1"
          @update:model-value="(label) => handleLabel(option.key, label)"
          @enter="handleInsert(option.key)"
          @remove="handleRemove(option.key)"
        />
        <ElButton
          v-if="depth < SURVEY_MAX_CASCADER_DEPTH - 1"
          link
          title="添加下级"
          aria-label="添加下级"
          @click="handleAddChild(option.key)"
        >
          <Icon icon="ep:plus" />
        </ElButton>
        <ElButton
          link
          title="删除选项"
          aria-label="删除选项"
          class="!ml-0"
          @click="handleRemove(option.key)"
        >
          <Icon icon="ep:close" />
        </ElButton>
      </div>
    </ElScrollbar>
    <ElButton link type="primary" @click="handleInsert()">
      <Icon icon="ep:plus" class="mr-2px" />添加一级选项
    </ElButton>
    <ElButton link type="primary" @click="handleBatch">批量编辑</ElButton>
    <ElButton link type="primary" @click="pathRef?.open(question.options)">批量导入路径</ElButton>
    <LinesDialog ref="linesRef" />
    <CascaderPathDialog ref="pathRef" @confirm="handlePathImport" />
  </div>
</template>
