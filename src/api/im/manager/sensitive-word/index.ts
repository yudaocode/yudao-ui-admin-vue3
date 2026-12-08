import request from '@/config/axios'

/** 管理后台 - IM 敏感词分页 Request VO */
export interface ImSensitiveWordPageReqVO extends PageParam {
  word?: string // 敏感词，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 敏感词新增/修改 Request VO */
export interface ImSensitiveWordSaveReqVO {
  id?: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举类
}

/** 管理后台 - IM 敏感词 Response VO */
export interface ImSensitiveWordRespVO {
  id: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举类
  creator?: string // 创建人
  creatorName?: string // 创建人昵称
  createTime: Date // 创建时间
}

/** 查询敏感词分页 */
export const getManagerSensitiveWordPage = async (params: ImSensitiveWordPageReqVO) => {
  return await request.get<PageResult<ImSensitiveWordRespVO[]>>({
    url: '/im/manager/sensitive-word/page',
    params
  })
}

/** 查询敏感词详情 */
export const getManagerSensitiveWord = async (id: number) => {
  return await request.get<ImSensitiveWordRespVO>({
    url: '/im/manager/sensitive-word/get',
    params: { id }
  })
}

/** 新增敏感词 */
export const createManagerSensitiveWord = async (data: ImSensitiveWordSaveReqVO) => {
  return await request.post<number>({ url: '/im/manager/sensitive-word/create', data })
}

/** 修改敏感词 */
export const updateManagerSensitiveWord = async (data: ImSensitiveWordSaveReqVO) => {
  return await request.put<boolean>({ url: '/im/manager/sensitive-word/update', data })
}

/** 删除敏感词 */
export const deleteManagerSensitiveWord = async (id: number) => {
  return await request.delete<boolean>({
    url: '/im/manager/sensitive-word/delete',
    params: { id }
  })
}

/** 批量删除敏感词 */
export const deleteManagerSensitiveWordList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/im/manager/sensitive-word/delete-list',
    params: { ids: ids.join(',') }
  })
}
