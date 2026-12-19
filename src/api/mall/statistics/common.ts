/** 数据对照 Response VO */
export interface DataComparisonRespVO<T> {
  value: T // 当前数据
  reference: T // 参照数据
}
