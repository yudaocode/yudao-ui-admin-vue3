import request from '@/config/axios'
import type { CrmBusinessRespVO } from '@/api/crm/business'

/** 跟进记录分页 Request VO */
export interface CrmFollowUpRecordPageReqVO extends PageParam {
  bizType?: number // 数据类型
  bizId?: number // 数据编号
}

/** 跟进记录 Response VO */
export interface CrmFollowUpRecordRespVO {
  id: number // 编号
  bizType: number // 数据类型
  bizId: number // 数据编号
  type: number // 跟进类型
  content: string // 跟进内容
  nextTime: Date // 下次联系时间
  businessIds?: number[] // 关联的商机编号数组
  businesses?: Pick<CrmBusinessRespVO, 'id' | 'name'>[] // 关联的商机数组，后端只填充 id、name
  contactIds?: number[] // 关联的联系人编号数组
  contacts?: Pick<CrmBusinessRespVO, 'id' | 'name'>[] // 关联的联系人名称数组，后端只填充 id、name
  picUrls?: string[] // 图片
  fileUrls?: string[] // 附件
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  createTime: Date // 创建时间
}

/** 跟进记录新增/修改 Request VO */
export interface CrmFollowUpRecordSaveReqVO {
  id?: number // 编号
  bizType: number // 数据类型
  bizId: number // 数据编号
  type: number // 跟进类型
  content: string // 跟进内容
  nextTime: Date // 下次联系时间
  businessIds?: number[] // 关联的商机编号数组
  contactIds?: number[] // 关联的联系人编号数组
  picUrls?: string[] // 图片
  fileUrls?: string[] // 附件
}

/** 查询跟进记录分页 */
export const getFollowUpRecordPage = async (params: CrmFollowUpRecordPageReqVO) => {
  return await request.get<PageResult<CrmFollowUpRecordRespVO[]>>({
    url: `/crm/follow-up-record/page`,
    params
  })
}

/** 新增跟进记录 */
export const createFollowUpRecord = async (data: CrmFollowUpRecordSaveReqVO) => {
  return await request.post<number>({ url: `/crm/follow-up-record/create`, data })
}

/** 删除跟进记录 */
export const deleteFollowUpRecord = async (id: number) => {
  return await request.delete<boolean>({ url: `/crm/follow-up-record/delete?id=` + id })
}
