import request from '@/config/axios'

/** CRM 业绩目标设置分页 Request VO */
export interface CrmPerformanceConfigPageReqVO extends PageParam {
  objectId?: number // 目标对象编号
  objectType?: number // 目标对象类型，参见 CrmPerformanceConfigObjectTypeEnum 枚举
  year?: number // 年份
  bizType?: number // 目标类型，参见 CrmPerformanceConfigBizTypeEnum 枚举
}

/** CRM 业绩目标设置 Response VO */
export interface CrmPerformanceConfigRespVO {
  id: number // 编号
  objectId: number // 目标对象编号
  objectName: string // 目标对象名称
  objectType: number // 目标对象类型
  year: number // 年份
  januaryTargetPrice: number // 一月目标金额
  februaryTargetPrice: number // 二月目标金额
  marchTargetPrice: number // 三月目标金额
  aprilTargetPrice: number // 四月目标金额
  mayTargetPrice: number // 五月目标金额
  juneTargetPrice: number // 六月目标金额
  julyTargetPrice: number // 七月目标金额
  augustTargetPrice: number // 八月目标金额
  septemberTargetPrice: number // 九月目标金额
  octoberTargetPrice: number // 十月目标金额
  novemberTargetPrice: number // 十一月目标金额
  decemberTargetPrice: number // 十二月目标金额
  bizType: number // 目标类型
  yearTargetPrice: number // 年度目标金额
  createTime: Date // 创建时间
}

/** CRM 业绩目标设置新增/修改 Request VO */
export interface CrmPerformanceConfigSaveReqVO {
  id?: number // 编号
  objectId: number // 目标对象编号
  objectType: number // 目标对象类型，参见 CrmPerformanceConfigObjectTypeEnum 枚举
  year: number // 年份
  januaryTargetPrice?: number // 一月目标金额
  februaryTargetPrice?: number // 二月目标金额
  marchTargetPrice?: number // 三月目标金额
  aprilTargetPrice?: number // 四月目标金额
  mayTargetPrice?: number // 五月目标金额
  juneTargetPrice?: number // 六月目标金额
  julyTargetPrice?: number // 七月目标金额
  augustTargetPrice?: number // 八月目标金额
  septemberTargetPrice?: number // 九月目标金额
  octoberTargetPrice?: number // 十月目标金额
  novemberTargetPrice?: number // 十一月目标金额
  decemberTargetPrice?: number // 十二月目标金额
  bizType: number // 目标类型，参见 CrmPerformanceConfigBizTypeEnum 枚举
}

export enum PerformanceConfigObjectTypeEnum {
  DEPT = 2,
  USER = 3
}

/** 查询业绩目标设置分页 */
export const getPerformanceConfigPage = async (params: CrmPerformanceConfigPageReqVO) => {
  return await request.get<PageResult<CrmPerformanceConfigRespVO[]>>({
    url: '/crm/performance-config/page',
    params
  })
}

/** 获得业绩目标设置详情 */
export const getPerformanceConfig = async (id: number) => {
  return await request.get<CrmPerformanceConfigRespVO>({
    url: `/crm/performance-config/get?id=${id}`
  })
}

/** 新增业绩目标设置 */
export const createPerformanceConfig = async (data: CrmPerformanceConfigSaveReqVO) => {
  return await request.post<number>({ url: '/crm/performance-config/create', data })
}

/** 修改业绩目标设置 */
export const updatePerformanceConfig = async (data: CrmPerformanceConfigSaveReqVO) => {
  return await request.put<boolean>({ url: '/crm/performance-config/update', data })
}

/** 删除业绩目标设置 */
export const deletePerformanceConfig = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/performance-config/delete?id=${id}` })
}
