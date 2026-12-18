<script lang="ts" setup>
import { useId } from 'vue'

import { isNumber } from '@/utils'
import { useDesign } from '@/hooks/web/useDesign'

import Dialog from './dialog.vue'
import { useResize } from './use-resize'

/**
 * 可拖拽边缘调整宽高的对话框
 *
 * 基于本地 Dialog，标题、全屏、底部按钮、loading 等属性与插槽原样透传；内容区固定开启滚动，
 * 拖拽调整的是 Dialog 的 width 与 maxHeight。不替换、不修改原 Dialog
 */
defineOptions({ name: 'ResizeDialog', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    width?: string | number // 初始宽度；默认 40%，不随 Dialog 回落 50%
    maxHeight?: string | number // 内容区初始高度
    initWidth?: number // 初始宽度（px），设置时优先于 width
    initHeight?: number // 内容区初始高度（px），设置时优先于 maxHeight
    minResizeWidth?: number // 拖拽最小宽度（px）
    minResizeHeight?: number // 拖拽最小内容高度（px）
  }>(),
  {
    modelValue: false,
    width: '40%',
    maxHeight: '400px',
    minResizeWidth: 300,
    minResizeHeight: 100
  }
)

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const { getPrefixCls, variables } = useDesign()
const prefixCls = getPrefixCls('resize-dialog')

const ownerClass = `${prefixCls}--${useId()}` // 实例标记类名：Dialog 经 Teleport 渲染到 body，按它定位自己的 .el-dialog

/** 数字按 px 补单位 */
const toSize = (value: string | number) => (isNumber(value) ? `${value}px` : value)

const currentWidth = ref<string | number>(props.initWidth ?? props.width)
const currentHeight = ref<string>(toSize(props.initHeight ?? props.maxHeight))

watch(
  () => [props.initWidth, props.width],
  () => {
    currentWidth.value = props.initWidth ?? props.width
  }
)
watch(
  () => [props.initHeight, props.maxHeight],
  () => {
    currentHeight.value = toSize(props.initHeight ?? props.maxHeight)
  }
)

const { attach, detach } = useResize({
  minWidth: () => props.minResizeWidth,
  minHeight: () => props.minResizeHeight,
  onWidthChange: (width) => {
    currentWidth.value = `${width}px`
  },
  onHeightChange: (height) => {
    currentHeight.value = `${height}px`
  }
})

/** 定位本实例的 .el-dialog；标记类名通常落在 .el-dialog 上，兼容落在其外层或内层 */
const getDialogEl = () => {
  const owner = document.querySelector<HTMLElement>(`.${ownerClass}`)
  if (!owner) {
    return null
  }
  const dialogCls = `${variables.elNamespace}-dialog`
  if (owner.classList.contains(dialogCls)) {
    return owner
  }
  return (
    owner.querySelector<HTMLElement>(`.${dialogCls}`) ?? owner.closest<HTMLElement>(`.${dialogCls}`)
  )
}

let isUnmounted = false

/** 绑定拖拽监听；重复打开时 attach 会先清理上一次的监听 */
const handleOpened = () => {
  if (isUnmounted || !props.modelValue) {
    return
  }
  const dialogEl = getDialogEl()
  if (dialogEl) {
    attach(dialogEl)
  }
}

/** 同步 v-model */
const handleUpdate = (value: boolean) => {
  emit('update:modelValue', value)
}

/** 打开时尽早绑定（打开动画结束的 opened 事件会再次确认）；关闭、卸载时立即清理监听 */
watch(
  () => props.modelValue,
  async (visible) => {
    if (!visible) {
      detach()
      return
    }
    await nextTick()
    handleOpened()
  },
  { immediate: true }
)

/** 卸载 */
onBeforeUnmount(() => {
  isUnmounted = true
  detach()
})
</script>

<template>
  <Dialog
    v-bind="$attrs"
    :class="ownerClass"
    :model-value="modelValue"
    :width="currentWidth"
    :max-height="currentHeight"
    scroll
    @update:model-value="handleUpdate"
    @opened="handleOpened"
    @closed="detach"
  >
    <template v-for="(_, name) in $slots" #[name]="slotProps">
      <slot :name="name" v-bind="slotProps || {}"></slot>
    </template>
  </Dialog>
</template>
