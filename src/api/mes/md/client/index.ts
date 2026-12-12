import request from '@/config/axios'

/** MES 客户分页 Request VO */
export interface MesMdClientPageReqVO extends PageParam {
  code?: string // 客户编码
  name?: string // 客户名称
  nickname?: string // 客户简称
  englishName?: string // 客户英文名称
  type?: number // 客户类型
  status?: number // 状态
}

/** MES 客户新增/修改 Request VO */
export interface MesMdClientSaveReqVO {
  id?: number // 客户编号
  code: string // 客户编码
  name: string // 客户名称
  nickname?: string // 客户简称
  englishName?: string // 客户英文名称
  description?: string // 客户简介
  logo?: string // 客户LOGO地址
  type: number // 客户类型
  address?: string // 客户地址
  website?: string // 客户官网地址
  email?: string // 客户邮箱地址
  telephone?: string // 客户电话
  contact1Name?: string // 联系人1
  contact1Telephone?: string // 联系人1-电话
  contact1Email?: string // 联系人1-邮箱
  contact2Name?: string // 联系人2
  contact2Telephone?: string // 联系人2-电话
  contact2Email?: string // 联系人2-邮箱
  creditCode?: string // 统一社会信用代码
  status: number // 状态
  remark?: string // 备注
}

/** MES 客户 Response VO */
export interface MesMdClientRespVO {
  id: number // 客户编号
  code: string // 客户编码
  name: string // 客户名称
  nickname?: string // 客户简称
  englishName?: string // 客户英文名称
  description?: string // 客户简介
  logo?: string // 客户LOGO地址
  type: number // 客户类型
  address?: string // 客户地址
  website?: string // 客户官网地址
  email?: string // 客户邮箱地址
  telephone?: string // 客户电话
  contact1Name?: string // 联系人1
  contact1Telephone?: string // 联系人1-电话
  contact1Email?: string // 联系人1-邮箱
  contact2Name?: string // 联系人2
  contact2Telephone?: string // 联系人2-电话
  contact2Email?: string // 联系人2-邮箱
  creditCode?: string // 统一社会信用代码
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** MES 客户导入 Response VO */
export interface MesMdClientImportRespVO {
  createCodes: string[] // 创建成功的客户编码数组
  updateCodes: string[] // 更新成功的客户编码数组
  failureCodes: Record<string, string> // 导入失败的客户集合，key 为客户编码，value 为失败原因
}

/** 查询客户分页 */
export const getClientPage = async (params: MesMdClientPageReqVO) => {
  return await request.get<PageResult<MesMdClientRespVO[]>>({ url: `/mes/md-client/page`, params })
}

/** 查询客户 */
export const getClient = async (id: number) => {
  return await request.get<MesMdClientRespVO>({ url: `/mes/md-client/get?id=` + id })
}

/** 新增客户 */
export const createClient = async (data: MesMdClientSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-client/create`, data })
}

/** 更新客户 */
export const updateClient = async (data: MesMdClientSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md-client/update`, data })
}

/** 删除客户 */
export const deleteClient = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-client/delete?id=` + id })
}

/** 导出客户 Excel */
export const exportClient = async (params: MesMdClientPageReqVO) => {
  return await request.download({ url: `/mes/md-client/export-excel`, params })
}

/** 下载客户导入模板 */
export const importClientTemplate = async () => {
  return await request.download({ url: `/mes/md-client/get-import-template` })
}

/** 导入客户 */
export const importClient = async (file: File, updateSupport: boolean) => {
  return await request.post<MesMdClientImportRespVO>({
    url: '/mes/md-client/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
