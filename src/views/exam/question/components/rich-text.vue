<!-- 试题内容展示：富文本或纯文本，自动渲染其中的公式 -->
<script lang="ts" setup>
import { hasFormula, renderFormulasInElement } from '@/views/exam/utils'

defineOptions({ name: 'ExamRichText' })

const props = withDefaults(
  defineProps<{
    content?: string // 内容
    plain?: boolean // 是否为纯文本，例如选项；默认为富文本
  }>(),
  {
    content: '',
    plain: false
  }
)

const containerRef = ref<HTMLElement>()
let renderSeq = 0 // 渲染序号；内容变化或组件卸载后，之前的渲染作废

/** 渲染公式 */
async function renderFormulas() {
  const seq = ++renderSeq
  if (!hasFormula(props.content)) {
    return
  }
  await nextTick()
  if (seq !== renderSeq || !containerRef.value) {
    return
  }
  await renderFormulasInElement(containerRef.value, () => seq === renderSeq)
}

watch(() => [props.content, props.plain], renderFormulas)

/** 初始化 */
onMounted(renderFormulas)

/** 卸载 */
onBeforeUnmount(() => {
  renderSeq++
})
</script>

<template>
  <span v-if="plain" ref="containerRef" class="whitespace-pre-wrap">{{ content }}</span>
  <div v-else ref="containerRef" v-dompurify-html="content"></div>
</template>

<style lang="scss" scoped>
/* 富文本内的段落与图片无法用原子类控制 */
:deep(p) {
  margin: 0;
}

:deep(img) {
  max-width: 100%;
}
</style>
