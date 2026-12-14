import request from '@/config/axios'

/** AI 技能信息 */
export interface SkillVO {
  id?: number // 编号
  name: string // 名称：英文字母、数字、中划线，最多 100 字符，创建后不可修改
  description?: string // 简介：给人阅读，与 SKILL.md 头信息的 description 互不联动
  version: string // 版本
  status: number // 状态
  userId?: number // 所有者编号：新增时由服务端取登录用户
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧页面不展示）
  fileCount?: number // 文件数量
  agentNames?: string[] // 引用的 Agent 名称
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** AI 技能文件信息 */
export interface SkillFileVO {
  id: number // 编号
  skillId: number // 技能编号
  parentId: number // 父目录编号
  name: string // 名称
  type: number // 类型，参见 AiSkillFileTypeEnum
  fileType?: string // 文件扩展名
  content?: string // 文件内容
  fileSize?: number // 内容字节数
  locked: boolean // 是否固定
  sort: number // 排序
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
  children?: SkillFileVO[] // 子节点
}

/** AI 技能 ZIP 导入的解析结果 */
export interface SkillImportZipPreviewRespVO {
  name: string // 技能名称，取自 SKILL.md 头信息
  description: string // 技能简介，取自 SKILL.md 头信息的 description
  version: string // 版本，取自 SKILL.md 头信息的 version；没有写时为默认版本
  fileCount: number // 文件数量
  directoryCount: number // 目录数量
  content: string // SKILL.md 的内容
  exists: boolean // 我是否已有同名技能
}

/** AI 技能从 Git 导入的请求 */
export interface SkillImportGitReqVO {
  url: string // 仓库地址，只支持 http / https
  branch?: string // 分支；为空时取仓库的默认分支
  directory?: string // 子目录；为空表示仓库根目录
  token?: string // 访问令牌；只用于本次拉取，不保存
  overwrite?: boolean // 我已有同名技能时是否覆盖
}

/** AI 技能从 Git 导入的结果 */
export interface SkillImportGitRespVO {
  id: number // 技能编号
  name: string // 技能名称
  fileCount: number // 导入的文件数量
  skippedCount: number // 没有导入的文件数量
  skippedPaths?: string[] // 没有导入的文件路径，最多 50 条
}

// AI 技能 API
export const SkillApi = {
  // 查询技能分页（控制台，ai1:skill:query）
  getSkillPage: async (params: any) => {
    return await request.get({ url: `/ai1/skill/page`, params })
  },

  // 查询我的技能分页
  getSkillMyPage: async (params: any) => {
    return await request.get({ url: `/ai1/skill/my-page`, params })
  },

  // 查询技能市场分页
  getSkillMarketPage: async (params: any) => {
    return await request.get({ url: `/ai1/skill/market-page`, params })
  },

  // 查询技能详情：本人的、公开的，或拥有发布权限的管理员可看
  getSkill: async (id: number): Promise<SkillVO> => {
    return await request.get({ url: `/ai1/skill/get?id=` + id })
  },

  // 查询当前用户可用的技能精简列表：只有编号、名称、描述
  getSkillSimpleList: async (): Promise<SkillVO[]> => {
    return await request.get({ url: `/ai1/skill/simple-list` })
  },

  // 新增我的技能
  createSkillMy: async (data: SkillVO) => {
    return await request.post({ url: `/ai1/skill/create-my`, data })
  },

  // ZIP 导入我的技能：单个 ZIP 对应一个技能，根级必须有 SKILL.md；overwrite 为 true 时覆盖我已有的同名技能
  importSkillZipMy: async (file: File, overwrite?: boolean): Promise<number> => {
    const data = new FormData()
    data.append('file', file)
    data.append('overwrite', String(!!overwrite))
    const res = await request.upload({ url: `/ai1/skill/import-zip-my`, data })
    return res.data
  },

  // 解析我的技能 ZIP 包：导入前确认用，不落库
  previewSkillZipImportMy: async (file: File): Promise<SkillImportZipPreviewRespVO> => {
    const data = new FormData()
    data.append('file', file)
    const res = await request.upload({ url: `/ai1/skill/import-zip-preview-my`, data })
    return res.data
  },

  // 从 Git 导入我的技能：一次性拉取，仓库较大时耗时较长
  importSkillGitMy: async (data: SkillImportGitReqVO): Promise<SkillImportGitRespVO> => {
    return await request.post({ url: `/ai1/skill/import-git-my`, data, timeout: 150000 })
  },

  // AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库
  generateSkillDraft: async (data: { skillId: number; requirement?: string }): Promise<string> => {
    return await request.post({ url: `/ai1/skill/generate-draft`, data, timeout: 120000 })
  },
  // AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库
  optimizeSkillDraft: async (data: {
    skillId: number
    requirement?: string
    content: string
  }): Promise<string> => {
    return await request.post({ url: `/ai1/skill/optimize-draft`, data, timeout: 120000 })
  },

  // 修改我的技能
  updateSkillMy: async (data: SkillVO) => {
    return await request.put({ url: `/ai1/skill/update-my`, data })
  },

  // 上架/下架技能到市场（控制台，ai1:skill:publish）
  updateSkillPublicStatus: async (id: number, publicStatus: boolean) => {
    return await request.put({
      url: `/ai1/skill/update-public-status`,
      params: { id, publicStatus }
    })
  },

  // 删除我的技能
  deleteSkillMy: async (id: number) => {
    return await request.delete({ url: `/ai1/skill/delete-my?id=` + id })
  }
}

// AI 技能文件 API
export const SkillFileApi = {
  // 查询技能文件列表
  getSkillFileList: async (skillId: number): Promise<SkillFileVO[]> => {
    return await request.get({ url: `/ai1/skill/file/list?skillId=` + skillId })
  },

  // 查询技能文件详情
  getSkillFile: async (id: number): Promise<SkillFileVO> => {
    return await request.get({ url: `/ai1/skill/file/get?id=` + id })
  },

  // 新增技能文件
  createSkillFile: async (data: {
    skillId: number
    parentId: number
    name: string
    type: number
  }): Promise<number> => {
    return await request.post({ url: `/ai1/skill/file/create`, data })
  },

  // 重命名技能文件
  renameSkillFile: async (data: { id: number; name: string }) => {
    return await request.put({ url: `/ai1/skill/file/rename`, data })
  },

  // 移动技能文件
  moveSkillFile: async (data: { id: number; parentId: number }) => {
    return await request.put({ url: `/ai1/skill/file/move`, data })
  },

  // 修改技能文件内容
  updateSkillFileContent: async (data: { id: number; content: string }) => {
    return await request.put({ url: `/ai1/skill/file/update-content`, data })
  },

  // 删除技能文件
  deleteSkillFile: async (id: number) => {
    return await request.delete({ url: `/ai1/skill/file/delete?id=` + id })
  }
}
