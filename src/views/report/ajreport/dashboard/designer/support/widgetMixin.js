/**
 * 源全局 mixin（AJU/mixins/common.js、queryform.js）里大屏设计器用到的部分。
 * 源是全局混入；目标里凡是调用了这些方法的组件，显式 `mixins: [widgetMixin]`。
 * 方法体由 output/ajreport-p1/tools/gen-widget-mixin.mjs 从源文件按方法名抽取，仅做：
 * 去掉调试 console.log、`toString.call` 改 `Object.prototype.toString.call`。
 */
// TODO @AI：这个需要优化下么？感觉是一系列 utils？？？抽到 aj utils 里？
import dayjs from 'dayjs'
import { getDashboardData } from '@/views/report/ajreport/dashboard/designer/support/api'

export default {
  data() {
    return {
      // 日期时间快捷选项（el-date-picker 的 shortcuts，Element Plus 写法）
      datetimeRangePickerOptions: {
        shortcuts: [
          {
            text: '今天',
            value: () => [dayjs().startOf('day').toDate(), new Date()]
          },
          {
            text: '昨天',
            value: () => {
              const day = dayjs().subtract(1, 'day')
              return [day.startOf('day').toDate(), day.endOf('day').toDate()]
            }
          },
          {
            text: '最近一周',
            value: () => [dayjs().subtract(1, 'week').toDate(), new Date()]
          },
          {
            text: '最近一个月',
            value: () => [dayjs().subtract(1, 'month').toDate(), new Date()]
          },
          {
            text: '最近三个月',
            value: () => [dayjs().subtract(3, 'month').toDate(), new Date()]
          }
        ]
      }
    }
  },
  computed: {
    // 网页宽度
    bodyWidth() {
      return document.body.clientWidth
    },
    // 网页高度
    bodyHeight() {
      return document.body.clientHeight
    }
  },
  methods: {
    parseString(object) {
      if (typeof object === 'undefined' || object == null) {
        return ''
      }
      if (typeof object === 'number') {
        return object.toString()
      }
      if (typeof object === 'boolean') {
        return object.toString()
      }
      if (typeof object === 'object') {
        return JSON.stringify(object)
      }
      return ''
    },
    isBlank(val) {
      if (this.isNull(val)) {
        return true
      }
      if (typeof val === 'string') {
        return val.trim() == ''
      }
      if (typeof val === 'object') {
        for (let key in val) {
          return false
        }
        return true
      }
      return false
    },
    // 封装定制删除数组中的值
    contains(a, obj) {
      let i = a.length
      while (i--) {
        if (a[i] === obj) {
          return i
        }
      }
      return false
    },
    //获取url后边参数
    getUrlKey(name) {
      return (
        decodeURIComponent(
          (new RegExp('[?|&]' + name + '=' + '([^&;]+?)(&|#|;|$)').exec(location.href) || [, ''])[1].replace(
            /\+/g,
            '%20'
          )
        ) || null
      )
    },
    /**
     *
     */
    resetForm(data) {
      let formKeys = Object.keys(data)
      for (let k of formKeys) {
        data[k] = null
      }
    },
    sortArray(propertyName) {
      return function (object1, object2) {
        let value1 = object1[propertyName];
        let value2 = object2[propertyName];

        if (value1 < value2) {
          return -1;
        } else if (value1 > value2) {
          return 1;
        } else {
          return 0;
        }
      }
    },
    // 获取对象类型
    getObjectType(obj) {
      let toString = Object.prototype.toString
      let map = {
        '[object Boolean]': 'boolean',
        '[object Number]': 'number',
        '[object String]': 'string',
        '[object Function]': 'function',
        '[object Array]': 'array',
        '[object Date]': 'date',
        '[object RegExp]': 'regExp',
        '[object Undefined]': 'undefined',
        '[object Null]': 'null',
        '[object Object]': 'object',
      }
      if (obj instanceof Element) {
        return 'element'
      }
      return map[Object.prototype.toString.call(obj)]
    },
    isNumber(obj) {
      return this.getObjectType(obj) == 'number'
    },
    isString(obj) {
      return this.getObjectType(obj) == 'string'
    },
    isArray(obj) {
      return this.getObjectType(obj) == 'array'
    },
    hasOwn(obj, key) {
      return Object.prototype.hasOwnProperty.call(obj, key)
    },
    isNotBlank(val) {
      return !this.isBlank(val)
    },
    isNotNull(val) {
      return !this.isNull(val)
    },
    isNull(val) {
      // 特殊判断
      if (val && parseInt(val) === 0) return false
      const list = ['$parent']
      if (val instanceof Date || typeof val === 'boolean' || typeof val === 'number') return false
      if (val instanceof Array) {
        if (val.length === 0) return true
      } else if (val instanceof Object) {
        val = this.deepClone(val)
        list.forEach((ele) => {
          delete val[ele]
        })
        for (let o in val) {
          return false
        }
        return true
      } else {
        if (val === 'null' || val == null || val === 'undefined' || val === undefined || val === '') {
          return true
        }
        return false
      }
      return false
    },
    // 对象深拷贝
    deepClone(data) {
      let type = this.getObjectType(data)
      let obj
      if (type === 'array') {
        obj = []
      } else if (type === 'object') {
        obj = {}
      } else {
        // 不再具有下一层次
        return data
      }
      if (type === 'array') {
        for (let i = 0, len = data.length; i < len; i++) {
          data[i] = (() => {
            if (data[i] === 0) {
              return data[i]
            }
            return data[i]
          })()
          if (data[i]) {
            delete data[i].$parent
          }
          obj.push(this.deepClone(data[i]))
        }
      } else if (type === 'object') {
        for (let key in data) {
          if (data) {
            delete data.$parent
          }
          obj[key] = this.deepClone(data[key])
        }
      }
      return obj
    },
    // 合并json
    mergeObject() {
      let target = arguments[0] || {}
      let deep = false
      let arr = Array.prototype.slice.call(arguments)
      let i = 1
      let options, src, key, copy
      let isArray = false
      if (typeof target === 'boolean') {
        deep = target
        i++
        target = arguments[1]
      }
      for (; i < arr.length; i++) {
        // 循环传入的对象数组
        if ((options = arr[i]) != null) {
          // 如果当前值不是null，如果是null不做处理
          for (key in options) {
            // for in循环对象中key
            copy = options[key]
            src = target[key]
            // 如果对象中value值任然是一个引用类型
            if (deep && (Object.prototype.toString.call(copy) === '[object Object]' || (isArray = Object.prototype.toString.call(copy) == '[object Array]'))) {
              if (isArray) {
                // 如果引用类型是数组
                // 如果目标对象target存在当前key，且数据类型是数组，那就还原此值，如果不是就定义成一个空数组;
                src = Object.prototype.toString.call(src) === '[object Array]' ? src : []
              } else {
                // 如果目标对象target存在当前key，且数据类型是对象，那就还原此值，如果不是就定义成一个空对象;
                src = Object.prototype.toString.call(src) === '[object Object]' ? src : {}
              }
              // 引用类型就再次调用extend，递归，直到此时copy是一个基本类型的值。
              target[key] = this.mergeObject(deep, src, copy)
            } else if (copy !== undefined && copy !== src) {
              // 如果这个值是基本值类型，且不是undefined
              target[key] = copy
            }
          }
        }
      }
      return target
    },
    // 获取dom在屏幕中的top和left
    getDomTopLeftById(id) {
      let dom = document.getElementById(id)
      let top = 0
      let left = 0
      if (dom != null) {
        top = dom.getBoundingClientRect().top
        left = dom.getBoundingClientRect().left
      }
      return { top: top, left: left }
    },
    objToOne(obj) {
      let tmpData = {}
      for (let index in obj) {
        if (typeof obj[index] == 'object' && !this.isArrayFn(obj[index])) {
          let resObj = this.objToOne(obj[index])
          Object.assign(tmpData, resObj) // 这里使用对象合并
        } else {
          tmpData[index] = obj[index]
        }
      }
      return tmpData
    },
    isArrayFn(value) {
      if (typeof Array.isArray === "function") {
        return Array.isArray(value);
      } else {
        return Object.prototype.toString.call(value) === "[object Array]";
      }
    },
    isObjectFn(value) {
      return Object.prototype.toString.call(value) === "[object Object]";
    },
    urlEncode(val) {
      return encodeURIComponent(val)
    },
    urlDecode(val) {
      return decodeURIComponent(val)
    },
    urlEncodeObject(obj, ingoreFields) {
      if (Object.prototype.toString.call(obj) != '[object Object]') {
        return obj
      }
      let result = {}
      for (let key in obj) {
        if (this.isBlank(obj[key])) {
          continue
        }
        if (ingoreFields != null && ingoreFields.indexOf(key) >= 0) {
          result[key] = obj[key]
        } else {
          result[key] = this.urlEncode(obj[key])
        }
      }
      return result
    },
    // 查询echarts 数据
    queryEchartsData(params) {
      const queryParams = this.toEchartsDataQueryParams(params)
      return new Promise(async (resolve) => {
        let data
        try {
          data = await getDashboardData(queryParams)
        } catch {
          // 取数失败：宿主请求封装已提示，匿名分享由分享页处理；不 resolve，组件保留上一次的数据
          return
        }
        const analysisData = this.analysisChartsData(params, data || []);
        resolve(analysisData)
      })
    },
    /**
     * 将url参数解析到图表参数中
     * 1. tenantCode=aaa
     * 2. [setCode].tenantCode=aaa
     * 判断是否有点(.)
     *  a. 没有 -> 把所有的参数全部给插入contextData
     *  b. 有 ->   点前缀的值去匹配相同的值再把对应的值插入contextData
     *
     * **/
    toEchartsDataQueryParams(params) {
      const queryParams = this.deepClone(params)
      const query = this.$route.query
      if (!this.isIncludePoints(query)) {
        queryParams.contextData = {...queryParams.contextData, ...query}
      } else {
        Object.keys(query).forEach(item => {
          if (item.indexOf('.') > -1) {
            const obj = {}
            const key1 = item.split('.')[0]
            const key2 = item.split('.')[1]
            obj[key2] = query[item]
            if (queryParams.setCode == key1) {
              const newObj = {...queryParams.contextData, ...obj}
              queryParams.contextData = newObj
            }
          }
        })
      }

      return queryParams
    },
    // 判断对象是否包含点
    isIncludePoints(query) {
      let isPoints = false
      Object.keys(query).forEach(item => {
        if (item.indexOf('.') > -1) {
          isPoints = true
        }
      })
      return isPoints
    },
    // 解析不同图标的数据
    analysisChartsData(params, data) {
      // widget-barchart 柱线图、widget-linechart 折线图、 widget-barlinechart 柱线图
      // widget-piechart 饼图、widget-funnel 漏斗图
      // widget-text 文本框
      // widge-table 表格(数据不要转)
      // widget-stackchart 堆叠图
      // widget-heatmap 热力图
      // widget-mapline 中国地图-路线图
      // widget-radar 雷达图
      // widget-select 下拉框
      // widget-stackMoreShowChart 堆叠多显图
      const chartType = params.chartType
      if (
        chartType == "widget-barchart" ||
        chartType == "widget-linechart" ||
        chartType == "widget-barlinechart" ||
        chartType == "widget-scatter"
      ) {
        return this.barOrLineChartFn(params.chartProperties, data);
      } else if (
        chartType == "widget-piechart" ||
        chartType == "widget-funnel" ||
        chartType == "widget-scale"
      ) {
        return this.piechartFn(params.chartProperties, data);
      } else if (chartType == "widget-text") {
        return this.widgettext(params.chartProperties, data)
      } else if (chartType == "widget-calendar") {
        return this.widgetcalendar(params.chartProperties, data)
      } else if (chartType == "widget-stackchart") {
        return this.stackChartFn(params.chartProperties, data)
      } else if (chartType == "widget-coord") {
        return this.coordChartFn(params.chartProperties, data)
      } else if (chartType == "widget-linemap") {
        return this.linemapChartFn(params.chartProperties, data)
      } else if (chartType == "widget-radar") {
        return this.radarChartFn(params.chartProperties, data)
      } else if (chartType == "widget-select") {
        return this.selectChartFn(params.chartProperties, data)
      } else if (chartType == "widget-mapv2chart") {
        return this.mapLLChartFn(params.chartProperties, data)
      } else if (chartType == "widget-stackMoreShowChart") {
        return this.stackMoreShowFn(params.chartProperties, data);
      } else if (chartType == "widget-videoMonitor") {
        return this.widgetVideoMonitor(params.chartProperties, data);
      } else {
        return data
      }
    },
    // 柱状图、折线图、柱线图
    barOrLineChartFn(chartProperties, data) {
      const analysisData = {};
      const xAxisList = [];
      const series = [];
      for (const key in chartProperties) {
        const obj = {};
        const seriesData = [];
        const value = chartProperties[key];
        obj["type"] = value;
        obj["name"] = key;
        for (let i = 0; i < data.length; i++) {
          if (value.startsWith("xAxis")) {
            // 代表为x轴
            xAxisList[i] = data[i][key];
          } else {
            // 其他的均为series展示数据
            seriesData[i] = data[i][key];
          }
        }
        obj["data"] = seriesData;
        if (!obj["type"].startsWith("xAxis")) {
          series.push(obj);
        }
      }
      analysisData["xAxis"] = xAxisList;
      analysisData["series"] = series;
      return analysisData;
    },
    //堆叠图
    stackChartFn(chartProperties, data) {
      const analysisData = {};
      const series = [];
      //全部字段字典值
      const types = Object.values(chartProperties)
      //x轴字段、y轴字段名
      const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
      const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
      const dataField = Object.keys(chartProperties)[types.indexOf('bar')]
      //x轴数值去重，y轴去重
      const xAxisList = this.setUnique(data.map(item => item[xAxisField]))
      const yAxisList = this.setUnique(data.map(item => item[yAxisField]))
      const dataGroup = this.setGroupBy(data, yAxisField)
      for (const key in chartProperties) {
        if (chartProperties[key] !== 'yAxis' && !chartProperties[key].startsWith('xAxis')) {
          Object.keys(dataGroup).forEach(item => {
            const data = new Array(xAxisList.length).fill(0)
            dataGroup[item].forEach(res => {
              data[xAxisList.indexOf(res[xAxisField])] = res[key]
            })
            series.push({
              name: yAxisList[item],
              type: chartProperties[key],
              data: data,
            })
          })
        }
      }
      analysisData["xAxis"] = xAxisList;
      analysisData["series"] = series;
      return analysisData;
    },
    // 饼图、漏斗图
    piechartFn(chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "name") {
            obj["name"] = data[i][key];
          } else {
            obj["value"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    widgettext(chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "name") {
          } else {
            obj["value"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    widgetcalendar (chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "date") {
            obj["date"] = data[i][key];
          } else {
            obj["data"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    widgetVideoMonitor (chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "name") {
            obj["name"] = data[i][key];
          } else {
            obj["src"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    // 坐标系数据解析
    coordChartFn(chartProperties, data) {
      const analysisData = {};
      let series = [];
      //全部字段字典值
      const types = Object.values(chartProperties)
      //x轴字段、y轴字段、数值字段名
      const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
      const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
      const dataField = Object.keys(chartProperties)[types.indexOf('series')]
      //x轴数值去重，y轴去重
      const xAxisList = this.setUnique(data.map(item => item[xAxisField]))
      const yAxisList = this.setUnique(data.map(item => item[yAxisField]))
      analysisData["xAxis"] = xAxisList;
      analysisData["yAxis"] = yAxisList;
      for (const i in data) {
        series[i] = [data[i][xAxisField], data[i][yAxisField], data[i][dataField]];
      }
      analysisData["series"] = series;
      return analysisData;
    },
    // 中国地图。路线图数据解析，适合source、target、value
    linemapChartFn(chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "source") {
            obj["source"] = data[i][key];
          } else if (value === "target") {
            obj["target"] = data[i][key];
          } else {
            obj["value"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    // 雷达图
    radarChartFn(chartProperties, data) {
      const analysisData = {};
      // 字段名
      const radarField = [];
      let nameField;
      for (const key in chartProperties) {
        if (chartProperties[key] == 'radar') {
          radarField.push(key)
        }
        if (chartProperties[key] == 'name') {
          nameField = key;
        }
      }
      // 拿到数值
      analysisData["name"] = nameField;
      analysisData["keys"] = radarField;
      analysisData["value"] = data;
      return analysisData;
    },
    // 下拉框
    selectChartFn(chartProperties, data) {
      let valueField;
      let labelField;
      for (const key in chartProperties) {
        if (chartProperties[key] == "value") {
          valueField = key;
        }
        if (chartProperties[key] == "label") {
          labelField = key;
        }
      }
      if (valueField == null && labelField != null) {
        valueField = labelField;
      }
      if (labelField == null && valueField != null) {
        labelField = valueField
      }
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        obj["value"] = data[i][valueField];
        obj["label"] = data[i][labelField];
        analysisData.push(obj);
      }
      return analysisData;
    },
    // 地图带经纬度数据解析
    mapLLChartFn(chartProperties, data) {
      const analysisData = [];
      for (let i = 0; i < data.length; i++) {
        const obj = {};
        for (const key in chartProperties) {
          const value = chartProperties[key];
          if (value === "name") {
            obj["name"] = data[i][key];
          } else if (value === "longitude") {
            obj["longitude"] = Number(data[i][key]);
          } else if (value === "latitude") {
            obj["latitude"] = Number(data[i][key]);
          } else {
            obj["value"] = data[i][key];
          }
        }
        analysisData.push(obj);
      }
      return analysisData;
    },
    // 堆叠图多显示
    stackMoreShowFn(chartProperties, data) {
      const analysisData = {};
      //全部字段字典值
      const types = Object.values(chartProperties)
      //x轴字段、y轴字段名、数值
      const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
      const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
      const bar = Object.keys(chartProperties)[types.indexOf('bar')]
      // 显示值1、显示值2
      const display1 = Object.keys(chartProperties)[types.indexOf('display1')]
      const display2 = Object.keys(chartProperties)[types.indexOf('display2')]
      const displayName = [display1, display2, bar];
      const legendName = [];
      const axisList = Array.from(new Set(data.map((item) => item[xAxisField])))
      const names = Array.from(new Set(data.map((item) => item[yAxisField])))
      const dataValue = []
      for (let i = 0; i < names.length; i++) {
        const list = []
        const name = names[i]
        for (let j = 0; j < axisList.length; j++) {
          const date = axisList[j]
          const find = data.find((item) => item[xAxisField] == date && item[yAxisField] == name)
          if (find) {
            list.push({data: find[bar], display1: find[display1], display2: find[display2]})
          } else {
            list.push({})
          }
        }
        legendName.push(name)
        dataValue.push({prod: name, list: list})
      }
      analysisData['displayName'] = displayName;
      analysisData['legendName'] = legendName;
      analysisData['xAxis'] = axisList;
      analysisData['series'] = dataValue;
      return analysisData;
    },
    setUnique(arr) {
      let newArr = [];
      arr.forEach(item => {
        return newArr.includes(item) ? '' : newArr.push(item);
      });
      return newArr;
    },
    setGroupBy(array, name) {
      const groups = {}
      array.forEach(function (o) {
        const group = JSON.stringify(o[name])
        groups[group] = groups[group] || []
        groups[group].push(o)
      })
      return Object.keys(groups).map(function (group) {
        return groups[group]
      })
    }
  }
}
