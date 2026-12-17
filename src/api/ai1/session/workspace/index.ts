import request from '@/config/axios'

/** AI 会话工作空间文件 Response VO：文件或目录 */
export interface AiSessionWorkspaceFileRespVO {
  path: string // 相对会话工作目录的路径，以 / 分隔
  directory: boolean // 是否目录
  size?: number // 文件大小，单位：字节；目录为空
  updateTime?: number // 最后修改时间
}

/** AI 会话工作空间 Response VO：会话在沙箱里的工作目录 */
export interface AiSessionWorkspaceRespVO {
  available: boolean // 会话是否已有工作目录
  writable: boolean // 是否可以上传
  reason?: string // 不可用的原因
  backendType?: number // 执行后端，参见 AiSandboxBackendTypeEnum 枚举
  workingDirectory?: string // 工具看到的会话工作目录
  files: AiSessionWorkspaceFileRespVO[] // 文件与目录，按路径排序
}

/** AI 会话工作空间上传 Request VO */
export interface AiSessionWorkspaceUploadReqVO {
  sessionId: number // 会话编号
  directory?: string // 目标目录，为空表示工作目录根
  unzip?: boolean // 是否把 ZIP 解压到目标目录
  file: File // 上传的文件
}

/** AI 会话工作空间删除 Request VO */
export interface AiSessionWorkspaceDeleteReqVO {
  sessionId: number // 会话编号
  paths: string[] // 要删除的文件、目录路径
}

/** AI 会话工作空间打包下载 Request VO */
export interface AiSessionWorkspaceDownloadZipReqVO {
  sessionId: number // 会话编号
  paths?: string[] // 要打包的文件、目录路径，为空时打包全部
}

/** 查询【我的】会话工作空间 */
export const getSessionWorkspaceMy = async (sessionId: number) => {
  return await request.get<AiSessionWorkspaceRespVO>({
    url: '/ai1/session/workspace/get-my',
    params: { sessionId }
  })
}

/** 上传文件到【我的】会话工作空间：同名文件覆盖；unzip 为 true 时把 ZIP 解压到目标目录 */
export const uploadSessionWorkspaceFileMy = async (params: AiSessionWorkspaceUploadReqVO) => {
  const data = new FormData()
  data.append('sessionId', String(params.sessionId))
  data.append('directory', params.directory || '')
  data.append('unzip', String(!!params.unzip))
  data.append('file', params.file)
  const res = await request.upload<IResponse<boolean>>({
    url: '/ai1/session/workspace/upload-my',
    data
  })
  return res.data
}

/** 批量删除【我的】会话工作空间里的文件、目录 */
export const deleteSessionWorkspaceFileListMy = async (data: AiSessionWorkspaceDeleteReqVO) => {
  return await request.delete<boolean>({ url: '/ai1/session/workspace/delete-my', data })
}

/** 清空【我的】会话工作空间 */
export const clearSessionWorkspaceMy = async (sessionId: number) => {
  return await request.delete<boolean>({
    url: '/ai1/session/workspace/clear-my?sessionId=' + sessionId
  })
}

/** 下载【我的】会话工作空间里的一个文件，也用于预览 */
export const downloadSessionWorkspaceFileMy = async (sessionId: number, path: string) => {
  return await request.download<Blob>({
    url: '/ai1/session/workspace/download-my',
    params: { sessionId, path }
  })
}

/** 打包下载【我的】会话工作空间里的文件、目录；路径为空时打包全部 */
export const downloadSessionWorkspaceZipMy = async (data: AiSessionWorkspaceDownloadZipReqVO) => {
  return await request.download<Blob>({
    url: '/ai1/session/workspace/download-zip-my',
    method: 'POST',
    data
  })
}
