import request from '@/config/axios'

/** MES 物料消耗记录行分页 Request VO */
export interface MesWmItemConsumeLinePageReqVO extends PageParam {
  feedbackId?: number // 报工记录编号
}

/** MES 物料消耗记录行 Response VO */
export interface MesWmItemConsumeLineRespVO {
  id: number // 编号
  consumeId: number // 消耗记录编号
  itemId: number // 物料编号
  quantity: number // 消耗数量
  batchId?: number // 批次编号
  batchCode?: string // 批次号
  remark?: string // 备注
  createTime?: Date // 创建时间
  itemCode?: string // 物资编码
  itemName?: string // 物资名称
  specification?: string // 规格型号
  unitName?: string // 单位
}

/** DONE @AI：itemconsume/line/index.ts 根据报工编号分页获取消耗行列表 */
export const getItemConsumeLinePage = async (params: MesWmItemConsumeLinePageReqVO) => {
  return request.get<PageResult<MesWmItemConsumeLineRespVO[]>>({
    url: '/mes/wm/item-consume-line/page',
    params
  })
}
