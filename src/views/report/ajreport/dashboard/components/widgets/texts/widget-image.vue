<script lang="ts" setup>
import { createImageViewer } from '@/components/image-viewer'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'
import { toTrustedImageUrl } from './image-url'

defineOptions({ name: 'WidgetImage' })

const props = defineProps({
  value: Object,
  ispreview: Boolean
})
const {
  objToOne,
  optionsData,
  registerLinkageTarget,
  stopRefresh,
  startRefresh,
  queryEchartsData
} = useWidget(props, { setOptionsData })

// 样式只取配置（setup）和坐标（position），同原来展平后的取值；不含数据（data），数据集参数、字段名不会混进样式
const transStyle = computed(() =>
  objToOne({ setup: props.value!.setup, position: props.value!.position })
)

// ========== 图片地址：静态为「图片地址」配置；动态取数据集第一行映射字段的值 ==========
const dynamicValue = ref<unknown>() // 动态数据取回的地址（原值）
const dynamicFailed = ref(false) // 动态地址加载失败
const isDynamicData = computed(() => optionsData.value.dataType === 'dynamicData')
/** 生效的动态地址：只用可信地址（见 imageUrl.ts）；为空、不可信、加载失败时为空串 */
const dynamicUrl = computed(() =>
  isDynamicData.value && !dynamicFailed.value ? toTrustedImageUrl(dynamicValue.value) : ''
)
/** 显示的图片：动态地址可用时用它，否则退回「图片地址」配置的默认图（静态数据、旧大屏同原来） */
const imageUrl = computed(() => dynamicUrl.value || transStyle.value.imageAdress)
/** 动态地址加载失败：退回默认图；默认图本身失败时同原来，不处理 */
const handleImageError = () => {
  if (dynamicUrl.value) {
    dynamicFailed.value = true
  }
}

/**
 * 点击放大：配置开启（setup.clickZoom，默认关闭，旧大屏没有该项也按关闭）、有图片地址，且在预览（后台预览、匿名分享）中才生效；
 * 设计器里点击仍用于选中、拖动。放大用宿主的图片预览，点遮罩、关闭按钮或 Esc 关闭
 */
const zoomable = computed(
  () => props.ispreview && !asBackground.value && !!transStyle.value.clickZoom && !!imageUrl.value
)
/** 放大按钮的可访问名称：带上图层名称，同一大屏有多张图片时可区分 */
const zoomLabel = computed(() => '放大查看' + (transStyle.value.layerName || '图片'))
let closeViewer: (() => void) | undefined // 当前打开的放大预览，组件卸载（离开页面、定时刷新重建）时一并关闭
const handleZoom = () => {
  if (!zoomable.value) return
  closeViewer?.()
  closeViewer = createImageViewer({
    urlList: [imageUrl.value],
    hideOnClickModal: true,
    zIndex: 9999
  })
}

/** 卸载 */
onBeforeUnmount(() => closeViewer?.())

/**
 * 作为大屏背景（setup.asBackground，默认关闭）：预览、匿名分享里铺满画布，z-index -1 垫在其他组件下面。
 * 画布（查看器的缩放层）有 transform，是自己的层叠上下文和定位参照：-1 层画在画布背景之上、其他组件之下，
 * 宽高 100% 即大屏设计尺寸。设计器里同普通图片，按坐标显示
 */
const asBackground = computed(() => props.ispreview && !!transStyle.value.asBackground)
const backgroundStyle = {
  left: '0',
  top: '0',
  right: 'auto',
  width: '100%',
  height: '100%',
  zIndex: -1
}

const styleColor = computed(() => ({
  ...baseStyle.value,
  ...(asBackground.value ? backgroundStyle : {})
}))
const baseStyle = computed(() => ({
  position: (props.ispreview ? 'absolute' : 'static') as 'absolute' | 'static',
  background: transStyle.value.background,
  'text-align': transStyle.value.textAlign,
  width: transStyle.value.width + 'px',
  height: transStyle.value.height + 'px',
  left: transStyle.value.left + 'px',
  top: transStyle.value.top + 'px',
  right: transStyle.value.right + 'px'
}))
const imgStyle = computed(() => ({
  'border-radius': transStyle.value.borderRadius + 'px',
  opacity: transStyle.value.transparency / 100,
  animation: transStyle.value.startRotate
    ? 'ajreport-turn ' + (101 - transStyle.value.rotationSpeed) / 10 + 's linear infinite'
    : 'none'
}))

// 联动收到的取数参数，只保存在本组件运行时（同文本组件）：不写回 props，之后定时刷新继续叠加
const linkageContextData: Record<string, any> = {}

/** 取数参数：配置的 dynamicData，contextData 叠加联动收到的值（只覆盖已有的键）；没有选数据集时为 undefined，不取数 */
const getDynamicData = () => {
  const dynamicData = optionsData.value.dynamicData
  if (!dynamicData?.setCode) return undefined
  const contextData = { ...dynamicData.contextData }
  Object.keys(linkageContextData).forEach((key) => {
    if (key in contextData) {
      contextData[key] = linkageContextData[key]
    }
  })
  return { ...dynamicData, contextData }
}

// 最近一次取数的请求对象：换数据集、取消绑定、切到静态、联动改参数或新的定时刷新后，之前的结果都丢弃
let latestRequest: object | undefined

/** 取一次动态地址：返回时不是最近一次请求就丢弃 */
const fetchData = (params: NonNullable<ReturnType<typeof getDynamicData>>) => {
  const request = {}
  latestRequest = request
  queryEchartsData(params).then((res: any) => {
    if (latestRequest !== request) return
    // 映射的是标量字段（同文本组件），取第一行；没有行时为空，显示默认图
    dynamicValue.value = res && res.length ? res[0].value : undefined
    dynamicFailed.value = false
  })
}

/** 取数；也是联动目标收到消息时的处理。静态数据不取数 */
function setOptionsData(e?, paramsConfig?) {
  stopRefresh()
  latestRequest = undefined // 之前发出的取数一律作废
  if (e && paramsConfig) {
    paramsConfig.forEach((conf) => {
      if (conf.targetKey) {
        linkageContextData[conf.targetKey] = e[conf.originKey]
      }
    })
  }
  // 静态数据、没有选数据集时不取数，显示默认图
  const params = isDynamicData.value ? getDynamicData() : undefined
  if (!params) {
    dynamicValue.value = undefined
    return
  }
  fetchData(params)
  // 预览时按刷新时间定时取数（设计器里只取一次），同 useWidget.loadDynamicData
  if (props.ispreview) {
    startRefresh(() => fetchData(params), optionsData.value.refreshTime)
  }
}

/** 只在数据配置变化时重新取数；样式（旋转、透明度等）变化不取数 */
watch(
  () => props.value!.data,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(() => {
  registerLinkageTarget() // 联动-目标组件逻辑
  setOptionsData()
})
</script>

<template>
  <div class="wh-full overflow-hidden" :style="styleColor" :data-background="asBackground || null">
    <!-- 可放大时包一层原生按钮：可 Tab 聚焦，Enter、Space 打开，读屏读出按钮名称；其余情况与原来一样只有图片 -->
    <button
      v-if="zoomable"
      type="button"
      class="block wh-full cursor-zoom-in border-0 bg-transparent p-0"
      :aria-label="zoomLabel"
      :title="zoomLabel"
      @click="handleZoom"
    >
      <img
        class="wh-full"
        :class="transStyle.startRotate ? 'startImg' : ''"
        :style="imgStyle"
        :src="imageUrl"
        alt=""
        @error="handleImageError"
      />
    </button>
    <img
      v-else
      class="wh-full"
      :class="transStyle.startRotate ? 'startImg' : ''"
      :style="imgStyle"
      :src="imageUrl"
      alt=""
      @error="handleImageError"
    />
  </div>
</template>

<style scoped lang="scss">
.startImg {
  animation: ajreport-turn 1s linear infinite;
}
</style>

<!-- keyframes 不能 scoped（inline style 引用其名称），使用带前缀的唯一名称避免污染宿主 -->
<style lang="scss">
@keyframes ajreport-turn {
  from {
    transform: rotate(0deg);
  }

  to {
    transform: rotate(360deg);
  }
}
</style>
