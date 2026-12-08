import request from '@/config/axios'

/** CRM 合同配置 Response VO */
export interface CrmContractConfigRespVO {
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** CRM 合同配置 Request VO */
export interface CrmContractConfigSaveReqVO {
  notifyEnabled?: boolean // 是否开启提前提醒
  notifyDays?: number // 提前提醒天数
}

/** 获取合同配置 */
export const getContractConfig = async () => {
  return await request.get<CrmContractConfigRespVO>({ url: `/crm/contract-config/get` })
}

/** 更新合同配置 */
export const saveContractConfig = async (data: CrmContractConfigSaveReqVO) => {
  return await request.put<boolean>({ url: `/crm/contract-config/save`, data })
}
