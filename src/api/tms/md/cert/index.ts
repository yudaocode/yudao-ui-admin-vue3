import request from '@/config/axios'

/** TMS 运力证照新增/修改 Request VO */
export interface TmsCertSaveReqVO {
  id?: number // 编号
  ownerType: number // 归属，参见 TmsCertOwnerTypeEnum 枚举
  ownerId: number // 归属对象编号
  certificateType: number // 类型，参见 TmsCertTypeEnum 枚举
  certificateNo?: string // 证号或保单号
  issuer?: string // 发证机关或保险公司
  startDate?: string // 生效日期
  expireDate?: string // 到期日期，为空表示长期有效
  fileUrls?: string[] // 附件地址，最多6张
}

/** TMS 运力证照 Response VO */
export interface TmsCertRespVO {
  id: number // 编号
  ownerType: number // 归属，参见 TmsCertOwnerTypeEnum 枚举
  ownerId: number // 归属对象编号
  certificateType: number // 类型，参见 TmsCertTypeEnum 枚举
  certificateNo?: string // 证号或保单号
  issuer?: string // 发证机关或保险公司
  startDate?: string // 生效日期
  expireDate?: string // 到期日期，为空表示长期有效
  fileUrls?: string[] // 附件地址
  remark?: string // 备注
  state: number // 证照状态，参见 TmsCertStateEnum 枚举
  remainDays?: number // 剩余天数，过期为负数，长期有效为空
  createTime: Date // 创建时间
}

/** TMS 证照到期预警分页 Request VO */
export interface TmsCertExpirePageReqVO extends PageParam {
  ownerType?: number // 归属，参见 TmsCertOwnerTypeEnum 枚举
  certificateType?: number // 类型，参见 TmsCertTypeEnum 枚举
  state?: number // 证照状态，参见 TmsCertStateEnum 枚举
  includeDisabled?: boolean // 是否包含已停用对象
}

/** TMS 证照到期预警 Response VO */
export interface TmsCertExpireRespVO {
  ownerType: number // 归属，参见 TmsCertOwnerTypeEnum 枚举
  ownerId: number // 归属对象编号
  ownerName: string // 归属对象名称
  certificateType: number // 类型，参见 TmsCertTypeEnum 枚举
  certificateNo?: string // 证号或保单号
  expireDate?: string // 到期日期
  state: number // 证照状态，参见 TmsCertStateEnum 枚举
  remainDays?: number // 剩余天数，过期为负数
}

/** 新增运力证照 */
export const createCert = async (data: TmsCertSaveReqVO) => {
  return await request.post<number>({ url: '/tms/cert/create', data })
}

/** 更新运力证照 */
export const updateCert = async (data: TmsCertSaveReqVO) => {
  return await request.put<boolean>({ url: '/tms/cert/update', data })
}

/** 删除运力证照 */
export const deleteCert = async (id: number) => {
  return await request.delete<boolean>({ url: '/tms/cert/delete', params: { id } })
}

/** 查询归属对象的运力证照列表 */
export const getCertList = async (ownerType: number, ownerId: number) => {
  return await request.get<TmsCertRespVO[]>({
    url: '/tms/cert/list',
    params: { ownerType, ownerId }
  })
}

/** 查询运力证照到期预警分页 */
export const getCertExpirePage = async (params: TmsCertExpirePageReqVO) => {
  return await request.get<PageResult<TmsCertExpireRespVO>>({
    url: '/tms/cert/expire-page',
    params
  })
}
