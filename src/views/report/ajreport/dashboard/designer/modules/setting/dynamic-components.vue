<script lang="ts" setup>
import type { AjFieldMappingItem } from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'

import { getDataSetByCode, getSimpleDataSetList } from '@/api/report/ajreport/data-set'
import { CHART_PROPERTY_DICT } from '@/views/report/ajreport/dashboard/designer/utils'
import { PENDING_DATA_APPLIERS_KEY } from '@/views/report/ajreport/dashboard/designer/composables/use-persist'
import {
  FIELD_MAPPING_CHART_TYPES,
  normalizeFieldMapping
} from '@/views/report/ajreport/dashboard/components/core/data/field-mapping'
import { cloneDeep } from '@/utils'

defineOptions({ name: 'DynamicComponents' })

const props = defineProps({
  chartType: String,
  dictKey: String,
  formData: [Object, String] as PropType<any>
})
const emit = defineEmits<{
  'update:formData': [value: Record<string, any>]
  change: [value: Record<string, any>]
}>()

const dataSetValue = ref('')
const dataSet = ref<any[]>([])
const userNameList = ref<any[]>([])
const sampleFields = ref<string[]>([]) // 样例字段：结果样例第一行的字段名，供选择图表属性
const chartProperties = ref<Record<string, any>>({})
// 组件级字段显示名（原字段名 → 显示名），点「刷新」时随取数配置保存为 dynamicData.fieldMapping；用数组存，字段名为 constructor 等也不受原型影响
const fieldAliases = ref<AjFieldMappingItem[]>([])
const showFieldMapping = computed(() => FIELD_MAPPING_CHART_TYPES.has(props.chartType || '')) // 图上会显示字段名的组件才提供字段显示名（见 FIELD_MAPPING_CHART_TYPES）
// 正在按当前组件的配置回显（等数据集列表、参数、字段返回）：期间面板还不属于当前组件，「刷新」和换数据集不可用
const echoing = ref(false)
// 面板上参数、字段、字段用途所属的数据集编码：同一组件换数据集后，新数据集的参数和字段回填前（或取失败时）与选中的不一致，
// 「刷新」不可用，不会把新数据集和上一个数据集的字段映射一起提交
const loadedSetCode = ref('')
// 用户在面板上改了数据集、参数或字段用途、还没点「刷新」：保存大屏时先按「刷新」同样回传（见 applyPending）。
// 回显时清除，回显不算修改
const dirty = ref(false)

const setCode = computed(() => {
  let code = ''
  dataSet.value.forEach((el) => {
    if (el.id == dataSetValue.value) {
      code = el.code
    }
  })
  return code
}) // 当前选中数据集的编码

/** 加载数据集精简列表 */
async function loadDataSet() {
  try {
    dataSet.value = await getSimpleDataSetList()
  } catch {
    // 失败时宿主请求封装已提示，下拉框保持原样
  }
}

/** 选择数据集，加载它的参数和字段 */
async function selectDataSet() {
  // 宿主按 setCode 取数据集（get-by-code 只返回最少字段：参数、字段名集合）
  const owner = props.formData
  const code = setCode.value
  let data
  try {
    data = await getDataSetByCode(code)
  } catch {
    return // 失败时宿主请求封装已提示，参数和字段保持原样（仍属于原数据集，「刷新」不可用，重选数据集即可）
  }
  // 返回前已选中其他组件、或本组件又换了数据集：结果不属于当前面板，丢弃，由当前组件、当前数据集的请求回填
  if (owner !== props.formData || code !== setCode.value) {
    return
  }
  userNameList.value = data.dataSetParams || []
  sampleFields.value = data.sampleFields || []
  // 字段用途：新数据集里仍有的同名字段保留，没有的清理；下拉显示直接读取数、保存用的 chartProperties（见 getProperty）。
  // 以 chartProperties 为准：显式清空的字段已从中删除，切换后仍为空；
  // 只取原始对象的自有键：继承的 constructor 等不算映射，响应式代理读 hasOwnProperty 会拿到 Vue 的方法
  const current = toRaw(chartProperties.value)
  const properties = {}
  sampleFields.value.forEach((field) => {
    if (Object.prototype.hasOwnProperty.call(current, field)) {
      properties[field] = current[field]
    }
  })
  chartProperties.value = properties
  // 字段显示名同理：新数据集里仍有的字段保留
  fieldAliases.value = fieldAliases.value.filter((item) => sampleFields.value.includes(item.field))
  loadedSetCode.value = code
}

/** 用户在下拉框里换了数据集 */
function handleDataSetChange() {
  dirty.value = true
  selectDataSet()
}

/** 点「刷新」：把数据集、参数和字段用途回传 */
function saveDataBtn() {
  dirty.value = false
  const contextData = {}
  for (let i = 0; i < userNameList.value.length; i++) {
    // 参数值沿用原来去掉首尾空格的约定，只在提交时去一次；数字、布尔等非字符串原样
    const sampleValue = userNameList.value[i].sampleValue
    contextData[userNameList.value[i].name] =
      typeof sampleValue === 'string' ? sampleValue.trim() : sampleValue
  }
  const value: Record<string, any> = {
    chartType: props.chartType,
    setCode: setCode.value,
    // 普通的字段字典（复制原始对象），并标记不再被父级转成响应式：字段名恰为 hasOwnProperty 时，
    // 经响应式代理读取、序列化会拿到 Vue 的方法，刷新、保存的 JSON 里该字段会丢失
    chartProperties: markRaw({ ...toRaw(chartProperties.value) }),
    contextData
  }
  // 字段显示名：有映射时才写，没有映射的组件保存的结构与原来相同
  const fieldMapping = showFieldMapping.value ? normalizeFieldMapping(fieldAliases.value) : []
  if (fieldMapping.length) {
    value.fieldMapping = fieldMapping
  }
  emit('update:formData', value)
  emit('change', value)
}

/**
 * 字段用途下拉的显示值：只读 chartProperties 的自有键。字段名恰为 constructor 时不读到继承的函数；
 * 恰为 hasOwnProperty 时响应式代理返回的是 Vue 的方法，故读原始对象，用 in 让模板跟随该字段的增删改
 */
function getProperty(field: string) {
  const current = toRaw(chartProperties.value)
  return field in chartProperties.value && Object.prototype.hasOwnProperty.call(current, field)
    ? current[field]
    : undefined
}

/**
 * 标量取数（chartType widget-text：文本、跑马灯、翻牌器、二维码、仪表盘）只显示一个字段：多个映射时取数按最后一个生效，
 * 面板上却同时显示多个，所以选了另一个字段就替换旧映射。已保存的多映射照旧回显、按原口径取数，重新选择后才变为单个
 */
const isSingleField = computed(() => props.chartType === 'widget-text')

/** 设置字段的图表用途 */
function selectParams(val, key) {
  dirty.value = true
  if (!val) {
    delete chartProperties.value[key]
  } else if (isSingleField.value) {
    chartProperties.value = { [key]: val }
  } else {
    chartProperties.value[key] = val
  }
}

/** 字段显示名输入框的值 */
function getAlias(field: string) {
  return fieldAliases.value.find((item) => item.field === field)?.alias || ''
}

/** 改字段显示名：清空时去掉这条映射（按原字段名显示） */
function setAlias(field: string, alias: string) {
  dirty.value = true
  const rest = fieldAliases.value.filter((item) => item.field !== field)
  fieldAliases.value = alias ? [...rest, { field, alias }] : rest
}

/** 字段用途的字典类型 */
function getDictKey() {
  return props.dictKey == null ? 'CHART_PROPERTIES' : props.dictKey
}

/** 字段用途下拉：配置里 dictKey 指定的那组图表属性，没配用 CHART_PROPERTIES；组名不存在时为空 */
const dictOptions = computed(() => CHART_PROPERTY_DICT[getDictKey()] || [])

/**
 * 数据集回显：选中组件（或该组件刷新后）按它保存的配置重建面板。
 * 先同步清掉面板上的数据集、参数、字段和字段用途，再等列表、参数返回：否则等待期间面板仍是上一个组件的，
 * 此时点「刷新」会把上一个组件的数据集和字段映射写进当前组件、带进取数请求。
 * 等待返回后若已选中其他组件（props.formData 换了），本次回显属于原组件，不再写面板，由新组件的回显接管
 */
async function echoDataSet(val) {
  const code = val?.setCode
  dataSetValue.value = ''
  userNameList.value = []
  sampleFields.value = []
  chartProperties.value = {}
  fieldAliases.value = []
  loadedSetCode.value = ''
  dirty.value = false
  echoing.value = true
  try {
    await loadDataSet()
    if (val !== props.formData) {
      return
    }

    // 初始无配置、数据集已被删除或停用：保持上面清空的状态，重新选数据集后不串用其他组件的；
    // 同一组件换数据集仍按同名字段保留，见 selectDataSet
    const target = code ? dataSet.value.filter((el) => code == el.code)[0] : undefined
    if (!target) {
      return
    }
    dataSetValue.value = target.id

    await selectDataSet()
    if (val !== props.formData) {
      return
    }
    echoDynamicData(val)
  } finally {
    if (val === props.formData) {
      echoing.value = false
    }
  }
}

/** 回显动态数据配置 */
function echoDynamicData(val) {
  // 旧数据、刚选数据集未点「刷新」时，contextData、chartProperties 可能不存在
  // 复制原始对象：经响应式代理读字段，字段名恰为 hasOwnProperty 时拿到的是 Vue 的方法
  const properties = cloneDeep(toRaw(val.chartProperties)) || {}
  const contextData = val.contextData || {}
  chartProperties.value = properties
  // 字段显示名：只回显当前数据集里有的字段
  fieldAliases.value = normalizeFieldMapping(val.fieldMapping).filter((item) =>
    sampleFields.value.includes(item.field)
  )
  if (userNameList.value.length > 0) {
    for (let i = 0; i < userNameList.value.length; i++) {
      const item = userNameList.value[i]
      //处理默认值：已保存的值（包括 0、false、空串）覆盖，未保存的保留数据集参数的缺省值
      if (item.name in contextData) {
        userNameList.value[i].sampleValue = contextData[item.name]
      }
    }
  }
  // 字段用途的下拉直接读上面保存的 chartProperties（见 getProperty），不残留其他组件、其他数据集的选择
}

watch(
  () => props.formData,
  (val) => {
    echoDataSet(val)
  },
  { deep: true }
)

/**
 * 保存大屏前调用：面板上有未点「刷新」的修改时按「刷新」同样回传，保存的就是面板上看到的定义。
 * 有修改但「刷新」不可用时（回显中、新选数据集的参数和字段还没回填或取失败）不回传，返回 false，由保存提示并中止；
 * 没有修改、或已回传时返回 true。面板随组件重建（见设计器 dataPanelOwner），回传的修改只属于当前组件
 */
function applyPending(): boolean {
  if (!dirty.value) {
    return true
  }
  if (echoing.value || !setCode.value || setCode.value !== loadedSetCode.value) {
    return false
  }
  saveDataBtn()
  return true
}

const pendingDataAppliers = inject(PENDING_DATA_APPLIERS_KEY, undefined)

/** 初始化 */
onMounted(() => {
  pendingDataAppliers?.add(applyPending)
  loadDataSet()
  echoDataSet(props.formData)
})

/** 卸载 */
onBeforeUnmount(() => {
  pendingDataAppliers?.delete(applyPending)
})
</script>

<template>
  <div>
    <el-form label-width="100px" label-position="left" @submit.prevent>
      <el-form-item label="数据集">
        <el-select
          size="small"
          v-model="dataSetValue"
          filterable
          placeholder="请选择"
          :disabled="echoing"
          @change="handleDataSetChange"
        >
          <el-option v-for="item in dataSet" :key="item.code" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item v-for="(item, index) in userNameList" :key="index" :label="item.name">
        <!-- 输入时不 trim（末尾的空格会被吞掉、无法输入「A B」），点「刷新」时再去掉首尾空格 -->
        <el-input v-model="item.sampleValue" size="small" @input="dirty = true" />
      </el-form-item>
      <el-form-item v-for="item in sampleFields" :key="item" :label="item">
        <el-select
          :model-value="getProperty(item)"
          size="small"
          clearable
          placeholder="请选择"
          @change="selectParams($event, item)"
        >
          <el-option
            v-for="dict in dictOptions"
            :key="dict.id"
            :label="dict.text"
            :value="dict.id"
          />
        </el-select>
      </el-form-item>
      <!-- 组件级字段映射：只给本组件改显示名（系列名、顶点名、轴名），不改数据集、不影响其他组件；选哪些字段仍按上面的字段用途 -->
      <template v-if="showFieldMapping && sampleFields.length">
        <div class="mb-6px mt-2px text-12px leading-18px text-[#8a96a3]">
          字段显示名（仅本组件，留空为原字段名）
        </div>
        <el-form-item v-for="item in sampleFields" :key="'alias-' + item" :label="item">
          <el-input
            :model-value="getAlias(item)"
            size="small"
            clearable
            :placeholder="'默认：' + item"
            @update:model-value="(value) => setAlias(item, value)"
          />
        </el-form-item>
      </template>
      <el-button
        class="!w-full"
        type="primary"
        plain
        size="small"
        :disabled="echoing || setCode !== loadedSetCode"
        @click="saveDataBtn"
      >
        刷新
      </el-button>
    </el-form>
  </div>
</template>
