import request from '@/config/axios'

/** 报表基本信息（数据报表、大屏共用） */
export interface AjReportVO {
  id?: number
  code: string // 未删除的报表中唯一，≤ 50 字符，创建后不可改
  name: string
  groupName?: string
  type: string // 报表类型，见 AJ_REPORT_TYPE；创建后不可改
  picUrl?: string // 缩略图完整地址
  description?: string
  author?: string
  downloadCount?: number
  status?: number // 状态，参见 CommonStatusEnum 枚举
  setCodes?: string[] // 关联的数据集编码；打印模板至多 1 个
  version?: number // 乐观锁版本号：修改时带回，0 是合法值；基本信息与设计内容共用
  createTime?: Date
  updateTime?: Date
  viewScope?: number // 可见范围，见 AJ_VIEW_SCOPE；只在详情返回
  viewUserIds?: number[] // 可见用户编号；只在详情返回
  viewRoleIds?: number[] // 可见角色编号；只在详情返回
}

/** 报表分页查询条件 */
export interface AjReportPageReqVO extends PageParam {
  name?: string
  code?: string
  author?: string
  type?: string
}

/** 复制报表请求 */
export interface AjReportCopyReqVO {
  id: number
  name: string
  code: string
}

// 按编码查询报表：只返回 id、code、name、type、status；打印模板、无权限、不可见均按不存在拒绝；
// silent 为 true 时以 SilentRequestError 拒绝，由调用方提示
export const getReportByCode = async (code: string, silent = false) => {
  return await request.get<AjReportVO>({
    url: '/report/aj/report/get-by-code',
    params: { code },
    silent
  })
}
