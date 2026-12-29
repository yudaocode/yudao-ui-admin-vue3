<!-- 证书的 HTML 预览：固定排版，与导出的 PDF 一致 -->
<script lang="ts" setup>
// TODO DONE @AI：是不是不用前缀噢？；已按目录去冗余前缀重命名为 view.vue，导出名 ExamCertificateView 不变
import { useElementSize } from '@vueuse/core'

import background1 from '@/assets/exam/certificate/background-1.png'
import background2 from '@/assets/exam/certificate/background-2.png'
import background3 from '@/assets/exam/certificate/background-3.png'
import { ExamCertificateBackgroundEnum } from '@/utils/constants'

/** 文本元素的排版；坐标与宽度为底图宽、高的百分比，y 为文字基线的位置 */
interface CertificateElement {
  key: string // 元素标识
  x: number // 横向位置
  y: number // 纵向位置
  fontSize: number // 字号，单位为 pt
  maxWidth: number // 最大宽度
  align: 'left' | 'center' // 对齐方式
  color?: string // 颜色；为空时使用底图的主题色
}

defineOptions({ name: 'ExamCertificateView' })

const props = defineProps<{
  backgroundKey?: string // 底图标识，参见 ExamCertificateBackgroundEnum 枚举
  sealUrl?: string // 印章图片
  texts: Record<string, string | undefined> // 文本元素的内容
}>()

const PAGE_WIDTH = 841.89 // A4 横向的宽度，单位为 pt
const ELEMENTS: CertificateElement[] = [
  { key: 'userName', x: 50, y: 45, fontSize: 36, maxWidth: 70, align: 'center' },
  { key: 'examName', x: 50, y: 57, fontSize: 20, maxWidth: 70, align: 'center', color: '#333333' },
  { key: 'score', x: 50, y: 65, fontSize: 16, maxWidth: 70, align: 'center', color: '#333333' },
  {
    key: 'certificateNo',
    x: 12,
    y: 86,
    fontSize: 11,
    maxWidth: 38,
    align: 'left',
    color: '#666666'
  },
  {
    key: 'organizationName',
    x: 75,
    y: 79,
    fontSize: 15,
    maxWidth: 34,
    align: 'center',
    color: '#333333'
  },
  { key: 'issueDate', x: 75, y: 85, fontSize: 13, maxWidth: 34, align: 'center', color: '#333333' }
] // 文本元素列表
const THEMES: Record<string, { background: string; color: string }> = {
  [ExamCertificateBackgroundEnum.CLASSIC]: { background: background1, color: '#1C427E' },
  [ExamCertificateBackgroundEnum.ENTERPRISE]: { background: background2, color: '#8C1C1C' },
  [ExamCertificateBackgroundEnum.TECHNOLOGY]: { background: background3, color: '#0F4C81' }
} // 底图与主题色

const containerRef = ref<HTMLElement>()
const { width } = useElementSize(containerRef)
const scale = computed(() => width.value / PAGE_WIDTH) // 预览与 PDF 的缩放比例
const theme = computed(
  () => THEMES[props.backgroundKey ?? ''] ?? THEMES[ExamCertificateBackgroundEnum.CLASSIC]
)
const elements = computed(() => ELEMENTS.filter((item) => props.texts[item.key]))

/** 文本元素的样式：文字底部对齐基线，超出最大宽度时按比例缩小 */
function getElementStyle(item: CertificateElement) {
  const fontSize = item.fontSize * scale.value
  const text = props.texts[item.key] ?? ''
  const textWidth = [...text].reduce((sum, char) => sum + (char.charCodeAt(0) > 255 ? 1 : 0.55), 0)
  const maxWidth = (item.maxWidth / 100) * width.value
  const ratio = Math.min(1, maxWidth / Math.max(textWidth * fontSize, 1))
  return {
    left: `${item.x}%`,
    top: `${item.y}%`,
    color: item.color ?? theme.value.color,
    fontSize: `${fontSize * ratio}px`,
    transform: `translate(${item.align === 'center' ? '-50%' : '0'}, -82%)`
  }
}
</script>

<template>
  <div ref="containerRef" class="certificate-view">
    <img :src="theme.background" alt="证书底图" class="block h-full w-full" />
    <!-- 印章在文字下层 -->
    <img v-if="sealUrl" :src="sealUrl" alt="印章" class="absolute left-[69.5%] top-[73%] w-[11%]" />
    <span
      v-for="item in elements"
      :key="item.key"
      class="absolute whitespace-pre leading-none"
      :style="getElementStyle(item)"
      v-text="texts[item.key]"
    ></span>
  </div>
</template>

<style lang="scss" scoped>
.certificate-view {
  position: relative;
  width: 100%;
  overflow: hidden;
  aspect-ratio: 297 / 210;
}
</style>
