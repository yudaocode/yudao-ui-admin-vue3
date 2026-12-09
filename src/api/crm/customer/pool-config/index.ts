import request from '@/config/axios'

/** 客户公海规则 Response VO */
export interface CrmCustomerPoolConfigRespVO {
  enabled: boolean // 是否启用客户公海
  contactExpireDays?: number // 未跟进放入公海天数
  dealExpireDays?: number // 未成交放入公海天数
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** 客户公海配置新增/修改 Request VO */
export interface CrmCustomerPoolConfigSaveReqVO {
  enabled: boolean // 是否启用客户公海
  contactExpireDays?: number // 未跟进放入公海天数
  dealExpireDays?: number // 未成交放入公海天数
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** 查询客户公海规则设置 */
export const getCustomerPoolConfig = async () => {
  return await request.get<CrmCustomerPoolConfigRespVO>({ url: `/crm/customer-pool-config/get` })
}

/** 更新客户公海规则设置 */
export const saveCustomerPoolConfig = async (data: CrmCustomerPoolConfigSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/customer-pool-config/save`, data })
}
