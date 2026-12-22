import type { MesProWorkOrderPageReqVO } from '@/api/mes/pro/work-order'
import request from '@/config/axios'

/** MES 生产任务分页 Request VO */
export interface MesProTaskPageReqVO extends PageParam {
  code?: string // 任务编码
  name?: string // 任务名称
  workOrderId?: number // 生产工单编号
  routeId?: number // 工艺路线编号
  processId?: number // 工序编号
  workstationId?: number // 工作站编号
  status?: number // 任务状态
  statuses?: number[] // 任务状态列表（IN 查询）
  checkFlag?: boolean // 是否质检（关联工艺路线工序）
  createTime?: string[] // 创建时间
}

/** MES 生产任务新增/修改 Request VO */
export interface MesProTaskSaveReqVO {
  id?: number // 编号
  workOrderId?: number // 生产工单编号
  workstationId?: number // 工作站编号
  routeId?: number // 工艺路线编号
  processId?: number // 工序编号
  itemId?: number // 产品物料编号
  quantity?: number // 排产数量
  startTime?: Date // 开始生产时间
  duration?: number // 生产时长（工作日）
  endTime?: Date | number // 结束生产时间
  colorCode?: string // 甘特图显示颜色
  remark?: string // 备注
}

/** 甘特图数据项 Response VO */
export interface MesProGanttDataRespVO {
  id: string // 节点 ID（MesBizTypeConstants + '_' + 原始 ID）
  originalId?: number // 原始业务 ID（工单编号或任务编号，用于编辑回写）
  type?: number // 节点类型
  text?: string // 显示文本
  parent?: string // 父节点 ID
  workstation?: string // 工作站名称
  process?: string // 工序名称
  product?: string // 产品名称
  quantity?: number // 排产数量
  progress?: number // 完成进度（0~1）
  color?: string // 甘特图颜色
  startDate?: Date // 开始时间
  endDate?: Date // 结束时间
  duration?: number // 生产时长
}

/** MES 生产任务 Response VO */
export interface MesProTaskRespVO {
  id: number // 编号
  code?: string // 任务编码
  name?: string // 任务名称
  workOrderId?: number // 生产工单编号
  workOrderCode?: string // 工单编码
  workOrderName?: string // 工单名称
  workstationId?: number // 工作站编号
  workstationCode?: string // 工作站编码
  workstationName?: string // 工作站名称
  routeId?: number // 工艺路线编号
  processId?: number // 工序编号
  processName?: string // 工序名称
  itemId?: number // 产品物料编号
  itemCode?: string // 产品编码
  itemName?: string // 产品名称
  itemSpecification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 排产数量
  producedQuantity?: number // 已生产数量
  qualifyQuantity?: number // 合格品数量
  unqualifyQuantity?: number // 不良品数量
  changedQuantity?: number // 调整数量
  clientId?: number // 客户编号
  clientName?: string // 客户名称
  startTime?: Date // 开始生产时间
  duration?: number // 生产时长（工作日）
  endTime?: Date // 结束生产时间
  colorCode?: string // 甘特图显示颜色
  requestDate?: Date // 需求日期
  finishDate?: Date // 完成日期
  cancelDate?: Date // 取消日期
  status?: number // 任务状态
  checkFlag?: boolean // 是否质检（派生自工艺路线工序 checkFlag）
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询生产任务分页 */
export const getTaskPage = async (params: MesProTaskPageReqVO) => {
  return await request.get<PageResult<MesProTaskRespVO>>({ url: `/mes/pro/task/page`, params })
}

/** 查询生产任务 */
export const getTask = async (id: number) => {
  return await request.get<MesProTaskRespVO | null>({ url: `/mes/pro/task/get?id=` + id })
}

/** 新增生产任务 */
export const createTask = async (data: MesProTaskSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/task/create`, data })
}

/** 更新生产任务 */
export const updateTask = async (data: MesProTaskSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/task/update`, data })
}

/** 删除生产任务 */
export const deleteTask = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/task/delete?id=` + id })
}

/** 导出生产任务 Excel */
export const exportTask = async (params: MesProTaskPageReqVO) => {
  return await request.download({ url: `/mes/pro/task/export-excel`, params })
}

/** 查询甘特图任务列表 */
export const getGanttTaskList = async (params: MesProWorkOrderPageReqVO) => {
  return await request.get<MesProGanttDataRespVO[]>({ url: `/mes/pro/task/gantt-list`, params })
}
