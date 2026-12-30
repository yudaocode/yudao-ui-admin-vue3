import request from '@/config/axios'

/** 考试题库新增/修改 Request VO */
export interface ExamBankSaveReqVO {
  id?: number // 编号
  name: string // 题库名称
  categoryId?: number // 分类编号，0 表示未分类
  deptId?: number // 归属部门编号，仅用于归属与筛选
  status: number // 状态，参见 CommonStatusEnum 枚举
  practiceEnabled: boolean // 是否开放刷题
  practiceDeptIds?: number[] // 开放刷题的部门编号列表，与 practiceUserIds 都为空时表示全员
  practiceUserIds?: number[] // 开放刷题的用户编号列表，与 practiceDeptIds 都为空时表示全员
  remark?: string // 备注
}

/** 考试题库 Response VO */
export interface ExamBankRespVO {
  id: number // 编号
  name: string // 题库名称
  categoryId?: number // 分类编号，0 表示未分类
  categoryName?: string // 分类名称
  deptId?: number // 归属部门编号
  deptName?: string // 归属部门名称
  questionCount?: number // 启用试题数
  documentCount?: number // 参考资料数，包含停用的参考资料
  practiceEnabled: boolean // 是否开放刷题
  practiceDeptIds?: number[] // 开放刷题的部门编号列表，与 practiceUserIds 都为空时表示全员
  practiceUserIds?: number[] // 开放刷题的用户编号列表，与 practiceDeptIds 都为空时表示全员
  status: number // 状态，参见 CommonStatusEnum 枚举
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 考试题库分页 Request VO */
export interface ExamBankPageReqVO extends PageParam {
  name?: string // 题库名称
  categoryId?: number // 分类编号，包含它的全部下级
  deptId?: number // 归属部门编号
  practiceEnabled?: boolean // 是否开放刷题
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 新增题库 */
export const createBank = async (data: ExamBankSaveReqVO) => {
  return await request.post<number>({ url: '/exam/bank/create', data })
}

/** 更新题库 */
export const updateBank = async (data: ExamBankSaveReqVO) => {
  return await request.put<boolean>({ url: '/exam/bank/update', data })
}

/** 删除题库 */
export const deleteBank = async (id: number) => {
  return await request.delete<boolean>({ url: '/exam/bank/delete?id=' + id })
}

/** 查询题库 */
export const getBank = async (id: number) => {
  return await request.get<ExamBankRespVO | null>({ url: '/exam/bank/get?id=' + id })
}

/** 查询题库分页 */
export const getBankPage = async (params: ExamBankPageReqVO) => {
  return await request.get<PageResult<ExamBankRespVO>>({ url: '/exam/bank/page', params })
}

/** 查询题库精简列表 */
export const getSimpleBankList = async (status?: number) => {
  return await request.get<ExamBankRespVO[]>({ url: '/exam/bank/simple-list', params: { status } })
}

/** 导出题库 Excel */
export const exportBank = async (params: ExamBankPageReqVO) => {
  return await request.download<Blob>({ url: '/exam/bank/export-excel', params })
}
