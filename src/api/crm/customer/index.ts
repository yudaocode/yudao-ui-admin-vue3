import request from '@/config/axios'

/** CRM 客户分页 Request VO */
export interface CrmCustomerPageReqVO extends PageParam {
  name?: string // 客户名称
  mobile?: string // 手机
  industryId?: number // 所属行业
  level?: number // 客户等级
  source?: number // 客户来源
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  pool?: boolean // 是否为公海数据
  contactStatus?: number // 联系状态
  followUpStatus?: boolean // 跟进状态
}

/** CRM 客户 Response VO */
export interface CrmCustomerRespVO {
  id: number // 编号
  name: string // 客户名称
  followUpStatus: boolean // 跟进状态
  contactLastTime?: Date // 最后跟进时间
  contactLastContent?: string // 最后跟进内容
  contactNextTime?: Date // 下次联系时间
  ownerUserId?: number // 负责人的用户编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  lockStatus: boolean // 锁定状态
  dealStatus: boolean // 成交状态
  mobile?: string // 手机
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
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  poolDay?: number // 距离加入公海时间
}

/** CRM 客户新增/修改 Request VO */
export interface CrmCustomerSaveReqVO {
  id?: number // 编号
  name: string // 客户名称
  contactNextTime?: Date // 下次联系时间
  ownerUserId: number // 负责人的用户编号
  mobile?: string // 手机
  telephone?: string // 电话
  qq?: string // QQ
  wechat?: string // 微信
  email?: string // 邮箱
  areaId?: number // 地区编号
  detailAddress?: string // 详细地址
  industryId?: number // 所属行业
  level?: number // 客户等级，参见 CrmCustomerLevelEnum 枚举
  source?: number // 客户来源
  remark?: string // 备注
}

/** CRM 客户转移 Request VO */
export interface CrmCustomerTransferReqVO {
  id: number // 客户编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别
  toBizTypes?: number[] // 同时转移
}

/** CRM 客户锁定/解锁 Request VO */
export interface CrmCustomerLockReqVO {
  id?: number // 客户编号
  lockStatus?: boolean // 客户锁定状态
}

/** CRM 客户分配公海给对应负责人 Request VO */
export interface CrmCustomerDistributeReqVO {
  ids: number[] // 客户编号
  ownerUserId: number // 负责人
}

/** 客户导入 Request VO */
export interface CrmCustomerImportReqVO {
  file: File // Excel 文件
  updateSupport: boolean // 是否支持更新
  ownerUserId?: number // 负责人
}

/** 客户导入 Response VO */
export interface CrmCustomerImportRespVO {
  createCustomerNames: string[] // 创建成功的客户名数组
  updateCustomerNames: string[] // 更新成功的客户名数组
  failureCustomerNames: Record<string, string> // 导入失败的客户集合，key 为客户名，value 为失败原因
}

/** 查询客户列表 */
export const getCustomerPage = async (params: CrmCustomerPageReqVO) => {
  return await request.get<PageResult<CrmCustomerRespVO[]>>({ url: `/crm/customer/page`, params })
}

/** 进入公海客户提醒的客户列表 */
export const getPutPoolRemindCustomerPage = async (params: CrmCustomerPageReqVO) => {
  return await request.get<PageResult<CrmCustomerRespVO[]>>({
    url: `/crm/customer/put-pool-remind-page`,
    params
  })
}

/** 获得待进入公海客户数量 */
export const getPutPoolRemindCustomerCount = async () => {
  return await request.get<number>({ url: `/crm/customer/put-pool-remind-count` })
}

/** 获得今日需联系客户数量 */
export const getTodayContactCustomerCount = async () => {
  return await request.get<number>({ url: `/crm/customer/today-contact-count` })
}

/** 获得分配给我、待跟进的线索数量的客户数量 */
export const getFollowCustomerCount = async () => {
  return await request.get<number>({ url: `/crm/customer/follow-count` })
}

/** 查询客户详情 */
export const getCustomer = async (id: number) => {
  return await request.get<CrmCustomerRespVO>({ url: `/crm/customer/get?id=` + id })
}

/** 新增客户 */
export const createCustomer = async (data: CrmCustomerSaveReqVO) => {
  return await request.post<number>({ url: `/crm/customer/create`, data })
}

/** 修改客户 */
export const updateCustomer = async (data: CrmCustomerSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/customer/update`, data })
}

/** 更新客户的成交状态 */
export const updateCustomerDealStatus = async (id: number, dealStatus: boolean) => {
  return await request.put<boolean>({
    url: `/crm/customer/update-deal-status`,
    params: { id, dealStatus }
  })
}

/** 删除客户 */
export const deleteCustomer = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/customer/delete?id=` + id })
}

/** 导出客户 Excel */
export const exportCustomer = async (params: CrmCustomerPageReqVO) => {
  return await request.download<Blob>({ url: `/crm/customer/export-excel`, params })
}

/** 下载客户导入模板 */
export const importCustomerTemplate = () => {
  return request.download<Blob>({ url: '/crm/customer/get-import-template' })
}

/** 导入客户 */
export const handleImport = async (formData: FormData) => {
  return await request.upload<IResponse<CrmCustomerImportRespVO>>({
    url: `/crm/customer/import`,
    data: formData
  })
}

/** 客户列表 */
export const getCustomerSimpleList = async () => {
  return await request.get<CrmCustomerRespVO[]>({ url: `/crm/customer/simple-list` })
}

// ======================= 业务操作 =======================

/** 客户转移 */
export const transferCustomer = async (data: CrmCustomerTransferReqVO) => {
  return await request.put<boolean>({ url: '/crm/customer/transfer', data })
}

/** 锁定/解锁客户 */
export const lockCustomer = async (id: number, lockStatus: boolean) => {
  return await request.put<boolean>({ url: `/crm/customer/lock`, data: { id, lockStatus } })
}

/** 领取公海客户 */
export const receiveCustomer = async (ids: number[]) => {
  return await request.put<boolean>({
    url: '/crm/customer/receive',
    params: { ids: ids.join(',') }
  })
}

/** 分配公海给对应负责人 */
export const distributeCustomer = async (ids: number[], ownerUserId: number) => {
  return await request.put<boolean>({
    url: '/crm/customer/distribute',
    data: { ids: ids, ownerUserId }
  })
}

/** 客户放入公海 */
export const putCustomerPool = async (id: number) => {
  return await request.put<boolean>({ url: `/crm/customer/put-pool?id=${id}` })
}
