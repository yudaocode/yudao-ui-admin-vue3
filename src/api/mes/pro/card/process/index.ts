import request from '@/config/axios'

/** MES 流转卡工序记录分页 Request VO */
export interface MesProCardProcessPageReqVO extends PageParam {
  cardId?: number // 流转卡编号
  processId?: number // 工序编号
  workstationId?: number // 工位编号
  userId?: number // 操作人编号
}

/** MES 流转卡工序记录新增/修改 Request VO */
export interface MesProCardProcessSaveReqVO {
  id?: number // 编号
  cardId: number // 流转卡编号
  sort?: number // 序号
  processId?: number // 工序编号
  inputTime?: Date // 进入工序时间
  outputTime?: Date // 出工序时间
  inputQuantity?: number // 投入数量
  outputQuantity?: number // 产出数量
  unqualifiedQuantity?: number // 不合格品数量
  workstationId?: number // 工位编号
  userId?: number // 操作人编号
  ipqcId?: number // 过程检验单编号
  remark?: string // 备注
}

/** MES 流转卡工序记录 Response VO */
export interface MesProCardProcessRespVO {
  id: number // 编号
  cardId?: number // 流转卡编号
  sort?: number // 序号
  processId?: number // 工序编号
  processCode?: string // 工序编码
  processName?: string // 工序名称
  inputTime?: Date // 进入工序时间
  outputTime?: Date // 出工序时间
  inputQuantity?: number // 投入数量
  outputQuantity?: number // 产出数量
  unqualifiedQuantity?: number // 不合格品数量
  workstationId?: number // 工位编号
  workstationCode?: string // 工位编码
  workstationName?: string // 工位名称
  userId?: number // 操作人编号
  nickname?: string // 操作人名称
  ipqcId?: number // 过程检验单编号
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询流转卡工序记录分页 */
export const getCardProcessPage = async (params: MesProCardProcessPageReqVO) => {
  return await request.get<PageResult<MesProCardProcessRespVO>>({
    url: `/mes/pro/card-process/page`,
    params
  })
}

/** 查询流转卡工序记录 */
export const getCardProcess = async (id: number) => {
  return await request.get<MesProCardProcessRespVO | null>({
    url: `/mes/pro/card-process/get?id=` + id
  })
}

/** 新增流转卡工序记录 */
export const createCardProcess = async (data: MesProCardProcessSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/card-process/create`, data })
}

/** 更新流转卡工序记录 */
export const updateCardProcess = async (data: MesProCardProcessSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/card-process/update`, data })
}

/** 删除流转卡工序记录 */
export const deleteCardProcess = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/card-process/delete?id=` + id })
}
