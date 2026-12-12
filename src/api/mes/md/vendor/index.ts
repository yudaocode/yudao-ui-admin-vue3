import request from '@/config/axios'

/** MES 供应商分页 Request VO */
export interface MesMdVendorPageReqVO extends PageParam {
  code?: string // 供应商编码
  name?: string // 供应商名称
  nickname?: string // 供应商简称
  englishName?: string // 供应商英文名称
  status?: number // 状态
}

/** MES 供应商新增/修改 Request VO */
export interface MesMdVendorSaveReqVO {
  id?: number // 供应商编号
  code: string // 供应商编码
  name: string // 供应商名称
  nickname?: string // 供应商简称
  englishName?: string // 供应商英文名称
  description?: string // 供应商简介
  logo?: string // 供应商LOGO地址
  level?: string // 供应商等级
  score?: number // 供应商评分
  address?: string // 供应商地址
  website?: string // 供应商官网地址
  email?: string // 供应商邮箱地址
  telephone?: string // 供应商电话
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

/** MES 供应商 Response VO */
export interface MesMdVendorRespVO {
  id: number // 供应商编号
  code: string // 供应商编码
  name: string // 供应商名称
  nickname?: string // 供应商简称
  englishName?: string // 供应商英文名称
  description?: string // 供应商简介
  logo?: string // 供应商LOGO地址
  level?: string // 供应商等级
  score?: number // 供应商评分
  address?: string // 供应商地址
  website?: string // 供应商官网地址
  email?: string // 供应商邮箱地址
  telephone?: string // 供应商电话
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

/** MES 供应商导入 Response VO */
export interface MesMdVendorImportRespVO {
  createCodes: string[] // 创建成功的供应商编码数组
  updateCodes: string[] // 更新成功的供应商编码数组
  failureCodes: Record<string, string> // 导入失败的供应商集合，key 为供应商编码，value 为失败原因
}

/** 查询供应商分页 */
export const getVendorPage = async (params: MesMdVendorPageReqVO) => {
  return await request.get<PageResult<MesMdVendorRespVO[]>>({ url: `/mes/md-vendor/page`, params })
}

/** 查询供应商 */
export const getVendor = async (id: number) => {
  return await request.get<MesMdVendorRespVO>({ url: `/mes/md-vendor/get?id=` + id })
}

/** 新增供应商 */
export const createVendor = async (data: MesMdVendorSaveReqVO) => {
  return await request.post<number>({ url: `/mes/md-vendor/create`, data })
}

/** 更新供应商 */
export const updateVendor = async (data: MesMdVendorSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/md-vendor/update`, data })
}

/** 删除供应商 */
export const deleteVendor = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/md-vendor/delete?id=` + id })
}

/** 导出供应商 Excel */
export const exportVendor = async (params: MesMdVendorPageReqVO) => {
  return await request.download({ url: `/mes/md-vendor/export-excel`, params })
}

/** 下载供应商导入模板 */
export const importVendorTemplate = async () => {
  return await request.download({ url: `/mes/md-vendor/get-import-template` })
}

/** 导入供应商 */
export const importVendor = async (file: File, updateSupport: boolean) => {
  return await request.post<MesMdVendorImportRespVO>({
    url: '/mes/md-vendor/import',
    data: { file, updateSupport },
    headersType: 'multipart/form-data'
  })
}
