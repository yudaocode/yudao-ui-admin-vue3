/**
 * 大屏组件的图表数据整形：把数据集接口返回的行数据，按 chartProperties（字段 → 用途）整理成各组件要的结构。
 * 从源 mixin 原样抽出（W3），都是不依赖组件实例的纯函数，函数体与原 mixin 方法一致，只把方法间的 this.xxx 调用改成直接调用。
 * T3：只导出入口 analysisChartsData（组件经 data/widgetData.ts 的 queryEchartsData 取数时调用），其余整形函数改为模块内函数；
 * 与组件同名或大小写不一致的 3 个改成同文件的 xxxChartFn 写法，setGroupBy 改为 groupRowsBy。按 chartType 分派的字符串是已存数据，不变。
 */
import { uniq } from 'lodash-es'
import type { AjDashboardChartReqVO, AjDashboardDataRespVO } from '@/api/report/ajreport/dashboard'

/** 字段名 -> 用途（xAxis、yAxis、name、value 等，见 designer/utils/chartProperties） */
type ChartProperties = Record<string, string>
/** 数据集返回的一行 */
type ChartRow = Record<string, any>

// 解析不同图标的数据
export function analysisChartsData(
  params: Pick<AjDashboardChartReqVO, 'chartType' | 'chartProperties'>,
  data: AjDashboardDataRespVO
) {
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
  // 下面分派到的图表类型取数结果都是行数组；其余类型（如表格可能返回 { total, data }）原样返回
  const chartProperties = params.chartProperties as ChartProperties
  const rows = data as ChartRow[]
  if (
    chartType == "widget-barchart" ||
    chartType == "widget-linechart" ||
    chartType == "widget-barlinechart" ||
    chartType == "widget-scatter"
  ) {
    return barOrLineChartFn(chartProperties, rows);
  } else if (
    chartType == "widget-piechart" ||
    chartType == "widget-funnel" ||
    chartType == "widget-scale"
  ) {
    return piechartFn(chartProperties, rows);
  } else if (chartType == "widget-text") {
    return textChartFn(chartProperties, rows)
  } else if (chartType == "widget-calendar") {
    return calendarChartFn(chartProperties, rows)
  } else if (chartType == "widget-stackchart") {
    return stackChartFn(chartProperties, rows)
  } else if (chartType == "widget-coord") {
    return coordChartFn(chartProperties, rows)
  } else if (chartType == "widget-linemap") {
    return linemapChartFn(chartProperties, rows)
  } else if (chartType == "widget-radar") {
    return radarChartFn(chartProperties, rows)
  } else if (chartType == "widget-select") {
    return selectChartFn(chartProperties, rows)
  } else if (chartType == "widget-mapv2chart") {
    return mapLLChartFn(chartProperties, rows)
  } else if (chartType == "widget-stackMoreShowChart") {
    return stackMoreShowFn(chartProperties, rows);
  } else if (chartType == "widget-videoMonitor") {
    return videoMonitorChartFn(chartProperties, rows);
  } else {
    return data
  }
}
// 柱状图、折线图、柱线图
function barOrLineChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {};
  const xAxisList: unknown[] = [];
  const series: ChartRow[] = [];
  for (const key in chartProperties) {
    const obj: ChartRow = {};
    const seriesData: unknown[] = [];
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
}
//堆叠图
function stackChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {};
  const series: ChartRow[] = [];
  //全部字段字典值
  const types = Object.values(chartProperties)
  //x轴字段、y轴字段名
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  //x轴数值去重，y轴去重
  const xAxisList = uniq(data.map(item => item[xAxisField]))
  const yAxisList = uniq(data.map(item => item[yAxisField]))
  const dataGroup = groupRowsBy(data, yAxisField)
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
}
// 饼图、漏斗图
function piechartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
function textChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
function calendarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
function videoMonitorChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
// 坐标系数据解析
function coordChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {};
  const series: unknown[][] = [];
  //全部字段字典值
  const types = Object.values(chartProperties)
  //x轴字段、y轴字段、数值字段名
  const xAxisField = Object.keys(chartProperties)[types.indexOf('xAxis')]
  const yAxisField = Object.keys(chartProperties)[types.indexOf('yAxis')]
  const dataField = Object.keys(chartProperties)[types.indexOf('series')]
  //x轴数值去重，y轴去重
  const xAxisList = uniq(data.map(item => item[xAxisField]))
  const yAxisList = uniq(data.map(item => item[yAxisField]))
  analysisData["xAxis"] = xAxisList;
  analysisData["yAxis"] = yAxisList;
  for (const i in data) {
    series[i] = [data[i][xAxisField], data[i][yAxisField], data[i][dataField]];
  }
  analysisData["series"] = series;
  return analysisData;
}
// 中国地图。路线图数据解析，适合source、target、value
function linemapChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
// 雷达图
function radarChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {};
  // 字段名
  const radarField: string[] = [];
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
}
// 下拉框
function selectChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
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
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
    obj["value"] = data[i][valueField];
    obj["label"] = data[i][labelField];
    analysisData.push(obj);
  }
  return analysisData;
}
// 地图带经纬度数据解析
function mapLLChartFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: ChartRow[] = [];
  for (let i = 0; i < data.length; i++) {
    const obj: ChartRow = {};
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
}
// 堆叠图多显示
function stackMoreShowFn(chartProperties: ChartProperties, data: ChartRow[]) {
  const analysisData: Record<string, unknown> = {};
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
  const legendName: unknown[] = [];
  const axisList = Array.from(new Set(data.map((item) => item[xAxisField])))
  const names = Array.from(new Set(data.map((item) => item[yAxisField])))
  const dataValue: ChartRow[] = []
  for (let i = 0; i < names.length; i++) {
    const list: ChartRow[] = []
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
}
function groupRowsBy(array: ChartRow[], name: string) {
  const groups: Record<string, ChartRow[]> = {}
  array.forEach(function (o) {
    const group = JSON.stringify(o[name])
    groups[group] = groups[group] || []
    groups[group].push(o)
  })
  return Object.keys(groups).map(function (group) {
    return groups[group]
  })
}
