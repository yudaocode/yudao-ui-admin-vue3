// TODO @AI：这个字典？之前是后端加载么？？？有点奇怪？DONE：是，AJ 原版从后端字典表 gaea_dict_item 加载。这 17 组是写进 dashboard.json chartProperties 的配置协议值（前端按值整形数据、后端按值处理时间轴），宿主字典没有同语义的项（C04），所以留作前端常量；R3 删去了 support/dict.js 那层访问函数，数据集绑定面板 components/dynamicComponents.vue 按组名直接读这里
// TODO @AI：这里是不是要调整，使用系统自带的字典噢？？？（原在 support/dict.js，R3 随文件删除移到这里）DONE：不用，理由同上（C04）
/**
 * 大屏设计器用到的 AJ 字典（图表属性等），常量化。
 * 由 output/ajreport-p1/tools/gen-dict-data.mjs 从 AJ-Report 初始化 SQL 的 gaea_dict_item 解析生成，勿手改。
 * 条目形状沿用源接口：{ id: 字典项值, text: 字典项名称, extend: 扩展项 }，同字典内按 sort 排序。
 */
interface DictItem {
  id: string
  text: string
  extend: string | null
}

const dictData: Record<string, DictItem[]> = {
  CHART_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "xAxis-hour", text: "时间轴-时", extend: null },
    { id: "xAxis-day", text: "时间轴-天", extend: null },
    { id: "xAxis-month", text: "时间轴-月", extend: null },
    { id: "xAxis-year", text: "时间轴-年", extend: null },
    { id: "bar", text: "柱状", extend: null },
    { id: "line", text: "折线", extend: null },
    { id: "name", text: "饼图/仪表盘/气泡地图name", extend: null },
    { id: "value", text: "饼图/仪表盘/气泡地图value", extend: null },
    { id: "text", text: "文本数字", extend: null },
    { id: "yAxis", text: "y轴字段", extend: null },
  ],
  BAR_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "bar", text: "柱状", extend: null },
  ],
  LINE_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "line", text: "折线", extend: null },
  ],
  BAR_LINE_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "xAxis-hour", text: "x轴时间轴-时", extend: null },
    { id: "xAxis-day", text: "x轴时间轴-天", extend: null },
    { id: "xAxis-month", text: "x轴时间轴-月", extend: null },
    { id: "xAxis-year", text: "时间轴-年", extend: null },
    { id: "bar", text: "柱状", extend: null },
    { id: "line", text: "折线", extend: null },
  ],
  PIE_PROPERTIES: [
    { id: "name", text: "名称name", extend: null },
    { id: "value", text: "数值value", extend: null },
  ],
  STACK_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "xAxis-hour", text: "x轴时间轴-时", extend: null },
    { id: "xAxis-day", text: "x轴时间轴-天", extend: null },
    { id: "xAxis-month", text: "x轴时间轴-月", extend: null },
    { id: "xAxis-year", text: "时间轴-年", extend: null },
    { id: "yAxis", text: "y轴字段", extend: null },
    { id: "bar", text: "柱状", extend: null },
    { id: "line", text: "折线", extend: null },
  ],
  STACK_MORESHOW_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "yAxis", text: "y轴字段", extend: null },
    { id: "bar", text: "柱状", extend: null },
    { id: "display1", text: "显示值1", extend: null },
    { id: "display2", text: "显示值2", extend: null },
  ],
  COORD_PROPERTIES: [
    { id: "series", text: "数据", extend: null },
    { id: "xAxis", text: "X轴", extend: null },
    { id: "yAxis", text: "Y轴", extend: null },
  ],
  TEXT_PROPERTIES: [
    { id: "text", text: "文本数字", extend: null },
  ],
  SELECT_PROPERTIES: [
    { id: "label", text: "显示值", extend: null },
    { id: "value", text: "提交值", extend: null },
  ],
  RADAR_PROPERTIES: [
    { id: "name", text: "名称", extend: null },
    { id: "radar", text: "雷达顶点", extend: null },
  ],
  MAP_PROPERTIES: [
    { id: "name", text: "名称name", extend: null },
    { id: "value", text: "数值value", extend: null },
  ],
  MAP_V2_PROPERTIES: [
    { id: "name", text: "地址名称", extend: null },
    { id: "longitude", text: "经度坐标", extend: null },
    { id: "latitude", text: "维度坐标", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  SOUTAR_PROPERTIES: [
    { id: "source", text: "源端", extend: null },
    { id: "target", text: "目标端", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  SCATTER_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    { id: "scatter", text: "散点", extend: null },
  ],
  CALENDAR_PROPERTIES: [
    { id: "date", text: "日期", extend: null },
    { id: "data", text: "数据", extend: null },
  ],
  MONITOR_PROPERTIES: [
    { id: "src", text: "视频地址", extend: null },
    { id: "name", text: "视频名称", extend: null },
  ],
}

export default dictData
