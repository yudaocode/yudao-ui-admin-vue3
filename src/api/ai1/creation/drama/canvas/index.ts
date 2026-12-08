import request from '@/config/axios'

/** 画布文档：节点、连线；预演节点打开 3D 导演 */
export interface DramaCanvasDocument {
  schema: 1
  nodes: {
    id: string
    // DONE @AI：kind 不是 int 枚举么？是后端没改么？（不是遗漏：这是画布节点类型，存在画布 JSON 文档里，后端按字符串集合校验；与视觉资产的整数 kind 是两套，不混用）
    kind: 'text' | 'script' | 'image' | 'video' | 'audio' | 'group' | 'previs'
    data: Record<string, any>
    position: { x: number; y: number }
    parentId?: string
  }[]
  edges: { id: string; source: string; target: string }[]
  viewport?: { x: number; y: number; zoom: number }
}

/** AI 短剧画布 Response VO */
export interface AiDramaCanvasRespVO<T = any> {
  revision: number // 修订号：未保存过时为 0
  document?: T // 画布文档：节点、连线等；未保存过时为空
}

/** AI 短剧画布保存 Request VO */
export interface AiDramaCanvasSaveReqVO<T = any> {
  projectId: number // 项目编号
  revision: number // 读取时的修订号：与当前不一致时拒绝保存
  document: T // 画布文档
}

/** AI 短剧 3D 导演工程 Response VO */
export interface AiDramaDirectorRespVO<T = any> {
  revision: number // 修订号：未保存过时为 0
  document?: T // 导演工程文档：场景对象、相机、时间轴等；未保存过时为空
}

/** AI 短剧 3D 导演工程保存 Request VO */
export interface AiDramaDirectorSaveReqVO<T = any> {
  projectId: number // 项目编号
  nodeId: string // 画布预演节点编号
  revision: number // 读取时的修订号：与当前不一致时拒绝保存
  document: T // 导演工程文档
}

/** 获得【我的】项目的画布：未保存过时，修订号为 0、文档为空 */
export const getDramaCanvas = async <T = DramaCanvasDocument>(projectId: number) => {
  return await request.get<AiDramaCanvasRespVO<T>>({
    url: `/ai1/drama/canvas/get?projectId=${projectId}`
  })
}

/** 保存【我的】项目的画布：修订号与当前不一致时拒绝；返回新的修订号 */
export const saveDramaCanvas = async <T = DramaCanvasDocument>(data: AiDramaCanvasSaveReqVO<T>) => {
  return await request.put<number>({ url: `/ai1/drama/canvas/save`, data })
}

/** 获得【我的】项目的 3D 导演工程：未保存过时，修订号为 0、文档为空 */
export const getDramaDirector = async <T = any>(projectId: number, nodeId: string) => {
  return await request.get<AiDramaDirectorRespVO<T>>({
    url: `/ai1/drama/canvas/get-director?projectId=${projectId}&nodeId=${encodeURIComponent(nodeId)}`
  })
}

/** 保存【我的】项目的 3D 导演工程：修订号与当前不一致时拒绝；返回新的修订号 */
export const saveDramaDirector = async <T = any>(data: AiDramaDirectorSaveReqVO<T>) => {
  return await request.put<number>({ url: `/ai1/drama/canvas/save-director`, data })
}
