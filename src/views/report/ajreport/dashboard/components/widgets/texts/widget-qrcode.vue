<!--
 * 二维码：把一段文本或链接画成二维码，复用宿主的 Qrcode 组件（components/Qrcode）。
 * 静态数据为一段文本；动态数据沿用文本组件的取数约定（chartType widget-text，字段用途「文本数字」），取第一行。
 * 二维码按组件宽、高中较小的一边画成正方形并居中；颜色换算见 qrcode.ts。内容为空、过长或颜色无效时显示提示，不报错
 !-->
<script lang="ts" setup>
import type { QRCodeErrorCorrectionLevel } from 'qrcode'
import { Qrcode } from '@/components/qrcode'
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { toQrcodeColor, toQrcodeText } from './qrcode'

defineOptions({ name: 'WidgetQrcode' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, optionsStyle, styleObj, stopRefresh, loadDynamicData } =
  useWidget(props)

const ERROR_LEVELS: QRCodeErrorCorrectionLevel[] = ['L', 'M', 'Q', 'H'] // 容错级别：auto 时由宿主 Qrcode 按内容长度自动选择

const dynamicValue = ref<unknown>(null) // 动态数据最近一次取到的值；只在数据类型为动态数据时显示
const failed = ref(false) // 生成失败（内容超出二维码容量、颜色无效等）

/** 二维码内容：按当前数据类型取静态文本或动态取数结果，切到静态后动态回调写入的值不显示 */
const text = computed(() =>
  toQrcodeText(
    optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
  )
)

/** 二维码边长：组件宽、高中较小的一边，至少 16 */
const size = computed(() =>
  Math.max(
    Math.floor(
      Math.min(Number(optionsStyle.value.width) || 0, Number(optionsStyle.value.height) || 0)
    ),
    16
  )
)

/** 传给 qrcode 库的配置：前景色、底色、留白（模块数）、容错级别 */
const qrOptions = computed(() => {
  const setup = optionsSetup.value
  const margin = Number(setup.margin)
  const level = ERROR_LEVELS.find((item) => item === setup.errorLevel)
  return {
    margin: Number.isFinite(margin) ? Math.min(Math.max(Math.trunc(margin), 0), 10) : 1,
    color: {
      dark: toQrcodeColor(setup.foreground, '#000000ff'),
      light: toQrcodeColor(setup.qrBackground, '#ffffffff')
    },
    ...(level ? { errorCorrectionLevel: level } : {})
  }
})

/** 内容、配置变化后重新尝试生成 */
watch([text, qrOptions], () => {
  failed.value = false
})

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
onMounted(setOptionsData)
</script>

<template>
  <div class="flex items-center justify-center overflow-hidden" :style="styleObj">
    <Qrcode
      v-if="text && !failed"
      :text="text"
      :width="size"
      :options="qrOptions"
      @error="failed = true"
    />
    <span v-else class="px-8px text-center text-14px text-[#8a96a3]">
      {{ failed ? '内容过长或配置无效，无法生成二维码' : '暂无二维码内容' }}
    </span>
  </div>
</template>
