<!--
 * 数字翻牌器：显示一个数值，数值变化时变化的那几位做一次翻牌动画（CSS 3D 旋转，首次显示不翻）。
 * 参考竞品 DataReport 的 FlipNumber（数值变化触发翻牌，千分位和前后缀），按 AJ 现有组件结构自行实现：
 * 静态数据为一个数值；动态数据沿用文本组件的取数约定（chartType widget-text，字段用途「文本数字」），取第一行。
 * 格式化见 flipNumber.ts：支持小数位数、千分位、前后缀；空值、非数字显示 --
 !-->
<script lang="ts" setup>
import { useWidget } from '@/views/report/ajreport/dashboard/components/core/widgets/use-widget'

import { FLIP_NUMBER_EMPTY, formatFlipNumber, toFlipDecimals } from './flip-number'

defineOptions({ name: 'WidgetFlipNumber' })

const props = defineProps<{
  value?: Record<string, any>
  ispreview?: boolean
}>()
const { optionsSetup, optionsData, styleObj, stopRefresh, loadDynamicData } = useWidget(props)

const ALIGN_MAP: Record<string, string> = {
  left: 'flex-start',
  center: 'center',
  right: 'flex-end'
}

const dynamicValue = ref<unknown>(null) // 动态数据最近一次取到的值；只在数据类型为动态数据时显示

/** 当前显示的原始值（未格式化）：按当前数据类型取静态数值或动态取数结果，切到静态后动态回调写入的值不显示 */
const displayValue = computed(() =>
  optionsData.value.dataType === 'dynamicData' ? dynamicValue.value : optionsData.value.staticData
)

/** 格式化后的数值文本（不含前后缀） */
const text = computed(() =>
  formatFlipNumber(displayValue.value, {
    decimals: toFlipDecimals(optionsSetup.value.decimals),
    thousands: optionsSetup.value.thousands !== false
  })
)

/** 拆成单个字符，数字放进翻牌，负号、逗号、小数点不加牌 */
const chars = computed(() => text.value.split(''))

const prefix = computed(() => optionsSetup.value.prefix || '') // 前缀
const suffix = computed(() => optionsSetup.value.suffix || '') // 后缀
/** 给辅助技术读的完整数值：前缀 + 数值 + 后缀 */
const accessibleText = computed(() => prefix.value + text.value + suffix.value)

const isDigit = (char: string) => char >= '0' && char <= '9'

/**
 * 本次要翻牌的位置（从右往左的位置，同 v-for 的 key）。在渲染前（watch 默认 pre）按新旧文本算出，其余位置的 Transition 关掉 CSS、直接替换：
 * 只在上一次已显示有效数值、本次数值有变化时，对新旧都是数字且不同的位翻牌；首个有效值、空值占位、负号逗号等符号不翻
 */
const flipKeys = ref(new Set<number>())
watch([displayValue, text], ([value, next], [prevValue, prev]) => {
  const keys = new Set<number>()
  if (prev !== FLIP_NUMBER_EMPTY && next !== FLIP_NUMBER_EMPTY && value !== prevValue) {
    for (let key = 1; key <= next.length; key++) {
      const nextChar = next[next.length - key]
      const prevChar = prev[prev.length - key]
      if (
        prevChar !== undefined &&
        nextChar !== prevChar &&
        isDigit(nextChar) &&
        isDigit(prevChar)
      ) {
        keys.add(key)
      }
    }
  }
  flipKeys.value = keys
})

/** 外层：useWidget 的容器样式（预览时绝对定位），再加字号、颜色、对齐 */
const boxStyle = computed(() => {
  const setup = optionsSetup.value
  return {
    ...styleObj.value,
    color: setup.color,
    fontSize: (Number(setup.fontSize) || 48) + 'px',
    fontWeight: setup.fontWeight,
    justifyContent: ALIGN_MAP[setup.textAlign] || 'center'
  }
})

const cardStyle = computed(() => ({ background: optionsSetup.value.cardBackground })) // 每张牌的背景

/** 数据解析：静态数值由 displayValue 直接读配置；动态数据立即取一次，预览时按刷新时间定时取数 */
function setOptionsData() {
  stopRefresh()
  const data = optionsData.value
  if (data.dataType !== 'dynamicData') {
    return
  }
  // 切到动态、还没选数据集时没有值，显示空值占位
  if (!data.dynamicData?.setCode) {
    dynamicValue.value = null
    return
  }
  // 文本取数结果为 [{ value }]（见 chartData.ts 的 textChartFn）；没有行、未映射字段时为空值
  loadDynamicData(data.dynamicData, Number(data.refreshTime) || 0, (res) => {
    dynamicValue.value = Array.isArray(res) && res.length > 0 ? res[0]?.value : null
  })
}

watch(
  () => props.value,
  () => setOptionsData(),
  { deep: true }
)

/** 初始化 */
onMounted(setOptionsData)
</script>

<template>
  <div class="flip-number" :style="boxStyle">
    <!-- 辅助技术只读这一份完整数值；下面的前后缀、翻牌是装饰 -->
    <span class="flip-number__sr">{{ accessibleText }}</span>
    <span v-if="prefix" class="flip-number__affix" aria-hidden="true">{{ prefix }}</span>
    <!-- 按从右往左的位置作 key：位数变化时个位、十位……仍对应同一张牌，只翻变了的位 -->
    <span
      v-for="(char, index) in chars"
      :key="chars.length - index"
      :class="isDigit(char) ? 'flip-number__card' : 'flip-number__symbol'"
      :style="isDigit(char) ? cardStyle : undefined"
      aria-hidden="true"
    >
      <Transition name="flip-number" :css="flipKeys.has(chars.length - index)">
        <span :key="char" class="flip-number__char">{{ char }}</span>
      </Transition>
    </span>
    <span v-if="suffix" class="flip-number__affix" aria-hidden="true">{{ suffix }}</span>
  </div>
</template>

<style scoped lang="scss">
.flip-number {
  display: flex;
  align-items: center;
  gap: 0.05em;
  width: 100%;
  height: 100%;
  overflow: hidden;
  line-height: 1.2;
  white-space: nowrap;
  font-variant-numeric: tabular-nums;
  box-sizing: border-box;
}

.flip-number__affix {
  font-size: 0.6em;
}

// 只给辅助技术读，不占位、不可见
.flip-number__sr {
  position: absolute;
  width: 1px;
  height: 1px;
  margin: -1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.flip-number__card,
.flip-number__symbol {
  position: relative;
  display: inline-flex;
  justify-content: center;
  perspective: 4em;
}

// 牌宽按数字字宽收紧：默认 48px、520px 宽时 1,234,567.89元 约 400px，留有余量
.flip-number__card {
  min-width: 0.7em;
  padding: 0.04em 0.06em;
  border-radius: 0.1em;
  box-shadow: inset 0 -1px 0 rgb(0 0 0 / 35%);
}

.flip-number__char {
  display: inline-block;
  backface-visibility: hidden;
}

// 翻牌：旧值向上翻走、新值从下方翻入；旧值离开期间绝对定位叠在新值上，牌宽不跳
.flip-number-enter-active,
.flip-number-leave-active {
  transition:
    transform 0.45s ease,
    opacity 0.45s ease;
}

.flip-number-leave-active {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
}

.flip-number-enter-from {
  opacity: 0;
  transform: rotateX(-90deg);
}

.flip-number-leave-to {
  opacity: 0;
  transform: rotateX(90deg);
}

@media (prefers-reduced-motion: reduce) {
  .flip-number-enter-active,
  .flip-number-leave-active {
    transition: none;
  }
}
</style>
