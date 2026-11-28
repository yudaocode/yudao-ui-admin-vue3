/**
 * 大屏设计器用到的 AJ 字典（图表属性等），常量化。
 * 条目取自 AJ-Report 初始化 SQL 的 gaea_dict_item，同字典内按 sort 排序，形状为：{ id: 字典项值, text: 字典项名称, extend: 扩展项 }。
 */
interface DictItem {
  id: string
  text: string
  extend: string | null
}

const dictData: Record<string, DictItem[]> = {
  CHART_PROPERTIES: [
    { id: "xAxis", text: "x轴字段", extend: null },
    // 时间轴-分：源字典没有，按上游建议（I64MNA）补充，后端时间轴补全同步支持（AjDashboardTimeLineEnum.MINUTE）
    { id: "xAxis-minute", text: "时间轴-分", extend: null },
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
    { id: "xAxis-minute", text: "x轴时间轴-分", extend: null },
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
    { id: "xAxis-minute", text: "x轴时间轴-分", extend: null },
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
    // 路线图起点、终点的经纬度：有效时优先于按源端、目标端名称查内置坐标（海外、自定义地点）
    { id: "sourceLongitude", text: "源端经度", extend: null },
    { id: "sourceLatitude", text: "源端纬度", extend: null },
    { id: "targetLongitude", text: "目标端经度", extend: null },
    { id: "targetLatitude", text: "目标端纬度", extend: null },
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
  // 桑基图、矩形树图：本项目补充，源字典没有
  SANKEY_PROPERTIES: [
    { id: "source", text: "源节点", extend: null },
    { id: "target", text: "目标节点", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  TREEMAP_PROPERTIES: [
    { id: "path", text: "路径（/ 分隔各级）", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  // 树图：本项目补充，源字典没有
  TREE_PROPERTIES: [
    { id: "id", text: "节点编号", extend: null },
    { id: "parent", text: "父节点编号（空或 0 为根）", extend: null },
    { id: "name", text: "名称（可不选，按编号显示）", extend: null },
    { id: "value", text: "数值（可不选）", extend: null },
  ],
  // 统计图族：本项目补充，源字典没有；用途名与静态数据的键一致（见 core/charts/statChartData.ts）
  WATERFALL_PROPERTIES: [
    { id: "name", text: "名称", extend: null },
    { id: "value", text: "数值（期初为余额，其余为增减）", extend: null },
    { id: "type", text: "类型（期初 / 合计，可不选）", extend: null },
  ],
  GRAPH_PROPERTIES: [
    { id: "source", text: "源节点", extend: null },
    { id: "target", text: "目标节点（空为孤立节点）", extend: null },
    { id: "value", text: "连线权重", extend: null },
    { id: "category", text: "源节点分类", extend: null },
  ],
  BOXPLOT_PROPERTIES: [
    { id: "name", text: "分类", extend: null },
    { id: "value", text: "样本值（按样本计算四分位）", extend: null },
    { id: "min", text: "最小值", extend: null },
    { id: "q1", text: "下四分位 Q1", extend: null },
    { id: "median", text: "中位数", extend: null },
    { id: "q3", text: "上四分位 Q3", extend: null },
    { id: "max", text: "最大值", extend: null },
  ],
  CANDLESTICK_PROPERTIES: [
    { id: "name", text: "日期", extend: null },
    { id: "open", text: "开盘", extend: null },
    { id: "close", text: "收盘", extend: null },
    { id: "low", text: "最低", extend: null },
    { id: "high", text: "最高", extend: null },
  ],
  CALENDAR_HEATMAP_PROPERTIES: [
    { id: "date", text: "日期", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  PARALLEL_PROPERTIES: [
    { id: "name", text: "折线名称", extend: null },
    { id: "axis", text: "坐标轴（可多选，按字段顺序）", extend: null },
  ],
  THEME_RIVER_PROPERTIES: [
    { id: "date", text: "日期", extend: null },
    { id: "value", text: "数值", extend: null },
    { id: "name", text: "主题", extend: null },
  ],
  POLAR_BAR_PROPERTIES: [
    { id: "name", text: "名称", extend: null },
    { id: "value", text: "数值", extend: null },
  ],
  NOTIFICATION_PROPERTIES: [
    { id: "title", text: "标题", extend: null },
    { id: "message", text: "内容", extend: null },
    { id: "type", text: "类型", extend: null },
  ],
}

export default dictData
