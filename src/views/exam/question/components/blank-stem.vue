<!-- 填空题的题干与作答：在题干的空位处直接填写；空位无法对应时，在题干下方逐空填写 -->
<script lang="ts" setup>
import { ExamQuestionTypeEnum } from '@/utils/constants'
import { matchFormulas } from '@/views/exam/utils'

import ExamAnswerForm from './answer-form.vue'
import ExamRichText from './rich-text.vue'

defineOptions({ name: 'ExamBlankStem' })

const props = withDefaults(
  defineProps<{
    stem: string // 题干
    blankCount: number // 空位数
    disabled?: boolean // 是否禁用
  }>(),
  {
    disabled: false
  }
)
const emit = defineEmits<{ change: [] }>()

const modelValue = defineModel<string[]>({ default: () => [] }) // 每个空的内容；全部为空时为空数组

const BLANK_REGEX = /_{3,}/g // 题干中的空位：连续 3 个及以上的下划线

const stemRef = ref<InstanceType<typeof ExamRichText>>()
const blankEls = shallowRef<HTMLElement[]>([]) // 题干中的空位元素，输入框挂载在其中
const fallback = ref(false) // 空位是否无法对应；此时在题干下方逐空填写

/** 查找题干中的空位；公式内的下划线不算 */
function findBlanks(el: HTMLElement) {
  const blanks: Range[] = []
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT)
  while (walker.nextNode()) {
    const node = walker.currentNode as Text
    const formulas = matchFormulas(node.data)
    for (const match of node.data.matchAll(BLANK_REGEX)) {
      const start = match.index
      const inFormula = formulas.some(
        (formula) => start >= formula.index && start < formula.index + formula[0].length
      )
      if (!inFormula) {
        const range = document.createRange()
        range.setStart(node, start)
        range.setEnd(node, start + match[0].length)
        blanks.push(range)
      }
    }
  }
  return blanks
}

/**
 * 将题干中的空位替换为空位元素；数量不一致时保留原题干
 *
 * 需要在渲染后同步执行：早于 ExamRichText 渲染公式，此时题干仍是原文，且替换后不影响公式所在的文本
 */
function initBlanks() {
  const blanks = findBlanks(stemRef.value?.$el)
  fallback.value = blanks.length !== props.blankCount
  if (fallback.value) {
    blankEls.value = []
    return
  }
  blankEls.value = blanks.map((range) => {
    const el = document.createElement('span')
    range.deleteContents()
    range.insertNode(el)
    return el
  })
}

/** 计算空位宽度：随内容伸缩，中文占 2 个字符 */
function getBlankWidth(value = '') {
  const length = [...value].reduce((total, char) => total + (char > '\u00FF' ? 2 : 1), 0)
  return `${Math.min(Math.max(length + 3, 12), 40)}ch`
}

/** 填写空位 */
function handleInput(index: number, value: string) {
  const values = Array.from({ length: props.blankCount }, (_, i) => modelValue.value[i] ?? '')
  values[index] = value
  modelValue.value = values.some((item) => item.trim()) ? values : []
  emit('change')
}

watch(() => props.stem, initBlanks, { flush: 'post' })

/** 初始化 */
onMounted(initBlanks)
</script>

<template>
  <div>
    <ExamRichText
      ref="stemRef"
      :key="stem"
      :content="stem"
      class="leading-[1.8] [overflow-wrap:anywhere]"
    />
    <Teleport v-for="(el, index) in blankEls" :key="index" :to="el">
      <ElInput
        :aria-label="`第 ${index + 1} 空`"
        :disabled="disabled"
        :maxlength="500"
        :model-value="modelValue[index] ?? ''"
        :placeholder="`第 ${index + 1} 空`"
        :style="{ width: getBlankWidth(modelValue[index]) }"
        class="blank-input mx-4px max-w-full"
        @update:model-value="handleInput(index, $event)"
      />
    </Teleport>
    <ExamAnswerForm
      v-if="fallback"
      v-model="modelValue"
      :blank-count="blankCount"
      :disabled="disabled"
      :type="ExamQuestionTypeEnum.BLANK"
      class="mt-16px"
      @change="emit('change')"
    />
  </div>
</template>

<style lang="scss" scoped>
/* 行内输入框只保留下划线，字号跟随题干；组件内部样式无法用原子类控制 */
.blank-input {
  --el-input-height: 28px;

  font-size: inherit;
  vertical-align: baseline;

  :deep(.el-input__wrapper) {
    padding: 0 4px;
    background-color: transparent;
    border-radius: 0;
    box-shadow: 0 1px 0 0 var(--el-text-color-secondary);
  }

  :deep(.el-input__wrapper.is-focus) {
    box-shadow: 0 2px 0 0 var(--el-color-primary);
  }

  :deep(.el-input__inner) {
    text-align: center;
  }

  &.is-disabled :deep(.el-input__wrapper) {
    background-color: transparent;
    box-shadow: 0 1px 0 0 var(--el-border-color);
  }
}
</style>
