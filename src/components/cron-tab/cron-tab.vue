<script lang="ts" setup>
import type { ShortcutsType } from './types'

import { ElMessage } from 'element-plus'

defineOptions({ name: 'CronTab' })

const props = withDefaults(
  defineProps<{
    modelValue?: string // Cron 表达式，为空时输入框显示占位
    shortcuts?: ShortcutsType[] // 追加在内置预设之后的快捷选项
  }>(),
  {
    modelValue: '',
    shortcuts: () => []
  }
)
const emit = defineEmits<{ 'update:modelValue': [value: string] }>()

const defaultValue = ref('')
const dialogVisible = ref(false)
/** 秒到年的生成器状态：range / loop 为数字，appoint 为原样片段 */
interface CronItem {
  type: string // -1 忽略，0 任意值，1 范围，2 间隔，3 指定，4 最后一天，5 不指定
  range: { start: number; end: number }
  loop: { start: number; end: number } // start 为起点，end 为间隔
  appoint: string[]
}

/** 周的生成器状态：星期为 1-7 的字符串（1 为周日） */
interface CronWeekItem {
  type: string
  range: { start: string; end: string }
  loop: { start: number; end: string } // start 为第几周（1-5），end 为星期几
  last: string
  appoint: string[]
}

const currentYear = new Date().getFullYear()
const MAX_YEAR = currentYear + 100 // Quartz 可触发的最大年份

/** 新建秒到年的生成器状态：每次调用返回新对象，多实例互不共享 */
function createItem(rangeStart: number, loopStart: number, type = '0'): CronItem {
  return {
    type,
    range: { start: rangeStart, end: rangeStart + 1 },
    loop: { start: loopStart, end: 1 },
    appoint: []
  }
}

/** 新建周的生成器状态 */
function createWeekItem(): CronWeekItem {
  return {
    type: '5',
    range: { start: '2', end: '3' },
    loop: { start: 1, end: '2' },
    last: '2',
    appoint: []
  }
}

const cronValue = reactive({
  second: createItem(1, 0),
  minute: createItem(1, 0),
  hour: createItem(1, 0),
  day: createItem(1, 1),
  month: createItem(1, 1),
  week: createWeekItem(),
  year: createItem(currentYear, currentYear, '-1')
}) // 各时间单位的生成器状态

const data = {
  second: ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '59'],
  minute: ['0', '5', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55', '59'],
  hour: [
    '0',
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '11',
    '12',
    '13',
    '14',
    '15',
    '16',
    '17',
    '18',
    '19',
    '20',
    '21',
    '22',
    '23'
  ],
  day: [
    '1',
    '2',
    '3',
    '4',
    '5',
    '6',
    '7',
    '8',
    '9',
    '10',
    '11',
    '12',
    '13',
    '14',
    '15',
    '16',
    '17',
    '18',
    '19',
    '20',
    '21',
    '22',
    '23',
    '24',
    '25',
    '26',
    '27',
    '28',
    '29',
    '30',
    '31'
  ],
  month: ['1', '2', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12'],
  week: [
    {
      value: '1',
      label: '周日'
    },
    {
      value: '2',
      label: '周一'
    },
    {
      value: '3',
      label: '周二'
    },
    {
      value: '4',
      label: '周三'
    },
    {
      value: '5',
      label: '周四'
    },
    {
      value: '6',
      label: '周五'
    },
    {
      value: '7',
      label: '周六'
    }
  ],
  year: Array.from({ length: 11 }, (_, i) => String(currentYear + i))
} // 各时间单位的可选值；与解析出的「指定」片段同为字符串，回显时能匹配

const value_second = computed(() => {
  let v = cronValue.second
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else {
    return '*'
  }
})
const value_minute = computed(() => {
  let v = cronValue.minute
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else {
    return '*'
  }
})
const value_hour = computed(() => {
  let v = cronValue.hour
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else {
    return '*'
  }
})
const value_day = computed(() => {
  let v = cronValue.day
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else if (v.type == '4') {
    return 'L'
  } else if (v.type == '5') {
    return '?'
  } else {
    return '*'
  }
})
const value_month = computed(() => {
  let v = cronValue.month
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else {
    return '*'
  }
})
const value_week = computed(() => {
  let v = cronValue.week
  if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.end + '#' + v.loop.start
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : '*'
  } else if (v.type == '4') {
    return v.last + 'L'
  } else if (v.type == '5') {
    return '?'
  } else {
    return '*'
  }
})
const value_year = computed(() => {
  let v = cronValue.year
  if (v.type == '-1') {
    return ''
  } else if (v.type == '0') {
    return '*'
  } else if (v.type == '1') {
    return v.range.start + '-' + v.range.end
  } else if (v.type == '2') {
    return v.loop.start + '/' + v.loop.end
  } else if (v.type == '3') {
    return v.appoint.length > 0 ? v.appoint.join(',') : ''
  } else {
    return ''
  }
})
watch(
  () => cronValue.week.type,
  (val) => {
    if (val != '5') {
      cronValue.day.type = '5'
    }
  }
)
watch(
  () => cronValue.day.type,
  (val) => {
    if (val != '5') {
      cronValue.week.type = '5'
    }
  }
)
watch(
  () => props.modelValue,
  () => {
    defaultValue.value = props.modelValue
  }
)

const RANGE_REGEXP = /^\d+-\d+$/ // 数字范围，如 1-5
const LOOP_REGEXP = /^\d+\/\d+$/ // 起点和间隔，如 0/5

/** 选择生成器：自定义打开弹窗，其余预设直接回填表达式；下拉值固定为 null，始终显示占位，重复选择同一项也会触发 */
function handleSelect(value: unknown) {
  if (value === 'custom') {
    open()
    return
  }
  defaultValue.value = String(value ?? '')
  emit('update:modelValue', defaultValue.value)
}

/** 数值框适配：组件库清空时回传 null / undefined，此时保留原值，核心状态始终为数字 */
function numberModel<K extends string>(target: Record<K, number>, key: K) {
  return {
    modelValue: target[key],
    'onUpdate:modelValue': (value: unknown) => {
      if (typeof value === 'number') {
        target[key] = value
      }
    }
  }
}

/** 「指定」的可选值：生成器之外的原样片段（如 L-3、15W、JAN）追加在后，回显与确认都保持原文 */
function appointOptions(options: string[], appoint: string[]) {
  return [...options, ...appoint.filter((item) => !options.includes(item))]
}

const weekAppointOptions = computed(() => [
  ...data.week,
  ...cronValue.week.appoint
    .filter((item) => !data.week.some((option) => option.value === item))
    .map((item) => ({ label: item, value: item }))
]) // 周「指定」的可选值，规则同 appointOptions

/** 打开生成器弹窗 */
function open() {
  set()
  dialogVisible.value = true
}

/**
 * 解析秒、分、时、日、月、年的数值写法
 *
 * 生成器表示不了的写法（星号间隔、1-5/2、15W、L-3、JAN 等）及超出数值框范围的值原样放进「指定」，确认时照原文输出
 */
function parseField(item: CronItem, value: string, min: number, max: number, loopMax = max) {
  const [start = -1, end = -1] = value.split(/[-/]/).map(Number)
  const startInRange = start >= min && start <= max
  if (value === '*') {
    item.type = '0'
  } else if (RANGE_REGEXP.test(value) && startInRange && end >= min && end <= max) {
    item.type = '1'
    item.range.start = start
    item.range.end = end
  } else if (LOOP_REGEXP.test(value) && startInRange && end <= loopMax) {
    item.type = '2'
    item.loop.start = start
    item.loop.end = end
  } else {
    item.type = '3'
    item.appoint = value.split(',')
  }
}

/** 按当前表达式回显生成器 */
function set() {
  defaultValue.value = props.modelValue
  let arr = (props.modelValue || '* * * * * ?').trim().split(/\s+/)
  // 简单检查
  if (arr.length < 6) {
    ElMessage.warning('cron表达式错误，已转换为默认表达式')
    arr = '* * * * * ?'.split(' ')
  }
  const [second, minute, hour, day, month, week, year] = arr as [
    string,
    string,
    string,
    string,
    string,
    string,
    string?
  ]
  parseField(cronValue.second, second, 0, 59)
  parseField(cronValue.minute, minute, 0, 59)
  parseField(cronValue.hour, hour, 0, 23)
  // 日：L 为本月最后一天，? 为不指定
  if (day === 'L') {
    cronValue.day.type = '4'
  } else if (day === '?') {
    cronValue.day.type = '5'
  } else {
    parseField(cronValue.day, day, 1, 31)
  }
  parseField(cronValue.month, month, 1, 12)
  // 周：1-7 对应周日到周六；单独的 L（Quartz 视为周六）等其它写法放进「指定」
  if (week === '*') {
    cronValue.week.type = '0'
  } else if (week === '?') {
    cronValue.week.type = '5'
  } else if (/^[1-7]-[1-7]$/.test(week)) {
    const [start, end] = week.split('-') as [string, string]
    cronValue.week.type = '1'
    cronValue.week.range.start = start
    cronValue.week.range.end = end
  } else if (/^[1-7]#[1-5]$/.test(week)) {
    const [weekday, nth] = week.split('#') as [string, string]
    cronValue.week.type = '2'
    cronValue.week.loop.start = Number(nth)
    cronValue.week.loop.end = weekday
  } else if (/^[1-7]L$/.test(week)) {
    cronValue.week.type = '4'
    cronValue.week.last = week.slice(0, -1)
  } else {
    cronValue.week.type = '3'
    cronValue.week.appoint = week.split(',')
  }
  // 年：省略时为忽略
  if (year) {
    parseField(cronValue.year, year, 1970, MAX_YEAR, Number.POSITIVE_INFINITY)
  } else {
    cronValue.year.type = '-1'
  }
}

/** 拼接 cron 表达式并回传 */
function submit() {
  let year = value_year.value ? ' ' + value_year.value : ''
  defaultValue.value =
    value_second.value +
    ' ' +
    value_minute.value +
    ' ' +
    value_hour.value +
    ' ' +
    value_day.value +
    ' ' +
    value_month.value +
    ' ' +
    value_week.value +
    year
  emit('update:modelValue', defaultValue.value)
  dialogVisible.value = false
}

/** 手输表达式：直接使用事件带出的值（部分组件库为 number），统一转为字符串回传 */
function inputChange(value?: null | number | string) {
  emit('update:modelValue', String(value ?? ''))
}

/** 初始化 */
onMounted(() => {
  defaultValue.value = props.modelValue
})
</script>
<template>
  <el-input v-model="defaultValue" class="input-with-select" v-bind="$attrs" @input="inputChange">
    <template #append>
      <el-select
        :model-value="null"
        placeholder="生成器"
        style="width: 115px"
        @change="handleSelect"
      >
        <el-option label="每分钟" value="0 * * * * ?" />
        <el-option label="每小时" value="0 0 * * * ?" />
        <el-option label="每天零点" value="0 0 0 * * ?" />
        <el-option label="每月一号零点" value="0 0 0 1 * ?" />
        <el-option label="每月最后一天零点" value="0 0 0 L * ?" />
        <el-option label="每周星期日零点" value="0 0 0 ? * 1" />
        <el-option
          v-for="(item, index) in shortcuts"
          :key="index"
          :label="item.text"
          :value="item.value"
        />
        <el-option label="自定义" value="custom" />
      </el-select>
    </template>
  </el-input>

  <el-dialog
    v-model="dialogVisible"
    :width="580"
    append-to-body
    destroy-on-close
    title="cron规则生成器"
  >
    <div class="sc-cron">
      <el-tabs>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>秒</h2>
              <h4>{{ value_second }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.second.type">
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.second.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.second.range, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.second.range, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.second.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.second.loop, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              秒开始，每
              <el-input-number
                v-bind="numberModel(cronValue.second.loop, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              秒执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.second.type == '3'" label="指定">
              <el-select v-model="cronValue.second.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.second, cronValue.second.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>分钟</h2>
              <h4>{{ value_minute }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.minute.type">
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.minute.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.minute.range, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.minute.range, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.minute.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.minute.loop, 'start')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              分钟开始，每
              <el-input-number
                v-bind="numberModel(cronValue.minute.loop, 'end')"
                :max="59"
                :min="0"
                controls-position="right"
              />
              分钟执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.minute.type == '3'" label="指定">
              <el-select v-model="cronValue.minute.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.minute, cronValue.minute.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>小时</h2>
              <h4>{{ value_hour }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.hour.type">
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.hour.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.hour.range, 'start')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.hour.range, 'end')"
                :max="23"
                :min="0"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.hour.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.hour.loop, 'start')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              小时开始，每
              <el-input-number
                v-bind="numberModel(cronValue.hour.loop, 'end')"
                :max="23"
                :min="0"
                controls-position="right"
              />
              小时执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.hour.type == '3'" label="指定">
              <el-select v-model="cronValue.hour.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.hour, cronValue.hour.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>日</h2>
              <h4>{{ value_day }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.day.type">
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
                <el-radio-button value="4">本月最后一天</el-radio-button>
                <el-radio-button value="5">不指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.day.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.day.range, 'start')"
                :max="31"
                :min="1"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.day.range, 'end')"
                :max="31"
                :min="1"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.day.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.day.loop, 'start')"
                :max="31"
                :min="1"
                controls-position="right"
              />
              号开始，每
              <el-input-number
                v-bind="numberModel(cronValue.day.loop, 'end')"
                :max="31"
                :min="0"
                controls-position="right"
              />
              天执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.day.type == '3'" label="指定">
              <el-select v-model="cronValue.day.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.day, cronValue.day.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>月</h2>
              <h4>{{ value_month }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.month.type">
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.month.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.month.range, 'start')"
                :max="12"
                :min="1"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.month.range, 'end')"
                :max="12"
                :min="1"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.month.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.month.loop, 'start')"
                :max="12"
                :min="1"
                controls-position="right"
              />
              月开始，每
              <el-input-number
                v-bind="numberModel(cronValue.month.loop, 'end')"
                :max="12"
                :min="0"
                controls-position="right"
              />
              月执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.month.type == '3'" label="指定">
              <el-select v-model="cronValue.month.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.month, cronValue.month.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>周</h2>
              <h4>{{ value_week }}</h4>
            </div>
          </template>
          <el-form>
            <el-form>
              <el-form-item label="类型">
                <el-radio-group v-model="cronValue.week.type">
                  <el-radio-button value="0">任意值</el-radio-button>
                  <el-radio-button value="1">范围</el-radio-button>
                  <el-radio-button value="2">间隔</el-radio-button>
                  <el-radio-button value="3">指定</el-radio-button>
                  <el-radio-button value="4">本月最后一周</el-radio-button>
                  <el-radio-button value="5">不指定</el-radio-button>
                </el-radio-group>
              </el-form-item>
              <el-form-item v-if="cronValue.week.type == '1'" label="范围">
                <el-select v-model="cronValue.week.range.start">
                  <el-option
                    v-for="(item, index) in data.week"
                    :key="index"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
                <span style="padding: 0 15px">-</span>
                <el-select v-model="cronValue.week.range.end">
                  <el-option
                    v-for="(item, index) in data.week"
                    :key="index"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item v-if="cronValue.week.type == '2'" label="间隔">
                第
                <el-input-number
                  v-bind="numberModel(cronValue.week.loop, 'start')"
                  :max="5"
                  :min="1"
                  controls-position="right"
                />
                周的星期
                <el-select v-model="cronValue.week.loop.end">
                  <el-option
                    v-for="(item, index) in data.week"
                    :key="index"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
                执行一次
              </el-form-item>
              <el-form-item v-if="cronValue.week.type == '3'" label="指定">
                <el-select v-model="cronValue.week.appoint" multiple style="width: 100%">
                  <el-option
                    v-for="(item, index) in weekAppointOptions"
                    :key="index"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
              <el-form-item v-if="cronValue.week.type == '4'" label="最后一周">
                <el-select v-model="cronValue.week.last">
                  <el-option
                    v-for="(item, index) in data.week"
                    :key="index"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-select>
              </el-form-item>
            </el-form>
          </el-form>
        </el-tab-pane>
        <el-tab-pane>
          <template #label>
            <div class="sc-cron-num">
              <h2>年</h2>
              <h4>{{ value_year }}</h4>
            </div>
          </template>
          <el-form>
            <el-form-item label="类型">
              <el-radio-group v-model="cronValue.year.type">
                <el-radio-button value="-1">忽略</el-radio-button>
                <el-radio-button value="0">任意值</el-radio-button>
                <el-radio-button value="1">范围</el-radio-button>
                <el-radio-button value="2">间隔</el-radio-button>
                <el-radio-button value="3">指定</el-radio-button>
              </el-radio-group>
            </el-form-item>
            <el-form-item v-if="cronValue.year.type == '1'" label="范围">
              <el-input-number
                v-bind="numberModel(cronValue.year.range, 'start')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
              <span style="padding: 0 15px">-</span>
              <el-input-number
                v-bind="numberModel(cronValue.year.range, 'end')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
            </el-form-item>
            <el-form-item v-if="cronValue.year.type == '2'" label="间隔">
              <el-input-number
                v-bind="numberModel(cronValue.year.loop, 'start')"
                :max="MAX_YEAR"
                :min="1970"
                controls-position="right"
              />
              年开始，每
              <el-input-number
                v-bind="numberModel(cronValue.year.loop, 'end')"
                :min="0"
                controls-position="right"
              />
              年执行一次
            </el-form-item>
            <el-form-item v-if="cronValue.year.type == '3'" label="指定">
              <el-select v-model="cronValue.year.appoint" multiple style="width: 100%">
                <el-option
                  v-for="(item, index) in appointOptions(data.year, cronValue.year.appoint)"
                  :key="index"
                  :label="item"
                  :value="item"
                />
              </el-select>
            </el-form-item>
          </el-form>
        </el-tab-pane>
      </el-tabs>
    </div>

    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
      <el-button type="primary" @click="submit()">确 认</el-button>
    </template>
  </el-dialog>
</template>

<style scoped>
.sc-cron:deep(.el-tabs__item) {
  height: auto;
  padding: 0 7px;
  line-height: 1;
  vertical-align: bottom;
}

.sc-cron-num {
  width: 100%;
  margin-bottom: 15px;
  text-align: center;
}

.sc-cron-num h2 {
  margin-bottom: 15px;
  font-size: 12px;
  font-weight: normal;
}

.sc-cron-num h4 {
  display: block;
  width: 100%;
  height: 32px;
  padding: 0 15px;
  font-size: 12px;
  line-height: 30px;
  background: var(--el-color-primary-light-9);
  border-radius: 4px;
}

.sc-cron:deep(.el-tabs__item.is-active) .sc-cron-num h4 {
  color: #fff;
  background: var(--el-color-primary);
}

[data-theme='dark'] .sc-cron-num h4 {
  background: var(--el-color-white);
}

.input-with-select .el-input-group__prepend {
  background-color: var(--el-fill-color-blank);
}
</style>
