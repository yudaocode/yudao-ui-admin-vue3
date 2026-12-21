import request from '@/config/axios'

/** MES 生产任务投料分页 Request VO */
export interface MesProTaskIssuePageReqVO extends PageParam {
  taskId?: number // 生产任务编号
  workOrderId?: number // 生产工单编号
  itemId?: number // 产品物料编号
  sourceDocType?: string // 来源单据类型
  createTime?: string[] // 创建时间
}

/** MES 生产任务投料新增/修改 Request VO */
export interface MesProTaskIssueSaveReqVO {
  id?: number // 编号
  taskId: number // 生产任务编号
  workOrderId?: number // 生产工单编号
  workstationId?: number // 工作站编号
  sourceDocType?: string // 来源单据类型
  sourceDocId: number // 来源单据编号
  sourceLineId?: number // 来源单据行编号
  sourceDocCode?: string // 来源单据编码
  batchCode?: string // 投料批次
  itemId?: number // 产品物料编号
  unitMeasureId?: number // 单位编号
  issuedQuantity?: number // 总投料数量
  availableQuantity?: number // 当前可用数量
  usedQuantity?: number // 当前使用数量
  remark?: string // 备注
}

/** MES 生产任务投料 Response VO */
export interface MesProTaskIssueRespVO {
  id: number // 编号
  taskId?: number // 生产任务编号
  workOrderId?: number // 生产工单编号
  workstationId?: number // 工作站编号
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据编号
  sourceLineId?: number // 来源单据行编号
  sourceDocCode?: string // 来源单据编码
  batchCode?: string // 投料批次
  itemId?: number // 产品物料编号
  itemCode?: string // 产品编码
  itemName?: string // 产品名称
  itemSpecification?: string // 规格型号
  unitMeasureId?: number // 单位编号
  unitMeasureName?: string // 单位名称
  issuedQuantity?: number // 总投料数量
  availableQuantity?: number // 当前可用数量
  usedQuantity?: number // 当前使用数量
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产任务投料分页 */
export const getTaskIssuePage = async (params: MesProTaskIssuePageReqVO) => {
  return await request.get<PageResult<MesProTaskIssueRespVO>>({
    url: `/mes/pro/task-issue/page`,
    params
  })
}

/** 查询生产任务投料 */
export const getTaskIssue = async (id: number) => {
  return await request.get<MesProTaskIssueRespVO | null>({
    url: `/mes/pro/task-issue/get?id=` + id
  })
}

/** 新增生产任务投料 */
export const createTaskIssue = async (data: MesProTaskIssueSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/task-issue/create`, data })
}

/** 更新生产任务投料 */
export const updateTaskIssue = async (data: MesProTaskIssueSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/task-issue/update`, data })
}

/** 删除生产任务投料 */
export const deleteTaskIssue = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/task-issue/delete?id=` + id })
}

/** 按任务查询投料列表 */
export const getTaskIssueListByTask = async (taskId: number) => {
  return await request.get<MesProTaskIssueRespVO[]>({
    url: `/mes/pro/task-issue/list-by-task?taskId=` + taskId
  })
}
