import request from '@/config/axios'

/** 报表类型：大屏、Excel */
// TODO @AI：是不是放到 constants 里噢；
export type AjReportType = 'report_screen' | 'report_excel'

/** 报表目录 VO */
export interface AjReportVO {
  id?: number
  code: string // 未删除的报表中唯一，≤ 50 字符，创建后不可改
  name: string
  groupName?: string
  type: AjReportType // 创建后不可改
  picUrl?: string // 缩略图完整地址
  description?: string
  author?: string
  downloadCount?: number
  status?: number // 状态，参见 CommonStatusEnum 枚举：0 开启；1 关闭
  version?: number // 乐观锁版本号，修改时必须带回
  createTime?: Date
  updateTime?: Date
}

/** 报表分页查询条件 */
export interface AjReportPageReqVO extends PageParam {
  name?: string
  code?: string
  author?: string
  type?: AjReportType | ''
}

/** 复制报表请求 */
export interface AjReportCopyReqVO {
  id: number
  name: string
  code: string
}

// 查询报表分页
export const getReportPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportVO[]>>({ url: '/report/aj/report/page', params })
}

// 查询报表详情
export const getReport = async (id: number) => {
  return await request.get<AjReportVO>({ url: '/report/aj/report/get?id=' + id })
}

// 新增报表，返回 id
export const createReport = async (data: AjReportVO) => {
  return await request.post<number>({ url: '/report/aj/report/create', data })
}

// 修改报表
export const updateReport = async (data: AjReportVO) => {
  return await request.put<boolean>({ url: '/report/aj/report/update', data })
}

// 删除报表
export const deleteReport = async (id: number) => {
  return await request.delete<boolean>({ url: '/report/aj/report/delete?id=' + id })
}

// 批量删除报表
export const deleteReportList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/report/aj/report/delete-list',
    params: { ids: ids.join(',') }
  })
}

// 复制报表
export const copyReport = async (data: AjReportCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/report/copy', data })
}
