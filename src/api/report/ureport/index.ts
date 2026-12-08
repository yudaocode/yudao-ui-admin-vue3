import request from '@/config/axios'

/** UReport2 报表模板 Response VO */
export interface UReport2FileRespVO {
  id: number // 编号
  name: string // 模板名称，不包含存储前缀
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** UReport2 报表模板分页 Request VO */
export interface UReport2FilePageReqVO extends PageParam {
  name?: string // 模板名称，模糊匹配
}

// UReport2 的设计器、预览页使用登录租户，所以列表、删除也不设置 visit-tenant-id 访问租户，保持一致
const headers = { isVisitTenant: false }

/** 查询 UReport2 报表模板分页 */
export const getUReportFilePage = async (params: UReport2FilePageReqVO) => {
  return await request.get<PageResult<UReport2FileRespVO[]>>({
    url: '/report/ureport2/file/page',
    params,
    headers
  })
}

/** 删除 UReport2 报表模板 */
export const deleteUReportFile = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/ureport2/file/delete?id=' + id, headers })
}
