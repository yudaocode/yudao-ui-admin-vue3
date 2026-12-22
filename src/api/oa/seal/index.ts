import request from '@/config/axios'

/** 印章 Response VO */
export interface OaSealRespVO {
  id?: number // 编号
  deptId?: number // 所属部门编号
  deptName?: string // 所属部门
  no?: string // 印章编号
  name?: string // 印章名称
  type?: number // 印章类型，字典 oa_seal_type
  category?: number // 印章分类，字典 oa_seal_category
  keeperUserId?: number // 保管人用户编号
  keeperDeptId?: number // 保管部门编号
  status?: number // 印章台账状态，字典 oa_seal_status
  purchaseTime?: Date // 购买时间
  enableTime?: Date // 启用时间
  disableTime?: Date // 停用时间
  picUrl?: string // 印章照片地址
  keeperName?: string // 保管人
  keeperDeptName?: string // 保管部门
  sort?: number // 显示顺序
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 印章新增/修改 Request VO */
export interface OaSealSaveReqVO {
  id?: number // 编号
  deptId?: number // 所属部门编号
  name?: string // 印章名称
  type?: number // 印章类型，字典 oa_seal_type
  category?: number // 印章分类，字典 oa_seal_category
  keeperUserId?: number // 保管人用户编号
  keeperDeptId?: number // 保管部门编号
  status?: number // 印章状态，参见 OaSealStatusEnum 枚举
  purchaseTime?: Date // 购买时间
  enableTime?: Date // 启用时间
  disableTime?: Date // 停用时间
  picUrl?: string // 印章照片地址
  sort?: number // 显示顺序
  remark?: string // 备注
}

/** 印章分页 Request VO */
export interface OaSealPageReqVO extends PageParam {
  no?: string // 编号
  name?: string // 名称
  category?: number // 分类
  type?: number // 类型
  keeperUserId?: number // 保管人编号
  deptId?: number // 所属部门编号
  status?: number // 状态
  purchaseTime?: string[] // 购买时间范围
  enableTime?: string[] // 启用时间范围
  disableTime?: string[] // 停用时间范围
}

/** 查询印章分页 */
export const getSealPage = (params: OaSealPageReqVO) => {
  return request.get<PageResult<OaSealRespVO>>({ url: '/oa/seal/page', params })
}

/** 查询印章详情 */
export const getSeal = (id: number) => {
  return request.get<OaSealRespVO>({ url: '/oa/seal/get', params: { id } })
}

/** 新增印章 */
export const createSeal = (data: OaSealSaveReqVO) => {
  return request.post<number>({ url: '/oa/seal/create', data })
}

/** 更新印章 */
export const updateSeal = (data: OaSealSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/seal/update', data })
}

/** 删除印章 */
export const deleteSeal = (id: number) => {
  return request.delete<boolean>({ url: '/oa/seal/delete', params: { id } })
}
