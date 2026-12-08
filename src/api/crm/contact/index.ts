import request from '@/config/axios'

/** CRM 联系人分页 Request VO */
export interface CrmContactPageReqVO extends PageParam {
  name?: string // 姓名
  customerId?: number // 客户编号
  mobile?: string // 手机号
  telephone?: string // 电话
  email?: string // 电子邮箱
  qq?: number // QQ
  wechat?: string // 微信
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  businessId?: number // 商机编号
}

/** CRM 联系人 Response VO */
export interface CrmContactRespVO {
  id: number // 主键
  name?: string // 联系人姓名
  customerId?: number // 客户编号
  customerName?: string // 客户名字
  contactLastTime?: Date // 最后跟进时间
  contactLastContent?: string // 最后跟进内容
  contactNextTime?: Date // 下次联系时间
  ownerUserId?: number // 负责人编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  mobile?: string // 手机号
  telephone?: string // 电话
  email?: string // 电子邮箱
  qq?: number // QQ
  wechat?: string // 微信
  areaId?: number // 地区编号
  areaName?: string // 地区名
  detailAddress?: string // 地址
  sex?: number // 性别
  master?: boolean // 是否关键决策人
  post?: string // 职位
  parentId?: number // 直属上级
  parentName?: string // 直属上级名
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** CRM 联系人创建/更新 Request VO */
export interface CrmContactSaveReqVO {
  id?: number // 主键
  name: string // 姓名
  customerId: number // 客户编号
  contactNextTime?: Date // 下次联系时间
  ownerUserId: number // 负责人用户编号
  mobile?: string // 手机号
  telephone?: string // 电话
  qq?: number // QQ
  wechat?: string // 微信
  email?: string // 电子邮箱
  areaId?: number // 地区编号
  detailAddress?: string // 地址
  sex?: number // 性别
  master?: boolean // 是否关键决策人
  post?: string // 职位
  parentId?: number // 直属上级
  remark?: string // 备注
  businessId?: number // 关联商机 ID
}

/** CRM 联系人转移 Request VO */
export interface CrmContactTransferReqVO {
  id: number // 联系人编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别
}

/** CRM 联系人商机 Request VO */
export interface CrmContactBusinessReqVO {
  contactId: number // 联系人编号
  businessIds: number[] // 商机编号数组
}

/** CRM 联系人商机 Request VO */
export interface CrmContactBusiness2ReqVO {
  businessId: number // 商机编号
  contactIds: number[] // 联系人编号数组
}

/** 查询 CRM 联系人列表 */
export const getContactPage = async (params: CrmContactPageReqVO) => {
  return await request.get<PageResult<CrmContactRespVO[]>>({ url: `/crm/contact/page`, params })
}

/** 查询 CRM 联系人列表，基于指定客户 */
export const getContactPageByCustomer = async (params: CrmContactPageReqVO) => {
  return await request.get<PageResult<CrmContactRespVO[]>>({
    url: `/crm/contact/page-by-customer`,
    params
  })
}

/** 查询 CRM 联系人列表，基于指定商机 */
export const getContactPageByBusiness = async (params: CrmContactPageReqVO) => {
  return await request.get<PageResult<CrmContactRespVO[]>>({
    url: `/crm/contact/page-by-business`,
    params
  })
}

/** 查询 CRM 联系人详情 */
export const getContact = async (id: number) => {
  return await request.get<CrmContactRespVO>({ url: `/crm/contact/get?id=` + id })
}

/** 新增 CRM 联系人 */
export const createContact = async (data: CrmContactSaveReqVO) => {
  return await request.post<number>({ url: `/crm/contact/create`, data })
}

/** 修改 CRM 联系人 */
export const updateContact = async (data: CrmContactSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/contact/update`, data })
}

/** 删除 CRM 联系人 */
export const deleteContact = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/contact/delete?id=` + id })
}

/** 导出 CRM 联系人 Excel */
export const exportContact = async (params: CrmContactPageReqVO) => {
  return await request.download<Blob>({ url: `/crm/contact/export-excel`, params })
}

/** 获得 CRM 联系人列表（精简） */
export const getSimpleContactList = async () => {
  return await request.get<CrmContactRespVO[]>({ url: `/crm/contact/simple-all-list` })
}

/** 获得 CRM 联系人列表，基于指定客户 */
export const getContactListByCustomer = async (customerId: number) => {
  return await request.get<CrmContactRespVO[]>({
    url: `/crm/contact/list-by-customer`,
    params: { customerId }
  })
}

/** 批量新增联系人商机关联 */
export const createContactBusinessList = async (data: CrmContactBusinessReqVO) => {
  return await request.post<boolean>({ url: `/crm/contact/create-business-list`, data })
}

/** 批量新增联系人商机关联 */
export const createContactBusinessList2 = async (data: CrmContactBusiness2ReqVO) => {
  return await request.post<boolean>({ url: `/crm/contact/create-business-list2`, data })
}

/** 解除联系人商机关联 */
export const deleteContactBusinessList = async (data: CrmContactBusinessReqVO) => {
  return await request.delete<boolean>({ url: `/crm/contact/delete-business-list`, data })
}

/** 解除联系人商机关联 */
export const deleteContactBusinessList2 = async (data: CrmContactBusiness2ReqVO) => {
  return await request.delete<boolean>({ url: `/crm/contact/delete-business-list2`, data })
}

/** 联系人转移 */
export const transferContact = async (data: CrmContactTransferReqVO) => {
  return await request.put<boolean>({ url: '/crm/contact/transfer', data })
}
