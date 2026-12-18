<script lang="ts" setup>
import { Icon as IconifyIcon } from '@iconify/vue'

import { useDesign } from '@/hooks/web/useDesign'
import { isIconAvailable, isOfflineIcon, warnUnavailableIcon } from '@/plugins/svg-icon'
import { isNumber, isString } from '@/utils'

defineOptions({ name: 'Icon' })

const { getPrefixCls } = useDesign()

const prefixCls = getPrefixCls('icon')

const props = withDefaults(
  defineProps<{
    icon?: string // 图标名，如 ep:close、svg-icon:xxx
    color?: string
    size?: number | string // 数字按 px，也可传 '1.5em'、'2rem'、'var(--x)' 等 CSS 尺寸
    svgClass?: string
    hoverColor?: string // 悬停颜色，仅传值时生效
  }>(),
  {
    size: 16,
    svgClass: ''
  }
)

const ICON_PREFIX = 'vi-' // 上游图标名前缀（如 vi-ep:close），解析时去掉一次，等同 ep:close

const isLocal = computed(() => props.icon?.startsWith('svg-icon:'))

const iconName = computed(() => {
  const { icon } = props
  if (typeof icon !== 'string' || !icon.startsWith(ICON_PREFIX)) {
    return icon
  }
  const name = icon.slice(ICON_PREFIX.length)
  return name.includes(':') ? name : icon
}) // 仅 vi- 开头且去掉后仍为「集合:图标」时去前缀，其它名称原样使用

const symbolId = computed(() => {
  // isLocal 为 true 时 icon 必为字符串，可选链只用于类型收窄，不改变结果
  return unref(isLocal) ? `#icon-${props.icon?.split('svg-icon:')[1]}` : unref(iconName)
})

const isUnavailable = computed(
  () => !!props.icon && isOfflineIcon && !unref(isLocal) && !isIconAvailable(unref(symbolId))
) // 离线模式下未注册的图标：渲染同尺寸占位，不请求 Iconify API；空 icon 不告警

watchEffect(() => {
  if (unref(isUnavailable)) {
    warnUnavailableIcon(unref(symbolId))
  }
})

const getInnerSize = computed(() => {
  const { size } = props
  const numeric = isNumber(size) || (isString(size) && size.trim() !== '' && !isNaN(Number(size)))
  // 其它单位已由外层 ElIcon 设置，子图标用 1em 继承，避免 em 叠乘
  return numeric ? `${size}px` : '1em'
}) // 子图标字号：数字（含数字字符串）按 px

const getSvgClass = computed(() => {
  const { svgClass } = props
  return `iconify ${svgClass}`
})

const getHoverClass = computed(() => (props.hoverColor ? `${prefixCls}--hover` : ''))

const getHoverStyle = computed(() => {
  return props.hoverColor ? { '--icon-hover-color': props.hoverColor } : undefined
})
</script>

<template>
  <!-- 未传或空 icon 时不渲染，不再留下同尺寸空白 -->
  <ElIcon
    v-if="icon"
    :class="[prefixCls, getHoverClass]"
    :color="color"
    :size="size"
    :style="getHoverStyle"
  >
    <svg v-if="isLocal" :class="getSvgClass">
      <use :xlink:href="symbolId" />
    </svg>

    <span
      v-else-if="isUnavailable"
      :class="[getSvgClass, 'inline-block h-1em w-1em']"
      :style="{ fontSize: getInnerSize }"
      aria-hidden="true"
    ></span>

    <!-- 未传 icon 时与原先一样原样传入 undefined；类型断言只为满足 IconifyIcon 的必填声明，不改变运行时值 -->
    <IconifyIcon
      v-else
      :icon="symbolId as string"
      :class="getSvgClass"
      :style="{ fontSize: getInnerSize, color }"
    />
  </ElIcon>
</template>

<style lang="scss">
$prefix-cls: #{$namespace}-icon;

// IconifyIcon 的 color 为内联样式，需要 !important 覆盖
.#{$prefix-cls}--hover:hover {
  color: var(--icon-hover-color) !important;

  svg {
    color: var(--icon-hover-color) !important;
  }
}
</style>
