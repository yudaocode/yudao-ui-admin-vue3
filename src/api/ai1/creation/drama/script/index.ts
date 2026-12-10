import type {
  AiDramaStoryboardRespVO,
  AiDramaStoryboardSaveReqVO
} from '@/api/ai1/creation/drama/storyboard'

import { fetchEventSource } from '@microsoft/fetch-event-source'

import request from '@/config/axios'
import { config } from '@/config/axios/config'
import { getAccessToken, getTenantId, getVisitTenantId } from '@/utils/auth'

/** AI 短剧剧本 Response VO */
export interface AiDramaScriptRespVO {
  id: number // 编号
  projectId: number // 项目编号
  title?: string // 剧本标题
  tone?: string // 叙事基调
  outline?: string // 剧情大纲
  content?: string // 剧本正文
  source?: number // 来源，参见 AiDramaScriptSourceEnum 枚举
  creationMode?: number // 创作模式，参见 AiDramaScriptCreationModeEnum 枚举
  sourceMaterial?: string // 创作资料
  worldbuilding?: string // 世界观设定
  revisionNote?: string // 修订要求
  createTime?: Date // 创建时间
}

/** AI 短剧剧本修改 Request VO：指定编号时更新该版本，未指定时新增版本 */
export interface AiDramaScriptUpdateReqVO {
  id?: number // 剧本编号：为空时新增剧本版本
  projectId: number // 项目编号
  title?: string // 剧本标题
  tone?: string // 叙事基调
  outline?: string // 剧情大纲
  content?: string // 剧本正文
  creationMode?: number // 创作模式，参见 AiDramaScriptCreationModeEnum 枚举
  sourceMaterial?: string // 创作资料
  worldbuilding?: string // 世界观设定
  revisionNote?: string // 修订要求
}

/** AI 短剧从故事想法创建项目（流式生成初版剧本） Request VO */
export interface AiDramaScriptCreateReqVO {
  name?: string // 项目名称：为空时使用生成的剧名
  description?: string // 项目简介
  idea: string // 故事想法
  style?: number // 画风，参见 AiDramaStyleEnum 枚举
  aestheticSkillId?: number // 美学技能编号：资产出图使用
  directorSkillId?: number // 导演技能编号：拆分分镜使用
  storyboardSkillIds?: number[] // 分镜技能编号：拆分分镜时按顺序追加
  composeAspectRatio?: string // 画幅，参见 AiDramaAspectRatioEnum 枚举
  modelId?: number // 对话模型编号：为空时使用默认的对话模型
}

/** AI 短剧从故事想法创建项目（流式生成初版剧本） Response VO：生成中逐段返回增量文本，最后一条返回项目编号 */
export interface AiDramaScriptCreateRespVO {
  content?: string // 增量文本：生成中返回
  projectId?: number // 项目编号：项目与剧本保存成功后返回
}

/** AI 短剧导入审阅后的分镜 Request VO：替换该剧本的分镜 */
export interface AiDramaStoryboardImportReqVO {
  projectId: number // 项目编号
  scriptId: number // 规划时的剧本编号：须仍为当前剧本
  storyboards: AiDramaStoryboardSaveReqVO[] // 分镜：按播放顺序
}

const GENERATE_TIMEOUT = 5 * 60 * 1000 // 同步调用模型生成，超时时间放宽到 5 分钟

/**
 * 流式请求的身份头：与 axios 请求拦截器（src/config/axios/service.ts）的条件一致
 *
 * 1. 有访问令牌时带 Authorization
 * 2. 开启租户时带 tenant-id；已登录（带 Authorization）且选了访问租户时，再带 visit-tenant-id
 */
const buildStreamHeaders = (): Record<string, string> => {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  const accessToken = getAccessToken()
  if (accessToken) {
    headers.Authorization = `Bearer ${accessToken}`
  }
  if (import.meta.env.VITE_APP_TENANT_ENABLE === 'true') {
    const tenantId = getTenantId()
    if (tenantId) {
      headers['tenant-id'] = String(tenantId)
    }
    const visitTenantId = getVisitTenantId()
    if (headers.Authorization && visitTenantId) {
      headers['visit-tenant-id'] = String(visitTenantId)
    }
  }
  return headers
}

/** 保存【我的】剧本：指定编号时更新该剧本版本，不新增版本；未指定时新增版本，返回剧本编号 */
export const updateDramaScript = async (data: AiDramaScriptUpdateReqVO) => {
  return await request.put<number>({ url: `/ai1/drama/script/update`, data })
}

/** 查询【我的】项目的剧本版本列表：新的在前，第一条为当前剧本 */
export const getDramaScriptList = async (projectId: number) => {
  return await request.get<AiDramaScriptRespVO[]>({
    url: `/ai1/drama/script/list?projectId=${projectId}`
  })
}

/** 根据故事想法生成剧本：同步调用对话模型，新增一个剧本版本 */
export const generateDramaScript = async (projectId: number, modelId?: number) => {
  return await request.post<AiDramaScriptRespVO>({
    url: `/ai1/drama/script/generate`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 按修改意见打磨剧本：同步调用对话模型，新增一个剧本版本，记录修改意见 */
export const polishDramaScript = async (projectId: number, note: string, modelId?: number) => {
  return await request.post<AiDramaScriptRespVO>({
    url: `/ai1/drama/script/polish`,
    data: { projectId, note, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 从剧本分析角色、场景、道具：只新增名称不重复的 */
export const analyzeDramaAssetList = async (projectId: number, modelId?: number) => {
  return await request.post<boolean>({
    url: `/ai1/drama/script/analyze-asset-list`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 由剧本拆分分镜：替换当前剧本的分镜，其它剧本版本的分镜保留 */
export const generateDramaStoryboardList = async (projectId: number, modelId?: number) => {
  return await request.post<boolean>({
    url: `/ai1/drama/script/generate-storyboard-list`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 由剧本规划分镜：只返回不保存，审阅修改后通过导入接口保存 */
export const planDramaStoryboardList = async (projectId: number, modelId?: number) => {
  return await request.post<AiDramaStoryboardRespVO[]>({
    url: `/ai1/drama/script/plan-storyboard-list`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 导入审阅后的分镜：替换当前剧本的分镜 */
export const importDramaStoryboardList = async (data: AiDramaStoryboardImportReqVO) => {
  return await request.post<boolean>({ url: `/ai1/drama/script/import-storyboard-list`, data })
}

/** 为分镜生成摄影规则：当前剧本的全部分镜 */
export const generateDramaPhotographyRules = async (projectId: number, modelId?: number) => {
  return await request.post<boolean>({
    url: `/ai1/drama/script/generate-photography-rules`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 为分镜生成表演指导：当前剧本的全部分镜 */
export const generateDramaActingNotes = async (projectId: number, modelId?: number) => {
  return await request.post<boolean>({
    url: `/ai1/drama/script/generate-acting-notes`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}

/** 从故事想法创建项目：流式生成初版剧本；data 生成中为增量文本 content，最后一条为项目编号 projectId */
export const createDramaProjectStream = ({
  data,
  onMessage,
  onError,
  onClose,
  ctrl
}: {
  data: AiDramaScriptCreateReqVO
  onMessage?: (res: any) => void
  onError?: (...args: any[]) => void
  onClose?: (...args: any[]) => void
  ctrl: AbortController
}) => {
  return fetchEventSource(`${config.base_url}/ai1/drama/script/create-stream`, {
    method: 'post',
    headers: buildStreamHeaders(),
    openWhenHidden: true,
    body: JSON.stringify(data),
    onmessage: onMessage,
    onerror: onError,
    onclose: onClose,
    signal: ctrl.signal
  })
}

/** 为分镜规划关键帧：生成关键帧画面描述与画面焦点；当前剧本的全部分镜 */
export const planDramaFrameList = async (projectId: number, modelId?: number) => {
  return await request.post<boolean>({
    url: `/ai1/drama/script/plan-frame-list`,
    data: { projectId, modelId },
    timeout: GENERATE_TIMEOUT
  })
}
