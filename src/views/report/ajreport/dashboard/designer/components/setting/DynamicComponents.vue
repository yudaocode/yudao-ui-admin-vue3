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
      <!-- TODO @AI：类似这种折行，要统一处理掉噢；现在这个折行，相当于破掉了。。。。DONE：V0 改写的文件里统一在标签和文字之间留出换行，项目 Prettier 的 strict 空白模式就不会再把结束标签折断；按钮内文字首尾的空白不显示，渲染不变 -->
      <el-button style="width: 100%" type="primary" plain size="small" @click="saveDataBtn">
        刷新
      </el-button>
    </el-form>
  </div>
</template>
<script lang="ts" setup>
// TODO @AI：代码风格，要改成 vue3 么？DONE：V0 改成 <script setup>，属性、事件、取数和回显不变；R3 起图表属性下拉直接读 support/dictData.js 的常量，删去 support/dict.js 那层字典访问（C04：这些是写进 chartProperties 的配置协议值，不走宿主字典）
// TODO @AI：unocss？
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
  chartProperties.value = {}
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
  const properties = cloneDeep(val.chartProperties)
  chartProperties.value = properties
  if (userNameList.value.length > 0) {
    for (let i = 0; i < userNameList.value.length; i++) {
      const item = userNameList.value[i]
      //处理默认值
      if (item.name in val.contextData) {
        userNameList.value[i].sampleValue = val.contextData[item.name]
      }
    }
  }
  if (sampleFields.value.length > 0) {
    for (let i = 0; i < sampleFields.value.length; i++) {
      const item = sampleFields.value[i]
      if (properties.hasOwnProperty(item)) {
        params.value[item] = properties[item]
      }
    }
  }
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
