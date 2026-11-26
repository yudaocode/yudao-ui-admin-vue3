<template>
  <div>
    <el-form label-width="100px" label-position="left" @submit.prevent>
      <el-form-item label="数据集">
        <el-select
          size="small"
          v-model="dataSetValue"
          filterable
          placeholder="请选择"
          @change="selectDataSet"
        >
          <el-option v-for="item in dataSet" :key="item.code" :label="item.name" :value="item.id" />
        </el-select>
      </el-form-item>
      <el-form-item v-for="(item, index) in userNameList" :key="index" :label="item.name">
        <el-input v-model.trim="item.sampleValue" size="small" />
      </el-form-item>
      <el-form-item v-for="item in sampleFields" :key="item" :label="item">
        <el-select
          v-model="params[item]"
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
      <el-button class="!w-full" type="primary" plain size="small" @click="saveDataBtn">
        刷新
      </el-button>
    </el-form>
  </div>
</template>
<script lang="ts" setup>
import * as DataSetApi from '@/api/report/ajreport/dataset'
import dictData from '@/views/report/ajreport/dashboard/designer/utils/chartProperties'
import { cloneDeep } from 'lodash-es'

defineOptions({ name: 'DynamicComponents' })

const props = defineProps({
  chartType: String,
  dictKey: String,
  formData: [Object, String] as PropType<any>
})
const emit = defineEmits(['update:formData', 'change'])

const dataSetValue = ref('')
const dataSet = ref<any[]>([]) // 数据集
const userNameList = ref<any[]>([]) // 用户
const sampleFields = ref<string[]>([]) // 样例字段：结果样例第一行的字段名，供选择图表属性
const params = ref<Record<string, any>>({})
const chartProperties = ref<Record<string, any>>({})

/** 当前选中数据集的编码 */
const setCode = computed(() => {
  let code = ''
  dataSet.value.forEach((el) => {
    if (el.id == dataSetValue.value) {
      code = el.code
    }
  })
  return code
})

const loadDataSet = async () => {
  try {
    dataSet.value = await DataSetApi.getSimpleDataSetList()
  } catch {
    // 失败时宿主请求封装已提示，下拉框保持原样
  }
}

const selectDataSet = async () => {
  // 宿主按 setCode 取数据集（get-by-code 只返回最少字段：参数、字段名集合）
  let data
  try {
    data = await DataSetApi.getDataSetByCode(setCode.value)
  } catch {
    return // 失败时宿主请求封装已提示，参数和字段保持原样
  }
  userNameList.value = data.dataSetParams || []
  sampleFields.value = data.sampleFields || []
  // 字段用途：新数据集里仍有的同名字段保留，没有的清理；下拉显示（params）与取数、保存用的 chartProperties 保持一致。
  // 以 chartProperties 为准：显式清空的字段已从中删除，切换后仍为空
  const properties = {}
  sampleFields.value.forEach((field) => {
    if (chartProperties.value[field]) {
      properties[field] = chartProperties.value[field]
    }
  })
  chartProperties.value = properties
  params.value = { ...properties }
}

/** 点「刷新」：把数据集、参数和字段用途回传 */
const saveDataBtn = () => {
  const contextData = {}
  for (let i = 0; i < userNameList.value.length; i++) {
    contextData[userNameList.value[i].name] = userNameList.value[i].sampleValue
  }
  const value = {
    chartType: props.chartType,
    setCode: setCode.value,
    chartProperties: chartProperties.value,
    contextData
  }
  emit('update:formData', value)
  emit('change', value)
}

const selectParams = (val, key) => {
  if (!val) {
    delete chartProperties.value[key]
  } else {
    chartProperties.value[key] = val
  }
}

const getDictKey = () => {
  return props.dictKey == null ? 'CHART_PROPERTIES' : props.dictKey
}

/** 字段用途下拉：配置里 dictKey 指定的那组图表属性，没配用 CHART_PROPERTIES；组名不存在时为空 */
const dictOptions = computed(() => dictData[getDictKey()] || [])

/** 数据集回显 */
const echoDataSet = async (val) => {
  if (!val) return
  const code = val.setCode

  await loadDataSet()

  const target = dataSet.value.filter((el) => code == el.code)[0]
  if (!target) return // 数据集已被删除或停用
  dataSetValue.value = target.id

  await selectDataSet()
  echoDynamicData(val)
}

const echoDynamicData = (val) => {
  // 旧数据、刚选数据集未点「刷新」时，contextData、chartProperties 可能不存在
  const properties = cloneDeep(val.chartProperties) || {}
  const contextData = val.contextData || {}
  chartProperties.value = properties
  if (userNameList.value.length > 0) {
    for (let i = 0; i < userNameList.value.length; i++) {
      const item = userNameList.value[i]
      //处理默认值：已保存的值（包括 0、false、空串）覆盖，未保存的保留数据集参数的缺省值
      if (item.name in contextData) {
        userNameList.value[i].sampleValue = contextData[item.name]
      }
    }
  }
  // 字段用途的下拉按保存的 chartProperties 重建，不残留其他组件、其他数据集的选择
  const nextParams = {}
  if (sampleFields.value.length > 0) {
    for (let i = 0; i < sampleFields.value.length; i++) {
      const item = sampleFields.value[i]
      if (properties.hasOwnProperty(item)) {
        nextParams[item] = properties[item]
      }
    }
  }
  params.value = nextParams
}

watch(
  () => props.formData,
  (val) => {
    echoDataSet(val)
  },
  { deep: true }
)

onMounted(() => {
  loadDataSet()
  echoDataSet(props.formData)
})
</script>
