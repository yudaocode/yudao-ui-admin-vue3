import request from '@/config/axios'

/** 部门列表 Request VO */
export interface DeptListReqVO {
  name?: string // 部门名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 部门创建/修改 Request VO */
export interface DeptSaveReqVO {
  id?: number // 部门编号
  name: string // 部门名称
  parentId?: number // 父部门 ID
  sort: number // 显示顺序
  leaderUserId?: number // 负责人的用户编号
  phone?: string // 联系电话
  email?: string // 邮箱
  status: number // 状态，见 CommonStatusEnum 枚举
}

/** 部门信息 Response VO */
export interface DeptRespVO {
  id: number // 部门编号
  name: string // 部门名称
  parentId: number // 父部门 ID
  sort: number // 显示顺序
  leaderUserId?: number // 负责人的用户编号
  phone?: string // 联系电话
  email?: string // 邮箱
  status: number // 状态，见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
  children?: DeptRespVO[] // 子部门，前端构树使用
}

/** 部门精简信息 Response VO */
export interface DeptSimpleRespVO {
  id: number // 部门编号
  name: string // 部门名称
  parentId: number // 父部门 ID
}

/** 查询部门精简信息列表 */
export const getSimpleDeptList = () => {
  return request.get<DeptSimpleRespVO[]>({ url: '/system/dept/simple-list' })
}

/** 查询部门列表 */
export const getDeptList = (params?: DeptListReqVO) => {
  return request.get<DeptRespVO[]>({ url: '/system/dept/list', params })
}

/** 查询部门详情 */
export const getDept = (id: number) => {
  return request.get<DeptRespVO>({ url: '/system/dept/get?id=' + id })
}

/** 新增部门 */
export const createDept = (data: DeptSaveReqVO) => {
  return request.post<number>({ url: '/system/dept/create', data })
}

/** 修改部门 */
export const updateDept = (data: DeptSaveReqVO) => {
  return request.put<boolean>({ url: '/system/dept/update', data })
}

/** 删除部门 */
export const deleteDept = async (id: number) => {
  return await request.delete<boolean>({ url: '/system/dept/delete?id=' + id })
}

/** 批量删除部门 */
export const deleteDeptList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/system/dept/delete-list',
    params: { ids: ids.join(',') }
  })
}
