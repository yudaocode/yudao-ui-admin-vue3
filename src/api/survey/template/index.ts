import type {
  SurveyLogicRule,
  SurveyQuestion,
  SurveySchema,
  SurveyStyleConfig
} from '@/api/survey/types'

import request from '@/config/axios'

/** 问卷模板分页 Request VO */
export interface SurveyTemplatePageReqVO extends PageParam {
  type: number // 类型，参见 SurveyTemplateTypeEnum 枚举
  name?: string // 名称，模糊匹配
  category?: string // 分类
  tag?: string // 标签，精确匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** 问卷模板内容，对应 SurveyTemplateTypeEnum.SURVEY */
export interface SurveyTemplateSchemaContent {
  schema: SurveySchema // 问卷内容
}

/** 常用题组内容，对应 SurveyTemplateTypeEnum.QUESTION */
export interface SurveyTemplateQuestionContent {
  questions: SurveyQuestion[] // 题目
  logicRules?: SurveyLogicRule[] // 组内逻辑
}

/** 模板内容，结构由 type 决定；SurveyTemplateTypeEnum.THEME 为主题样式 */
export type SurveyTemplateContent =
  SurveyStyleConfig | SurveyTemplateQuestionContent | SurveyTemplateSchemaContent

/** 问卷模板创建/修改 Request VO */
export interface SurveyTemplateSaveReqVO {
  id?: number // 模板编号
  type: number // 类型，参见 SurveyTemplateTypeEnum 枚举
  category: string // 分类
  name: string // 名称
  description: string // 简介
  coverUrl?: string // 封面地址
  tags: string[] // 标签
  content: SurveyTemplateContent // 内容
  status: number // 状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
}

/** 问卷模板 Response VO */
export interface SurveyTemplateRespVO {
  id: number // 模板编号
  type: number // 类型，参见 SurveyTemplateTypeEnum 枚举
  category: string // 分类
  name: string // 名称
  description: string // 简介
  coverUrl: string | null // 封面地址
  tags: string[] // 标签
  status: number // 状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
  questionCount: number // 题数
  style?: SurveyStyleConfig // 主题样式
  createTime: Date // 创建时间
  content?: SurveyTemplateContent // 内容，仅详情返回
}

/** 从问卷创建模板 Request VO */
export interface SurveyTemplateCreateFromSurveyReqVO {
  surveyId: number // 问卷编号
  type: number // 类型，参见 SurveyTemplateTypeEnum 枚举
  name: string // 名称
  category?: string // 分类
  questionKeys?: string[] // 题目标识，仅常用题组
}

/** 查询问卷模板分页 */
export const getSurveyTemplatePage = async (params: SurveyTemplatePageReqVO) => {
  return await request.get<PageResult<SurveyTemplateRespVO>>({
    url: '/survey/template/page',
    params
  })
}

/** 查询问卷模板 */
export const getSurveyTemplate = async (id: number) => {
  return await request.get<SurveyTemplateRespVO | null>({ url: '/survey/template/get?id=' + id })
}

/** 查询开启的问卷模板精简分页 */
export const getSimpleSurveyTemplatePage = async (params: SurveyTemplatePageReqVO) => {
  return await request.get<PageResult<SurveyTemplateRespVO>>({
    url: '/survey/template/simple-page',
    params
  })
}

/** 查询问卷模板精简列表 */
export const getSimpleSurveyTemplateList = async (type: number, limit?: number) => {
  return await request.get<SurveyTemplateRespVO[]>({
    url: '/survey/template/simple-list',
    params: { type, limit }
  })
}

/** 查询开启的问卷模板使用的标签，按使用次数倒序 */
export const getSurveyTemplateTagList = async (type?: number) => {
  return await request.get<string[]>({ url: '/survey/template/tag-list', params: { type } })
}

/** 新增问卷模板 */
export const createSurveyTemplate = async (data: SurveyTemplateSaveReqVO) => {
  return await request.post<number>({ url: '/survey/template/create', data })
}

/** 更新问卷模板 */
export const updateSurveyTemplate = async (data: SurveyTemplateSaveReqVO) => {
  return await request.put<boolean>({ url: '/survey/template/update', data })
}

/** 更新问卷模板状态 */
export const updateSurveyTemplateStatus = async (id: number, status: number) => {
  return await request.put<boolean>({
    url: '/survey/template/update-status',
    data: { id, status }
  })
}

/** 从问卷新增模板 */
export const createSurveyTemplateFromSurvey = async (data: SurveyTemplateCreateFromSurveyReqVO) => {
  return await request.post<number>({ url: '/survey/template/create-from-survey', data })
}

/** 复制问卷模板 */
export const copySurveyTemplate = async (id: number) => {
  return await request.post<number>({ url: '/survey/template/copy?id=' + id })
}

/** 删除问卷模板 */
export const deleteSurveyTemplate = async (id: number) => {
  return await request.delete<boolean>({ url: '/survey/template/delete?id=' + id })
}
