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
            v-for="dict in getDictOptions(getDictKey())"
            :key="dict.id"
            :label="dict.text"
            :value="dict.id"
          />
        </el-select>
      </el-form-item>
      <!-- TODO @AI：类似这种折行，要统一处理掉噢；现在这个折行，相当于破掉了。。。。 -->
      <el-button style="width: 100%" type="primary" plain size="small" @click="saveDataBtn"
        >刷新</el-button
      >
    </el-form>
  </div>
</template>
<script>
// TODO @AI：代码风格，要改成 vue3 么？
// TODO @AI：unocss？
import * as DataSetApi from '@/api/report/ajreport/dataset'
import { getDictOptions } from '@/views/report/ajreport/dashboard/designer/support/dict'
import widgetMixin from '@/views/report/ajreport/dashboard/designer/support/widgetMixin'

export default {
  name: 'DynamicComponents',
  mixins: [widgetMixin],
  props: {
    chartType: String,
    dictKey: String,
    formData: [Object, String]
  },
  emits: ['update:formData', 'input', 'change'],
  data() {
    return {
      dataSetValue: '',
      dataSet: [], // 数据集
      userNameList: [], // 用户
      sampleFields: [], // 样例字段：结果样例第一行的字段名，供选择图表属性
      params: {},
      chartProperties: {}
    }
  },
  computed: {
    setCode() {
      let code = ''
      this.dataSet.forEach((el) => {
        if (el.id == this.dataSetValue) {
          code = el.code
        }
      })
      return code
    }
  },
  watch: {
    formData: {
      handler(val) {
        this.echoDataSet(val)
      },
      deep: true
    }
  },
  mounted() {
    this.loadDataSet()
    this.echoDataSet(this.formData)
  },
  methods: {
    getDictOptions,
    async loadDataSet() {
      try {
        this.dataSet = await DataSetApi.getSimpleDataSetList()
      } catch {
        // 失败时宿主请求封装已提示，下拉框保持原样
      }
    },
    async selectDataSet() {
      // 宿主按 setCode 取数据集（get-by-code 只返回最少字段：参数、字段名集合）
      let data
      try {
        data = await DataSetApi.getDataSetByCode(this.setCode)
      } catch {
        return // 失败时宿主请求封装已提示，参数和字段保持原样
      }
      this.userNameList = data.dataSetParams || []
      this.sampleFields = data.sampleFields || []
      this.chartProperties = {}
    },
    async saveDataBtn() {
      const contextData = {}
      for (let i = 0; i < this.userNameList.length; i++) {
        contextData[this.userNameList[i].name] = this.userNameList[i].sampleValue
      }
      const params = {
        chartType: this.chartType,
        setCode: this.setCode,
        chartProperties: this.chartProperties,
        contextData
      }
      this.$emit('update:formData', params)
      this.$emit('update:formData', params)
      this.$emit('input', params)
      this.$emit('change', params)
    },
    selectParams(val, key) {
      if (!val) {
        delete this.chartProperties[key]
      } else {
        this.chartProperties[key] = val
      }
    },
    getDictKey() {
      return this.dictKey == null ? 'CHART_PROPERTIES' : this.dictKey
    },
    // 数据集回显
    async echoDataSet(val) {
      if (!val) return
      const setCode = val.setCode

      await this.loadDataSet()

      const target = this.dataSet.filter((el) => setCode == el.code)[0]
      if (!target) return // 数据集已被删除或停用
      this.dataSetValue = target.id

      await this.selectDataSet()
      this.echoDynamicData(val)
    },
    echoDynamicData(val) {
      const chartProperties = this.deepClone(val.chartProperties)
      this.chartProperties = chartProperties
      if (this.userNameList.length > 0) {
        for (let i = 0; i < this.userNameList.length; i++) {
          const item = this.userNameList[i]
          //处理默认值
          if (item.name in val.contextData) {
            this.userNameList[i].sampleValue = val.contextData[item.name]
          }
        }
      }
      if (this.sampleFields.length > 0) {
        for (let i = 0; i < this.sampleFields.length; i++) {
          const item = this.sampleFields[i]
          if (chartProperties.hasOwnProperty(item)) {
            this.params[item] = chartProperties[item]
          }
        }
      }
    }
  }
}
</script>
