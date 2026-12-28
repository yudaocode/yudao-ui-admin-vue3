import request from '@/config/axios'

/** 合同分页 Request VO */
export interface CrmContractPageReqVO extends PageParam {
  no?: string // 合同编号
  name?: string // 合同名称
  customerId?: number // 客户编号
  businessId?: number // 商机编号
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  auditStatus?: number // 审批状态，参见 CrmAuditStatusEnum 枚举
  expiryType?: number // 过期类型
  orderDate?: string[] // 下单日期
}

/** 合同 Response VO */
export interface CrmContractRespVO {
  id: number // 合同编号
  name: string // 合同名称
  no: string // 合同编号
  customerId: number // 客户编号
  customerName: string // 客户名称
  businessId?: number // 商机编号
  businessName?: string // 商机名称
  contactLastTime?: Date // 最后跟进时间
  ownerUserId?: number // 负责人的用户编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  processInstanceId?: string // 工作流编号
  auditStatus: number // 审批状态，参见 CrmAuditStatusEnum 枚举
  orderDate: Date // 下单日期
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  totalProductPrice?: number // 产品总金额
  discountPercent?: number // 整单折扣
  totalPrice?: number // 合同金额
  totalReceivablePrice?: number // 已回款金额
  signContactId?: number // 客户签约人编号
  signContactName?: string // 客户签约人
  signUserId?: number // 公司签约人
  signUserName?: string // 公司签约人
  remark?: string // 备注
  createTime: Date // 创建时间
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  updateTime: Date // 更新时间
  products?: {
    id: number // 编号
    productId: number // 产品编号
    productName: string // 产品名称
    productNo: string // 产品条码
    productUnit: number // 产品单位
    productPrice: number // 产品单价
    contractPrice: number // 合同价格
    count: number // 产品数量
    totalPrice: number // 总计价格
  }[] // 产品列表
}

/** 合同新增/修改 Request VO */
export interface CrmContractSaveReqVO {
  id?: number // 合同编号
  name: string // 合同名称
  customerId: number // 客户编号
  businessId?: number // 商机编号
  ownerUserId: number // 负责人的用户编号
  orderDate: Date // 下单日期
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  discountPercent: number // 整单折扣
  totalPrice?: number // 合同金额
  signContactId?: number // 客户签约人编号
  signUserId?: number // 公司签约人
  remark?: string // 备注
  products?: {
    productId: number // 产品编号
    productPrice: number // 产品单价
    contractPrice: number // 合同价格
    count: number // 产品数量
  }[] // 产品列表
}

/** 合同转移 Request VO */
export interface CrmContractTransferReqVO {
  id: number // 合同编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别，参见 CrmPermissionLevelEnum 枚举
}

/** 查询合同分页 */
export const getContractPage = async (params: CrmContractPageReqVO) => {
  return await request.get<PageResult<CrmContractRespVO>>({ url: `/crm/contract/page`, params })
}

/** 查询指定客户的合同分页 */
export const getContractPageByCustomer = async (params: CrmContractPageReqVO) => {
  return await request.get<PageResult<CrmContractRespVO>>({
    url: `/crm/contract/page-by-customer`,
    params
  })
}

/** 查询指定商机的合同分页 */
export const getContractPageByBusiness = async (params: CrmContractPageReqVO) => {
  return await request.get<PageResult<CrmContractRespVO>>({
    url: `/crm/contract/page-by-business`,
    params
  })
}

/** 查询合同 */
export const getContract = async (id: number) => {
  return await request.get<CrmContractRespVO>({ url: `/crm/contract/get?id=` + id })
}

/** 查询合同精简列表 */
export const getSimpleContractList = async (customerId: number) => {
  return await request.get<CrmContractRespVO[]>({
    url: `/crm/contract/simple-list?customerId=${customerId}`
  })
}

/** 新增合同 */
export const createContract = async (data: CrmContractSaveReqVO) => {
  return await request.post<number>({ url: `/crm/contract/create`, data })
}

/** 更新合同 */
export const updateContract = async (data: CrmContractSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/contract/update`, data })
}

/** 删除合同 */
export const deleteContract = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/contract/delete?id=` + id })
}

/** 导出合同 Excel */
export const exportContract = async (params: CrmContractPageReqVO) => {
  return await request.download<Blob>({ url: `/crm/contract/export-excel`, params })
}

/** 提交合同审批 */
export const submitContract = async (id: number) => {
  return await request.put<boolean>({ url: `/crm/contract/submit?id=${id}` })
}

/** 转移合同 */
export const transferContract = async (data: CrmContractTransferReqVO) => {
  return await request.put<boolean>({ url: '/crm/contract/transfer', data })
}

/** 查询待审核合同数量 */
export const getAuditContractCount = async () => {
  return await request.get<number>({ url: '/crm/contract/audit-count' })
}

/** 查询即将到期（提醒）的合同数量 */
export const getRemindContractCount = async () => {
  return await request.get<number>({ url: '/crm/contract/remind-count' })
}
