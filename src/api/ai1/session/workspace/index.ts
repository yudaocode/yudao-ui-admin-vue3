import request from '@/config/axios'

/** 会话工作空间里的文件或目录 */
export interface SessionWorkspaceFile {
  path: string // 相对会话工作目录的路径，以 / 分隔
  directory: boolean // 是否目录
  size?: number // 文件大小，单位：字节；目录为空
  updateTime?: number // 最后修改时间
}

/** 会话的工作空间：会话在沙箱里的工作目录 */
export interface SessionWorkspace {
  available: boolean // 会话是否已有工作目录
  writable: boolean // 是否可以上传
  reason?: string // 不可用的原因
  backendType?: number // 执行后端
  workingDirectory?: string // 工具看到的会话工作目录
  truncated: boolean // 是否超出展示上限、只返回了一部分
  files: SessionWorkspaceFile[] // 文件与目录，按路径排序
}

// AI 会话工作空间 API
export const SessionWorkspaceApi = {
  // 获得【我的】会话的工作空间
  getSessionWorkspaceMy: async (sessionId: number): Promise<SessionWorkspace> => {
    return await request.get({ url: `/ai1/session/workspace/get-my`, params: { sessionId } })
  },

  // 上传文件到【我的】会话的工作空间：同名文件覆盖；unzip 为 true 时把 ZIP 解压到目标目录
  uploadSessionWorkspaceFileMy: async (params: {
    sessionId: number
    directory?: string
    unzip?: boolean
    file: File
  }) => {
    const data = new FormData()
    data.append('sessionId', String(params.sessionId))
    data.append('directory', params.directory || '')
    data.append('unzip', String(!!params.unzip))
    data.append('file', params.file)
    return await request.upload({ url: `/ai1/session/workspace/upload-my`, data })
  },

  // 删除【我的】会话工作空间里的文件、目录
  deleteSessionWorkspaceFileListMy: async (data: { sessionId: number; paths: string[] }) => {
    return await request.delete({ url: `/ai1/session/workspace/delete-my`, data })
  },

  // 清空【我的】会话的工作空间
  clearSessionWorkspaceMy: async (sessionId: number) => {
    return await request.delete({ url: `/ai1/session/workspace/clear-my?sessionId=` + sessionId })
  },

  // 下载【我的】会话工作空间里的一个文件，也用于预览
  downloadSessionWorkspaceFileMy: async (sessionId: number, path: string): Promise<Blob> => {
    return await request.download({
      url: `/ai1/session/workspace/download-my`,
      params: { sessionId, path }
    })
  },

  // 打包下载【我的】会话工作空间里的文件、目录；路径为空时打包全部
  downloadSessionWorkspaceZipMy: async (data: {
    sessionId: number
    paths?: string[]
  }): Promise<Blob> => {
    return await request.download({
      url: `/ai1/session/workspace/download-zip-my`,
      method: 'POST',
      data
    })
  }
}
