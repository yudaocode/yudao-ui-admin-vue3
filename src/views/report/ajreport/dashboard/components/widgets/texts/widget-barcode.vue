<!--
 * 一维码：把一段文本画成 CODE128 条码，用宿主已安装的 JsBarcode 画成 SVG。
 * 数据同二维码：静态数据为一段文本；动态数据沿用文本组件的取数约定（chartType widget-text，字段用途「文本数字」），取第一行。
 * 条码按组件宽度铺满、条高随组件高度，文字和留白随之缩放（见 barcode.ts）。
 * 内容为空或有 CODE128 不支持的字符时清掉条码、显示提示，不报错
 !-->
<script lang="ts" setup>
import JsBarcode from 'jsbarcode'

import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { toQrcodeText } from './qrcode'
import { fitBarHeight, isCode128Text } from './barcode'

defineOptions({ name: 'WidgetBarcode' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, optionsStyle, styleObj, stopRefresh, loadDynamicData } =
  useWidget(props)

/** 先按这个条高画一次，量出文字、留白占的高度后再按组件高度画 */
const REF_BAR_HEIGHT = 100

const svgRef = ref<SVGSVGElement>()
const dynamicValue = ref<unknown>(null) // 动态数据最近一次取到的值；只在数据类型为动态数据时显示
const tip = ref('') // 不能画条码时的提示

/** 条码内容：按当前数据类型取静态文本或动态取数结果（字符串原样保留前导零），切到静态后动态回调写入的值不显示 */
const text = computed(() =>
  toQrcodeText(
    optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
  )
)

/** 传给 JsBarcode 的配置：线条颜色、条码底色、左右留白（扫码要求的静区；上下固定 4）、是否显示文字、文字大小 */
const barcodeOptions = computed(() => {
  const setup = optionsSetup.value
  const margin = Number(setup.margin)
  const fontSize = Number(setup.fontSize)
  return {
    format: 'CODE128',
    width: 2,
    margin: Number.isFinite(margin) ? Math.min(Math.max(Math.trunc(margin), 0), 50) : 20,
    marginTop: 4,
    marginBottom: 4,
    displayValue: setup.displayValue !== false,
    fontSize: fontSize > 0 ? fontSize : 20,
    lineColor: setup.lineColor || '#000000',
    background: setup.barcodeBackground || '#FFFFFF'
  }
})

/** 画条码：每次先清空，内容为空、不支持或 JsBarcode 判定无效时不留上一次的条码 */
function renderBarcode() {
  const svg = svgRef.value
  if (!svg) {
    return
  }
  svg.replaceChildren()
  if (!text.value) {
    tip.value = '暂无条码内容'
    return
  }
  if (!isCode128Text(text.value)) {
    tip.value = '含有不支持的字符，条码只支持英文、数字和常用符号'
    return
  }
  let valid = true
  const options = { ...barcodeOptions.value, valid: (result: boolean) => (valid = result) }
  JsBarcode(svg, text.value, { ...options, height: REF_BAR_HEIGHT })
  // 无效时 JsBarcode 只回调不画，上面已清空
  if (!valid) {
    tip.value = '无法生成条码'
    return
  }
  const height = fitBarHeight(
    Number(optionsStyle.value.width),
    Number(optionsStyle.value.height),
    parseFloat(svg.getAttribute('width') || ''),
    parseFloat(svg.getAttribute('height') || ''),
    REF_BAR_HEIGHT
  )
  JsBarcode(svg, text.value, { ...options, height })
  tip.value = ''
}

watch([text, barcodeOptions, () => optionsStyle.value.width, () => optionsStyle.value.height], () =>
  renderBarcode()
)

/** 数据解析：静态文本由 text 直接读配置；动态数据立即取一次，预览时按刷新时间定时取数 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType !== 'dynamicData') {
    return
  }
  // 切到动态、还没选数据集时没有值，显示空内容提示
  if (!data.dynamicData?.setCode) {
    dynamicValue.value = null
    return
  }
  // 文本取数结果为 [{ value }]（见 chartData.ts 的 textChartFn）；没有行、未映射字段时为空值
  loadDynamicData(data.dynamicData, Number(data.refreshTime) || 0, (res) => {
    dynamicValue.value = Array.isArray(res) && res.length > 0 ? res[0]?.value : null
  })
}

/** 只在数据配置变化时重新取数：设计器里拖动、缩放（坐标变化）不重复请求 */
watch(optionsData, () => setOptionsData(), { deep: true })

/** 初始化 */
onMounted(() => {
  renderBarcode()
  setOptionsData()
})
</script>

<template>
  <div class="flex items-center justify-center overflow-hidden" :style="styleObj">
    <svg v-show="!tip" ref="svgRef" class="block h-full w-full" />
    <span v-if="tip" class="px-8px text-center text-14px text-[#8a96a3]">{{ tip }}</span>
  </div>
</template>
