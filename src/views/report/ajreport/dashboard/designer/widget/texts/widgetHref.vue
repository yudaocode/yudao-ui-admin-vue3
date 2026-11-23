<!--
 * @Author: Devli
 * @Date: 2021-3-13 11:04:24
 * @Last Modified by:   qianlishi
 * @Last Modified time: 2022-3-14 14:04:24
 !-->
<template>
  <a :href="styleColor.linkAdress" :style="styleColor" :target="styleColor.jumpMode">{{
    styleColor.text
  }}</a>
</template>

<script lang="ts" setup>
// TODO @AI：优化代码；DONE：V2 改成 <script setup>，objToOne 直接用 support/widgetMixin.js 导出的纯函数；链接、跳转方式和样式不变
// TODO @AI：uncoss
import { objToOne } from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

defineOptions({ name: 'WidgetHref' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const transStyle = computed(() => objToOne(props.value))
const styleColor = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  color: transStyle.value.color || '#fff',
  'font-weight': transStyle.value.fontWeight || '600',
  text: transStyle.value.text || '超链接',
  'font-size': transStyle.value.fontSize + 'px' || '12px',
  'letter-spacing': transStyle.value.letterSpacing + 'em',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  display:
    transStyle.value.hideLayer == undefined
      ? 'block'
      : transStyle.value.hideLayer
        ? 'none'
        : 'block',
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px',
  linkAdress: transStyle.value.linkAdress,
  jumpMode: transStyle.value.jumpMode == 'other' ? '_blank' : '_self'
}))
</script>

<style scoped lang="scss">
a {
  width: 100%;
  height: 100%;
  overflow: hidden;
  /* 源有全局 a { text-decoration: none }，宿主没有 */
  text-decoration: none;
}
</style>
