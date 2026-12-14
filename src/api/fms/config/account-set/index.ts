import request from '@/config/axios'

/** FMS 账套新增/修改 Request VO */
export interface FmsAccountSetSaveReqVO {
  id?: number // 账套编号
  companyCode: string // 公司编码
  companyName: string // 公司名称
  companyProfile?: string // 公司简介
  industry?: string // 所在行业
  location?: string // 所在地
  legalRepresentative?: string // 法人代表
  legalRepresentativeIdNumber?: string // 法人身份证号
  businessLicenseNumber?: string // 营业执照号
  organizationCode?: string // 组织机构代码
  remark?: string // 备注
  contactName?: string // 联系人
  officeTelephone?: string // 办公电话
  mobile?: string // 手机号码
  faxNumber?: string // 传真号码
  qqNumber?: string // QQ 号码
  email?: string // 邮箱
  otherContact?: string // 其他联系方式
  address?: string // 详细地址
}

/** FMS 账套初始化 Request VO */
export interface FmsAccountSetInitializeReqVO {
  accountSetId: number // 账套编号
  currencyCode: string // 本位币编码，参见 FmsCurrencyPresetEnum 枚举
  startTime: Date | number // 启用期间
  standard: number // 会计制度，参见 FmsAccountingStandardEnum 枚举
  level: number // 科目层级
  subjectCodeRule: string // 科目编码规则
  ledgerBalanceMode: number // 账簿余额方向模式，参见 FmsLedgerBalanceModeEnum 枚举
}

/** FMS 账套 Response VO */
export interface FmsAccountSetRespVO {
  id: number // 账套编号
  companyCode: string // 公司编码
  companyName: string // 公司名称
  companyProfile?: string // 公司简介
  industry?: string // 所在行业
  location?: string // 所在地
  legalRepresentative?: string // 法人代表
  legalRepresentativeIdNumber?: string // 法人身份证号
  businessLicenseNumber?: string // 营业执照号
  organizationCode?: string // 组织机构代码
  remark?: string // 备注
  contactName?: string // 联系人
  officeTelephone?: string // 办公电话
  mobile?: string // 手机号码
  faxNumber?: string // 传真号码
  qqNumber?: string // QQ 号码
  email?: string // 邮箱
  otherContact?: string // 其他联系方式
  address?: string // 详细地址
  currencyId?: number // 币种编号
  startTime?: Date // 启用期间
  standard?: number // 会计制度，参见 FmsAccountingStandardEnum 枚举
  initialized: boolean // 是否已初始化
  createTime: Date // 创建时间
  defaultStatus: boolean // 是否默认账套
  founder: boolean // 是否账套创建人
  level: number // 当前用户的成员权限级别，参见 FmsAccountUserLevelEnum 枚举
}

/** 查询当前用户的账套列表 */
export const getAccountSetList = async () => {
  return await request.get<FmsAccountSetRespVO[]>({ url: '/fms/config/account-set/list' })
}

/** 查询账套详情 */
export const getAccountSet = async (id: number) => {
  return await request.get<FmsAccountSetRespVO>({ url: '/fms/config/account-set/get?id=' + id })
}

/** 新增账套 */
export const createAccountSet = async (data: FmsAccountSetSaveReqVO) => {
  return await request.post<number>({ url: '/fms/config/account-set/create', data })
}

/** 更新账套 */
export const updateAccountSet = async (data: FmsAccountSetSaveReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/account-set/update', data })
}

/** 初始化账套 */
export const initializeAccountSet = async (data: FmsAccountSetInitializeReqVO) => {
  return await request.put<boolean>({ url: '/fms/config/account-set/initialize', data })
}
