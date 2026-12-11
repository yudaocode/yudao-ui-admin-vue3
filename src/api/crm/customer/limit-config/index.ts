import request from '@/config/axios'
import type { DeptSimpleRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

/** 客户限制配置分页 Request VO */
export interface CrmCustomerLimitConfigPageReqVO extends PageParam {
  type?: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
}

/** 客户限制配置 Response VO */
export interface CrmCustomerLimitConfigRespVO {
  id: number // 编号
  type: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[] // 规则适用人群
  deptIds?: number[] // 规则适用部门
  maxCount: number // 数量上限
  dealCountEnabled?: boolean // 成交客户是否占有拥有客户数
  users?: UserSimpleRespVO[] // 规则适用人群名称
  depts?: DeptSimpleRespVO[] // 规则适用部门名称
  createTime: Date // 创建时间
}

/** 客户限制配置新增/修改 Request VO */
export interface CrmCustomerLimitConfigSaveReqVO {
  id?: number // 编号
  type: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[] // 规则适用人群
  deptIds?: number[] // 规则适用部门
  maxCount: number // 数量上限
  dealCountEnabled?: boolean // 成交客户是否占有拥有客户数（当 type = 1 时）
}

/**
 * 客户限制配置类型
 */
export enum LimitConfType {
  /**
   * 拥有客户数限制
   */
  CUSTOMER_QUANTITY_LIMIT = 1,
  /**
   * 锁定客户数限制
   */
  CUSTOMER_LOCK_LIMIT = 2
}

/** 查询客户限制配置分页 */
export const getCustomerLimitConfigPage = async (params: CrmCustomerLimitConfigPageReqVO) => {
  return await request.get<PageResult<CrmCustomerLimitConfigRespVO[]>>({
    url: `/crm/customer-limit-config/page`,
    params
  })
}

/** 查询客户限制配置 */
export const getCustomerLimitConfig = async (id: number) => {
  return await request.get<CrmCustomerLimitConfigRespVO>({
    url: `/crm/customer-limit-config/get?id=` + id
  })
}

/** 新增客户限制配置 */
export const createCustomerLimitConfig = async (data: CrmCustomerLimitConfigSaveReqVO) => {
  return await request.post<number>({ url: `/crm/customer-limit-config/create`, data })
}

/** 更新客户限制配置 */
export const updateCustomerLimitConfig = async (data: CrmCustomerLimitConfigSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/customer-limit-config/update`, data })
}

/** 删除客户限制配置 */
export const deleteCustomerLimitConfig = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/customer-limit-config/delete?id=` + id })
}
