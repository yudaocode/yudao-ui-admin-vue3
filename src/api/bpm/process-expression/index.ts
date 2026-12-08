import request from '@/config/axios'

/** 流程表达式分页查询 Request VO */
export interface BpmProcessExpressionPageReqVO extends PageParam {
  name?: string // 表达式名字
  status?: number // 表达式状态
  createTime?: string[] // 创建时间
}

/** 流程表达式新增/修改 Request VO */
export interface BpmProcessExpressionSaveReqVO {
  id?: number // 编号
  name: string // 表达式名字
  status: number // 表达式状态
  expression: string // 表达式
}

/** 流程表达式 Response VO */
export interface BpmProcessExpressionRespVO {
  id: number // 编号
  name: string // 表达式名字
  status: number // 表达式状态
  expression: string // 表达式
  createTime?: string // 创建时间
}

/** 查询流程表达式分页 */
export const getProcessExpressionPage = async (params: BpmProcessExpressionPageReqVO) => {
  return await request.get<PageResult<BpmProcessExpressionRespVO[]>>({
    url: `/bpm/process-expression/page`,
    params
  })
}

/** 查询流程表达式详情 */
export const getProcessExpression = async (id: number) => {
  return await request.get<BpmProcessExpressionRespVO>({
    url: `/bpm/process-expression/get?id=` + id
  })
}

/** 新增流程表达式 */
export const createProcessExpression = async (data: BpmProcessExpressionSaveReqVO) => {
  return await request.post<number>({ url: `/bpm/process-expression/create`, data })
}

/** 修改流程表达式 */
export const updateProcessExpression = async (data: BpmProcessExpressionSaveReqVO) => {
  return await request.put<boolean>({ url: `/bpm/process-expression/update`, data })
}

/** 删除流程表达式 */
export const deleteProcessExpression = async (id: number) => {
  return await request.delete<boolean>({ url: `/bpm/process-expression/delete?id=` + id })
}

/** 导出流程表达式 Excel（后端暂无 export-excel 接口，沿用现有写法） */
export const exportProcessExpression = async (params: BpmProcessExpressionPageReqVO) => {
  return await request.download({ url: `/bpm/process-expression/export-excel`, params })
}
