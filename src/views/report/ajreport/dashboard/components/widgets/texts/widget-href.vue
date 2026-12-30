<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<script lang="ts" setup>
import { objToOne } from '@/views/report/ajreport/dashboard/components/core/data/widget-data'

import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetHref' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()

const FLEX_ALIGN = {
  left: 'flex-start',
  top: 'flex-start',
  center: 'center',
  right: 'flex-end',
  bottom: 'flex-end'
} // 水平、垂直对齐对应的 flex 取值

const transStyle = computed(() => objToOne(props.value))
const iconUrl = computed(() => toTrustedImageUrl(transStyle.value.iconUrl)) // 图标地址：只用 http、https 或本站路径（见 image-url.ts），没配置或不可信时不显示图标
const iconAfterText = computed(() => ['right', 'bottom'].includes(transStyle.value.iconPosition)) // 图标在文字后面（setup.iconPosition 为右、下），即原帖的右左、下上：用 order 排到文字后面
/**
 * 按 flex 排列图标和文字：有图标，或垂直对齐不是顶部（setup.verticalAlign）时。
 * 图标在左右时横排、在上下时竖排；不用 row-reverse、column-reverse，否则 flex-start、flex-end 会反过来，
 * 对齐方式不再是实际的左、右、上、下。没有图标、垂直对齐为顶部（含旧大屏）时同原来按块显示、文字在顶部
 */
const layout = computed(() => {
  const verticalAlign = transStyle.value.verticalAlign || 'top'
  if (!iconUrl.value && verticalAlign === 'top') {
    return undefined
  }
  const isRow = !['top', 'bottom'].includes(transStyle.value.iconPosition)
  const horizontal = FLEX_ALIGN[transStyle.value.textAlign] || 'flex-start'
  const vertical = FLEX_ALIGN[verticalAlign] || 'flex-start'
  return {
    'flex-direction': (isRow ? 'row' : 'column') as 'row' | 'column',
    'justify-content': isRow ? horizontal : vertical,
    'align-items': isRow ? vertical : horizontal,
    gap: iconUrl.value ? '6px' : undefined
  }
})
const iconStyle = computed(() => {
  const size = Number(transStyle.value.iconSize) > 0 ? Number(transStyle.value.iconSize) : 24
  return {
    width: size + 'px',
    height: size + 'px',
    order: iconAfterText.value ? 1 : 0
  }
})
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color || '#fff',
  'font-weight': transStyle.value.fontWeight || '600',
  text: transStyle.value.text || '超链接',
  'font-size': transStyle.value.fontSize + 'px' || '12px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  display: transStyle.value.hideLayer ? 'none' : layout.value ? 'flex' : 'block',
  ...layout.value,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  linkAdress: transStyle.value.linkAdress,
  jumpMode: transStyle.value.jumpMode == 'other' ? '_blank' : '_self'
}))
</script>

<template>
  <!-- 图标和文字都在链接内，点哪个都跳转 -->
  <a
    class="wh-full overflow-hidden no-underline"
    :href="styleColor.linkAdress"
    :style="styleColor"
    :target="styleColor.jumpMode"
  >
    <img v-if="iconUrl" class="shrink-0 object-contain" :src="iconUrl" :style="iconStyle" alt="" />
    <span>{{ styleColor.text }}</span>
  </a>
</template>
