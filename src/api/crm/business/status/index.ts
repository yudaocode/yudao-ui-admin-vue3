import request from '@/config/axios'

/** 商机状态组新增/修改 Request VO */
export interface CrmBusinessStatusSaveReqVO {
  id?: number // 主键
  name: string // 状态类型名
  deptIds?: number[] // 使用的部门编号
  statuses: {
    id?: number // 状态编号
    name: string // 状态名
    percent: number // 赢单率
    sort?: number // 排序
  }[] // 商机状态集合
}

/** 商机状态组 Response VO */
export interface CrmBusinessStatusRespVO {
  id: number // 状态组编号
  name: string // 状态组名字
  deptIds: number[] // 使用的部门编号
  deptNames: string[] // 使用的部门名称
  creator: string // 创建人
  createTime: Date // 创建时间
  statuses: CrmBusinessStatusStatusRespVO[] // 状态集合
}

/** 商机状态 Response VO */
export interface CrmBusinessStatusStatusRespVO {
  id: number // 状态编号
  name: string // 状态名
  percent: number // 赢单率
  sort: number // 排序
}

/** 商机状态组表单中的状态行（含前端展示用的结束状态） */
export interface BusinessStatusFormItem {
  id?: number // 状态编号
  name: string // 状态名
  percent?: number // 赢单率
  endStatus?: number // 结束状态，仅前端展示
  key?: string // 阶段标识，仅前端展示
}

export const DEFAULT_STATUSES = [
  {
    endStatus: 1,
    key: '结束',
    name: '赢单',
    percent: 100
  },
  {
    endStatus: 2,
    key: '结束',
    name: '输单',
    percent: 0
  },
  {
    endStatus: 3,
    key: '结束',
    name: '无效',
    percent: 0
  }
] satisfies BusinessStatusFormItem[] // 默认商机状态

/** 查询商机状态分页 */
export const getBusinessStatusPage = async (params: PageParam) => {
  return await request.get<PageResult<CrmBusinessStatusRespVO>>({
    url: `/crm/business-status/page`,
    params
  })
}

/** 新增商机状态 */
export const createBusinessStatus = async (data: CrmBusinessStatusSaveReqVO) => {
  return await request.post<number>({ url: `/crm/business-status/create`, data })
}

/** 更新商机状态 */
export const updateBusinessStatus = async (data: CrmBusinessStatusSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/business-status/update`, data })
}

/** 查询商机状态 */
export const getBusinessStatus = async (id: number) => {
  return await request.get<CrmBusinessStatusRespVO | null>({
    url: `/crm/business-status/get?id=` + id
  })
}

/** 删除商机状态 */
export const deleteBusinessStatus = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/business-status/delete?id=` + id })
}

/** 查询商机状态组精简列表 */
export const getSimpleBusinessStatusTypeList = async () => {
  return await request.get<CrmBusinessStatusRespVO[]>({
    url: `/crm/business-status/type-simple-list`
  })
}

/** 查询指定商机状态组的状态列表 */
export const getSimpleBusinessStatusList = async (typeId: number) => {
  return await request.get<CrmBusinessStatusStatusRespVO[]>({
    url: `/crm/business-status/status-simple-list`,
    params: { typeId }
  })
}
