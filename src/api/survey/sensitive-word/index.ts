import request from '@/config/axios'

/** 问卷敏感词分页 Request VO */
export interface SurveySensitiveWordPageReqVO extends PageParam {
  word?: string // 敏感词，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 问卷敏感词新增/修改 Request VO */
export interface SurveySensitiveWordSaveReqVO {
  id?: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 问卷敏感词 Response VO */
export interface SurveySensitiveWordRespVO {
  id: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举
  creator?: string // 创建人
  creatorName?: string // 创建人昵称
  createTime: Date // 创建时间
}

/** 查询敏感词分页 */
export const getSurveySensitiveWordPage = async (params: SurveySensitiveWordPageReqVO) => {
  return await request.get<PageResult<SurveySensitiveWordRespVO>>({
    url: '/survey/sensitive-word/page',
    params
  })
}

/** 查询敏感词 */
export const getSurveySensitiveWord = async (id: number) => {
  return await request.get<SurveySensitiveWordRespVO>({
    url: '/survey/sensitive-word/get',
    params: { id }
  })
}

/** 新增敏感词 */
export const createSurveySensitiveWord = async (data: SurveySensitiveWordSaveReqVO) => {
  return await request.post<number>({ url: '/survey/sensitive-word/create', data })
}

/** 更新敏感词 */
export const updateSurveySensitiveWord = async (data: SurveySensitiveWordSaveReqVO) => {
  return await request.put<boolean>({ url: '/survey/sensitive-word/update', data })
}

/** 删除敏感词 */
export const deleteSurveySensitiveWord = async (id: number) => {
  return await request.delete<boolean>({
    url: '/survey/sensitive-word/delete',
    params: { id }
  })
}

/** 批量删除敏感词 */
export const deleteSurveySensitiveWordList = async (ids: number[]) => {
  return await request.delete<boolean>({
    url: '/survey/sensitive-word/delete-list',
    params: { ids: ids.join(',') }
  })
}
