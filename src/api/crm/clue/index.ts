import request from '@/config/axios'

/** 线索分页 Request VO */
export interface CrmCluePageReqVO extends PageParam {
  name?: string // 线索名称
  transformStatus?: boolean // 转化状态
  telephone?: string // 电话
  mobile?: string // 手机号
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  industryId?: number // 所属行业
  level?: number // 客户等级
  source?: number // 客户来源
  followUpStatus?: boolean // 跟进状态
  createTime?: string[] // 创建时间
}

/** 线索 Response VO */
export interface CrmClueRespVO {
  id: number // 编号，主键自增
  name: string // 线索名称
  followUpStatus: boolean // 跟进状态
  contactLastTime?: Date // 最后跟进时间
  contactLastContent?: string // 最后跟进内容
  contactNextTime?: Date // 下次联系时间
  ownerUserId?: number // 负责人编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  transformStatus: boolean // 转化状态
  customerId: number // 客户编号
  customerName: string // 客户名称
  mobile?: string // 手机号
  telephone?: string // 电话
  qq?: string // QQ
  wechat?: string // wechat
  email?: string // email
  areaId?: number // 地区编号
  areaName?: string // 地区名称
  detailAddress?: string // 详细地址
  industryId: number // 所属行业
  level: number // 客户等级
  source: number // 客户来源
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** CRM 线索创建/更新 Request VO */
export interface CrmClueSaveReqVO {
  id?: number // 编号
  name: string // 线索名称
  contactLastTime?: Date // 最后跟进时间
  contactNextTime?: Date // 下次联系时间
  ownerUserId: number // 负责人编号
  mobile?: string // 手机号
  telephone?: string // 电话
  qq?: string // QQ
  wechat?: string // 微信
  email?: string // 邮箱
  areaId?: number // 地区编号
  detailAddress?: string // 详细地址
  industryId?: number // 所属行业
  level?: number // 客户等级，参见 CrmCustomerLevelEnum 枚举
  source?: number // 客户来源
  description?: string // 客户描述
  remark?: string // 备注
}

/** 线索转移 Request VO */
export interface CrmClueTransferReqVO {
  id: number // 线索编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别，参见 CrmPermissionLevelEnum 枚举
}

/** 查询线索列表 */
export const getCluePage = async (params: CrmCluePageReqVO) => {
  return await request.get<PageResult<CrmClueRespVO[]>>({ url: `/crm/clue/page`, params })
}

/** 查询线索详情 */
export const getClue = async (id: number) => {
  return await request.get<CrmClueRespVO>({ url: `/crm/clue/get?id=` + id })
}

/** 新增线索 */
export const createClue = async (data: CrmClueSaveReqVO) => {
  return await request.post<number>({ url: `/crm/clue/create`, data })
}

/** 修改线索 */
export const updateClue = async (data: CrmClueSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/clue/update`, data })
}

/** 删除线索 */
export const deleteClue = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/clue/delete?id=` + id })
}

/** 导出线索 Excel */
export const exportClue = async (params: CrmCluePageReqVO) => {
  return await request.download<Blob>({ url: `/crm/clue/export-excel`, params })
}

/** 线索转移 */
export const transferClue = async (data: CrmClueTransferReqVO) => {
  return await request.put<boolean>({ url: '/crm/clue/transfer', data })
}

/** 线索转化为客户 */
export const transformClue = async (id: number) => {
  return await request.put<boolean>({ url: '/crm/clue/transform', params: { id } })
}

/** 获得分配给我的、待跟进的线索数量 */
export const getFollowClueCount = async () => {
  return await request.get<number>({ url: '/crm/clue/follow-count' })
}
