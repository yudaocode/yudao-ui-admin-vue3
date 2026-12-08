import request from '@/config/axios'

/** 工作项标签新增/修改 Request VO */
export interface PmsWorkItemLabelSaveReqVO {
  id?: number // 标签编号
  name: string // 标签名称
  color: string // 标签颜色
}

/** 工作项标签 Response VO */
export interface PmsWorkItemLabelRespVO {
  id: number // 标签编号
  name: string // 标签名称
  color: string // 标签颜色
  createTime: number // 创建时间
}

/** 查询工作项标签列表 */
export const getWorkItemLabelList = async (name?: string) => {
  return await request.get<PmsWorkItemLabelRespVO[]>({
    url: '/pms/pm/work-item-label/list',
    params: { name }
  })
}

/** 新增工作项标签 */
export const createWorkItemLabel = async (data: PmsWorkItemLabelSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/work-item-label/create', data })
}

/** 修改工作项标签 */
export const updateWorkItemLabel = async (data: PmsWorkItemLabelSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/work-item-label/update', data })
}

/** 删除工作项标签 */
export const deleteWorkItemLabel = async (id: number) => {
  return await request.delete<boolean>({ url: '/pms/pm/work-item-label/delete', params: { id } })
}
