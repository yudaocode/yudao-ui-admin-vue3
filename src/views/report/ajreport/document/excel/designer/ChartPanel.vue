<!--
 * Excel 设计器右侧的图表设置（上游跟进 AF.24）：原图表插件的设置面板换引擎后重做。
 * 常用项做成表单（类型、数据区域、标题行列、转置、系列顺序、标题、图例、提示、坐标轴）；
 * 其余设置项（各项的字体、位置偏移、坐标轴刻度与网格、系列样式等）在「高级设置」里按原结构编辑，能力不减。
 * 图表设置的结构不变（见 components/excelChart.ts），本面板只改其中的值，每次修改把完整的新设置交给设计器。
 !-->
<template>
  <el-form :model="form" label-width="78px" class="aj-excel-chart-panel">
    <el-form-item label="图表类型">
      <el-select :model-value="options.chartAllType" class="!w-full" @change="changeType">
        <el-option-group
          v-for="group in AJ_EXCEL_CHART_TYPES"
          :key="group.type"
          :label="group.name"
        >
          <el-option
            v-for="item in group.styles"
            :key="item.style"
            :label="item.name"
            :value="`echarts|${group.type}|${item.style}`"
          />
        </el-option-group>
      </el-select>
    </el-form-item>
    <el-form-item label="数据区域">
      <el-input :model-value="options.rangeTxt" readonly />
      <el-tooltip content="把表格里当前选中的区域设为数据区域" placement="top">
        <el-button class="mt-6px" size="small" @click="emit('use-selection')">取当前选区</el-button>
      </el-tooltip>
    </el-form-item>
    <!-- 导入的显式系列（seriesRefs）：系列名、分类按各系列的引用，标题行列与方向固定 -->
    <template v-if="!options.seriesRefs">
      <el-form-item label="标题行">
        <el-switch
          :model-value="!!options.rangeRowCheck?.exits"
          @change="(value) => changeTitle('rangeRowCheck', !!value)"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">首行是系列名</span>
      </el-form-item>
      <el-form-item label="标题列">
        <el-switch
          :model-value="!!options.rangeColCheck?.exits"
          @change="(value) => changeTitle('rangeColCheck', !!value)"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">首列是分类名</span>
      </el-form-item>
      <el-form-item label="转置">
        <el-switch
          :model-value="!!options.rangeConfigCheck"
          @change="(value) => update({ rangeConfigCheck: !!value })"
        />
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">按行出系列</span>
      </el-form-item>
    </template>
    <el-form-item v-if="seriesNames.length > 1" label="系列顺序">
      <div class="w-full">
        <div
          v-for="(name, position) in seriesNames"
          :key="position"
          class="flex items-center leading-26px"
        >
          <span class="min-w-0 flex-auto truncate">{{ name }}</span>
          <el-button link :disabled="position === 0" @click="moveSeries(position, -1)">
            <Icon icon="ep:top" />
          </el-button>
          <el-button
            link
            :disabled="position === seriesNames.length - 1"
            @click="moveSeries(position, 1)"
          >
            <Icon icon="ep:bottom" />
          </el-button>
        </div>
      </div>
    </el-form-item>
    <el-divider class="!my-8px" />
    <el-form-item label="标题">
      <el-switch
        :model-value="!!form.title.show"
        @change="(value) => patch('title', { show: !!value })"
      />
    </el-form-item>
    <el-form-item v-if="form.title.show" label="标题文字">
      <el-input v-model="titleText" @input="(value: string) => patch('title', { text: value })" />
    </el-form-item>
    <el-form-item v-if="form.title.show" label="副标题">
      <el-input
        v-model="subtitleText"
        @input="(value: string) => patch('subtitle', { text: value, show: !!value })"
      />
    </el-form-item>
    <el-form-item label="图例">
      <el-switch
        :model-value="form.legend.show !== false"
        @change="(value) => patch('legend', { show: !!value })"
      />
    </el-form-item>
    <el-form-item v-if="form.legend.show !== false" label="图例位置">
      <el-select
        :model-value="form.legend.position?.value"
        class="!w-full"
        @change="
          (value: string) => patch('legend', { position: { ...form.legend.position, value } })
        "
      >
        <el-option
          v-for="item in POSITIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </el-select>
    </el-form-item>
    <el-form-item v-if="form.legend.show !== false" label="图例方向">
      <el-radio-group
        :model-value="form.legend.position?.direction || 'horizontal'"
        @change="
          (value) => patch('legend', { position: { ...form.legend.position, direction: value } })
        "
      >
        <el-radio value="horizontal">横排</el-radio>
        <el-radio value="vertical">竖排</el-radio>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="提示">
      <el-switch
        :model-value="form.tooltip.show !== false"
        @change="(value) => patch('tooltip', { show: !!value })"
      />
    </el-form-item>
    <template v-if="!isPie">
      <el-form-item label="横轴">
        <el-switch
          :model-value="form.axis.xAxisDown?.show !== false"
          @change="(value) => patchAxis('xAxisDown', { show: !!value })"
        />
        <el-checkbox
          class="ml-12px"
          :model-value="!!form.axis.xAxisDown?.netLine?.show"
          @change="
            (value) =>
              patchAxis('xAxisDown', {
                netLine: { ...form.axis.xAxisDown?.netLine, show: !!value }
              })
          "
        >
          网格线
        </el-checkbox>
      </el-form-item>
      <el-form-item label="纵轴">
        <el-switch
          :model-value="form.axis.yAxisLeft?.show !== false"
          @change="(value) => patchAxis('yAxisLeft', { show: !!value })"
        />
        <el-checkbox
          class="ml-12px"
          :model-value="!!form.axis.yAxisLeft?.netLine?.show"
          @change="
            (value) =>
              patchAxis('yAxisLeft', {
                netLine: { ...form.axis.yAxisLeft?.netLine, show: !!value }
              })
          "
        >
          网格线
        </el-checkbox>
      </el-form-item>
    </template>
    <el-form-item label=" ">
      <el-button @click="openAdvanced">高级设置</el-button>
      <el-popconfirm title="确定删除这个图表吗？" @confirm="emit('remove')">
        <template #reference>
          <el-button type="danger" plain>删除图表</el-button>
        </template>
      </el-popconfirm>
    </el-form-item>

    <el-dialog v-model="advancedVisible" title="图表高级设置" width="720px" append-to-body>
      <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
        这里是图表的全部设置项（标题、图例、提示、坐标轴、各系列的样式），结构与原图表设置一致。系列的数据由数据区域生成，改这里的
        data 不生效。
      </div>
      <el-input v-model="advancedText" type="textarea" :rows="22" spellcheck="false" />
      <template #footer>
        <el-button @click="advancedVisible = false">取 消</el-button>
        <el-button type="primary" @click="applyAdvanced">确 定</el-button>
      </template>
    </el-dialog>
  </el-form>
</template>

<script lang="ts" setup>
import {
  AJ_EXCEL_CHART_TYPES,
  changeChartType,
  refreshChartOptions
} from '../components/excelChart'

defineOptions({ name: 'AjExcelChartPanel' })

const props = defineProps<{
  // 图表设置 chartOptions
  options: Record<string, any>
}>()

const emit = defineEmits<{
  // 设置有修改：完整的新设置
  (e: 'change', options: Record<string, any>): void
  // 把表格里当前选中的区域设为数据区域
  (e: 'use-selection'): void
  (e: 'remove'): void
}>()

const message = useMessage()

/** 标题、图例的位置：水平 left、center、right 与垂直 top、middle、bottom 的组合，同原设置 */
const POSITIONS = [
  { value: 'left-top', label: '左上' },
  { value: 'center-top', label: '顶部居中' },
  { value: 'right-top', label: '右上' },
  { value: 'left-middle', label: '左侧居中' },
  { value: 'right-middle', label: '右侧居中' },
  { value: 'left-bottom', label: '左下' },
  { value: 'center-bottom', label: '底部居中' },
  { value: 'right-bottom', label: '右下' }
]

/** 深拷贝：图表设置是纯 JSON，改副本后整体交给设计器，不改 props */
const clone = <T,>(value: T): T => JSON.parse(JSON.stringify(value))

/** 表单读的设置：缺的部分补空对象，免得模板里逐层判空 */
const form = computed(() => {
  const config = props.options.defaultOption ?? {}
  return {
    title: config.title ?? {},
    subtitle: config.subtitle ?? {},
    legend: config.legend ?? {},
    tooltip: config.tooltip ?? {},
    axis: config.axis ?? {}
  }
})

// 标题、副标题的输入框：用本地的值承接键入（只传 model-value 不接收更新的话，输入框每次键入后都会被重置回原值），
// 每次键入都写回图表，不等失焦，保存时图表里已是最新的文字；图表设置从外部变化（换了图表、高级设置）时同步过来
const titleText = ref('')
const subtitleText = ref('')
watch(
  () => [form.value.title.text, form.value.subtitle.text],
  ([title, subtitle]) => {
    titleText.value = title ?? ''
    subtitleText.value = subtitle ?? ''
  },
  { immediate: true }
)

const isPie = computed(() => String(props.options.chartAllType || '').split('|')[1] === 'pie')

/** 按显示顺序排好的系列名 */
const seriesNames = computed<string[]>(() => {
  const labels: any[] = props.options.chartDataCache?.label ?? []
  const order = props.options.chartDataSeriesOrder
  if (!order || order.length !== labels.length) return labels.map(String)
  const result: string[] = []
  labels.forEach((label, index) => (result[order[index]] = String(label)))
  return result
})

/** 改顶层设置后重新生成系列 */
const update = (changes: Record<string, any>) => {
  emit('change', refreshChartOptions({ ...clone(props.options), ...changes }))
}

/** 换图表类型或样式：各系列按新类型的默认样式重建 */
const changeType = (chartAllType: string) => {
  emit('change', changeChartType(props.options, chartAllType))
}

/** 开关标题行、标题列：开时标题占第一行（列） */
const changeTitle = (key: 'rangeRowCheck' | 'rangeColCheck', exits: boolean) => {
  update({ [key]: { exits, range: [0, 0] } })
}

/** 把排在 position 位的系列上移或下移一位 */
const moveSeries = (position: number, step: number) => {
  const count = seriesNames.value.length
  const target = position + step
  if (target < 0 || target >= count) return
  const current = props.options.chartDataSeriesOrder
  const order: Record<string, number> = { length: count }
  for (let i = 0; i < count; i++) order[i] = current && current.length === count ? current[i] : i
  for (let i = 0; i < count; i++) {
    if (order[i] === position) order[i] = target
    else if (order[i] === target) order[i] = position
  }
  update({ chartDataSeriesOrder: order })
}

/** 改 defaultOption 里的一组设置 */
const patch = (key: string, changes: Record<string, any>) => {
  const options = clone(props.options)
  options.defaultOption = options.defaultOption ?? {}
  options.defaultOption[key] = { ...(options.defaultOption[key] ?? {}), ...changes }
  emit('change', refreshChartOptions(options))
}

/** 改一条坐标轴（xAxisDown、yAxisLeft 等）的设置 */
const patchAxis = (key: string, changes: Record<string, any>) => {
  const options = clone(props.options)
  options.defaultOption = options.defaultOption ?? {}
  options.defaultOption.axis = options.defaultOption.axis ?? {}
  options.defaultOption.axis[key] = { ...(options.defaultOption.axis[key] ?? {}), ...changes }
  emit('change', refreshChartOptions(options))
}

const advancedVisible = ref(false)
const advancedText = ref('')

/** 打开高级设置：把 defaultOption 格式化成 JSON 文本编辑 */
const openAdvanced = () => {
  const config = clone(props.options.defaultOption ?? {})
  // 由数据区域生成的部分不放进来
  delete config.seriesData
  advancedText.value = JSON.stringify(config, null, 2)
  advancedVisible.value = true
}

/** 应用高级设置：校验是 JSON 对象后整体替换 defaultOption，再按数据区域重新生成系列 */
const applyAdvanced = () => {
  // 1. 解析并校验
  let config: Record<string, any>
  try {
    config = JSON.parse(advancedText.value)
  } catch {
    message.error('不是合法的 JSON')
    return
  }
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    message.error('高级设置必须是 JSON 对象')
    return
  }
  // 2. 替换设置并重新生成系列
  const options = clone(props.options)
  options.defaultOption = config
  emit('change', refreshChartOptions(options))
  advancedVisible.value = false
}
</script>
