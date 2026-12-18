<script lang="ts" setup>
import { isNumber } from '@/utils'

// 关闭自动透传：attrs 只经模板中的 getBindValue() 转发一次，避免透传在显式 align-center 之后再次合并原始值
defineOptions({ name: 'Dialog', inheritAttrs: false })

const { t } = useI18n()
const slots = useSlots()
const emits = defineEmits<{
  'update:modelValue': [value: boolean]
}>()

const props = withDefaults(
  defineProps<{
    modelValue?: boolean
    title?: string
    fullscreen?: boolean
    defaultFullscreen?: boolean
    width?: string | number // 不设默认值，由 ElDialog 取 Element Plus 默认 50%
    scroll?: boolean // 是否开启滚动条。如果是的话，按照 maxHeight 设置最大高度
    maxHeight?: string | number
    loading?: boolean
    closeOnClickModal?: boolean // 点击遮罩是否关闭；声明为 prop 由 Vue 归一化写法，未传与 undefined 取 false
  }>(),
  {
    modelValue: false,
    title: 'Dialog',
    fullscreen: true,
    defaultFullscreen: false,
    scroll: false,
    maxHeight: '400px',
    loading: false,
    closeOnClickModal: false
  }
)

const attrs = useAttrs()

/**
 * 转发给 ElDialog 的 attrs + props，剔除本组件自用属性与 align-center 原始值（由 alignCenter 单独传）
 *
 * 渲染时调用而不用 computed：attrs 起初为空时整体展开不会建立依赖
 */
const getBindValue = () => {
  const delArr: string[] = [
    'fullscreen',
    'defaultFullscreen',
    'title',
    'maxHeight',
    'loading',
    'closeOnClickModal',
    'alignCenter',
    'align-center'
  ]
  const obj = { ...attrs, ...props }
  for (const key in obj) {
    if (delArr.indexOf(key) !== -1) {
      delete obj[key]
    }
  }
  return obj
}

const alignCenter = computed(() => {
  // 调用方传了 align-center（含 false）时照用，值为 undefined 视为未传
  const explicit = attrs.alignCenter !== undefined ? attrs.alignCenter : attrs['align-center']
  if (explicit !== undefined) {
    return explicit as boolean
  }
  // 传了 top 时交回 ElDialog 默认
  return attrs.top !== undefined ? undefined : true
}) // 默认用 ElDialog 自带 align-center 垂直居中，不改全局遮罩样式

const isFullscreen = ref(props.defaultFullscreen)

watch(
  () => props.modelValue,
  (visible) => {
    if (visible) {
      isFullscreen.value = props.defaultFullscreen
    }
  }
)

/** 切换全屏 */
const toggleFull = () => {
  isFullscreen.value = !unref(isFullscreen)
}

const dialogHeight = ref(isNumber(props.maxHeight) ? `${props.maxHeight}px` : props.maxHeight)

watch(
  () => isFullscreen.value,
  async (val: boolean) => {
    await nextTick()
    if (val) {
      const windowHeight = document.documentElement.offsetHeight
      dialogHeight.value = `${windowHeight - 55 - 60 - (slots.footer ? 63 : 0)}px`
    } else {
      dialogHeight.value = isNumber(props.maxHeight) ? `${props.maxHeight}px` : props.maxHeight
    }
  },
  {
    immediate: true
  }
)

/** maxHeight 变化时同步高度；全屏时保持全屏高度，退出全屏时由上方 watch 取最新 maxHeight */
watch(
  () => props.maxHeight,
  (val) => {
    if (unref(isFullscreen)) {
      return
    }
    dialogHeight.value = isNumber(val) ? `${val}px` : val
  }
)

const dialogStyle = computed(() => {
  return {
    height: unref(dialogHeight)
  }
})

const closing = ref(false) // 关闭动画进行中，期间屏蔽底部按钮点击

/** 关闭弹窗 */
function closeHandler() {
  emits('update:modelValue', false)
  closing.value = true
}

/** 关闭动画结束 */
function closedHandler() {
  closing.value = false
}
</script>

<template>
  <!-- 顺序即合并优先级：v-bind 之前是可被调用方 attrs 覆盖的默认值（与原自动透传后合并的效果一致），之后是组件自身决定的值 -->
  <ElDialog
    destroy-on-close
    lock-scroll
    draggable
    :show-close="false"
    v-bind="getBindValue()"
    :align-center="alignCenter"
    :close-on-click-modal="closeOnClickModal"
    :fullscreen="isFullscreen"
    :width="width"
    class="com-dialog"
    @close="closeHandler"
    @closed="closedHandler"
  >
    <template #header="{ close }">
      <div class="relative h-54px flex items-center justify-between pl-15px pr-15px">
        <slot name="title">
          {{ title }}
        </slot>
        <div
          class="absolute right-15px top-[50%] h-54px flex translate-y-[-50%] items-center justify-between"
        >
          <!-- 原生 button，可键盘聚焦并带可访问名称（与布局工具栏一致） -->
          <button
            v-if="fullscreen"
            :aria-label="t(isFullscreen ? 'layout.exitFullscreen' : 'layout.enterFullscreen')"
            :aria-pressed="isFullscreen"
            class="mr-10px inline-flex cursor-pointer items-center border-0 bg-transparent p-0 text-inherit [font:inherit]"
            type="button"
            @click="toggleFull"
          >
            <Icon
              class="is-hover cursor-pointer"
              :icon="
                isFullscreen ? 'radix-icons:exit-full-screen' : 'radix-icons:enter-full-screen'
              "
              color="var(--el-color-info)"
              hover-color="var(--el-color-primary)"
            />
          </button>
          <button
            :aria-label="t('common.close')"
            class="inline-flex cursor-pointer items-center border-0 bg-transparent p-0 text-inherit [font:inherit]"
            type="button"
            @click.stop="close"
          >
            <Icon
              class="is-hover cursor-pointer"
              icon="ep:close"
              hover-color="var(--el-color-primary)"
              color="var(--el-color-info)"
            />
          </button>
        </div>
      </div>
    </template>

    <div v-loading="loading" :style="loading ? { minHeight: '120px' } : undefined">
      <template v-if="!loading">
        <ElScrollbar v-if="scroll" :style="dialogStyle">
          <slot></slot>
        </ElScrollbar>
        <slot v-else></slot>
      </template>
    </div>
    <template v-if="slots.footer" #footer>
      <div :style="{ 'pointer-events': closing ? 'none' : 'auto' }">
        <slot name="footer"></slot>
      </div>
    </template>
  </ElDialog>
</template>

<style lang="scss">
.com-dialog {
  .#{$elNamespace}-overlay-dialog {
    display: flex;
    justify-content: center;
    align-items: center;
  }

  .#{$elNamespace}-dialog {
    margin: 0 !important;

    &__header {
      height: 54px;
      padding: 0;
      margin-right: 0 !important;
      border-bottom: 1px solid var(--el-border-color);
    }

    &__body {
      padding: 15px !important;
    }

    &__footer {
      border-top: 1px solid var(--el-border-color);
    }

    &__headerbtn {
      top: 0;
    }
  }
}
</style>
