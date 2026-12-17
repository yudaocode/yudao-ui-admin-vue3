import request from '@/config/axios'

/** AI 技能分页 Request VO */
export interface AiSkillPageReqVO extends PageParam {
  name?: string // 名称，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  publicStatus?: boolean // 是否公开
  userId?: number // 所有者编号；【我的】接口由后端填充，不传
}

/** AI 技能新增/修改 Request VO */
export interface AiSkillSaveReqVO {
  id?: number // 编号
  name: string // 名称：英文字母、数字、中划线，最多 100 字符，创建后不可修改
  description: string // 简介：给人阅读，与 SKILL.md 头信息的 description 互不联动
  version: string // 版本
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 技能 Response VO */
export interface AiSkillRespVO {
  id: number // 编号
  name: string // 名称
  description: string // 简介
  version: string // 版本
  status: number // 状态，参见 CommonStatusEnum 枚举
  userId?: number // 所有者编号
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧页面不展示）
  fileCount?: number // 文件数量
  agentNames?: string[] // 引用的 Agent 名称
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI 技能 SKILL.md 草稿生成 Request VO */
export interface AiSkillDraftReqVO {
  skillId: number // 技能编号
  requirement?: string // 需求说明
}

/** AI 技能 SKILL.md 草稿优化 Request VO */
export interface AiSkillDraftOptimizeReqVO {
  skillId: number // 技能编号
  requirement?: string // 优化要求
  content: string // 当前 SKILL.md 内容
}

/** AI 技能 ZIP 导入预览 Response VO */
export interface AiSkillImportZipPreviewRespVO {
  name: string // 技能名称，取自 SKILL.md 头信息
  description: string // 技能简介，取自 SKILL.md 头信息的 description
  version: string // 版本，取自 SKILL.md 头信息的 version；没有写时为默认版本
  fileCount: number // 文件数量
  directoryCount: number // 目录数量
  content: string // SKILL.md 的内容
  exists: boolean // 我是否已有同名技能
}

/** AI 技能 Git 导入 Request VO */
export interface AiSkillImportGitReqVO {
  url: string // 仓库地址，只支持 http / https
  branch?: string // 分支；为空时取仓库的默认分支
  directory?: string // 子目录；为空表示仓库根目录
  token?: string // 访问令牌；只用于本次拉取，不保存
  overwrite?: boolean // 我已有同名技能时是否覆盖
}

/** AI 技能 Git 导入 Response VO */
export interface AiSkillImportGitRespVO {
  id: number // 技能编号
  name: string // 技能名称
  fileCount: number // 导入的文件数量
  skippedCount: number // 没有导入的文件数量
  skippedPaths?: string[] // 没有导入的文件路径，最多 50 条
}

/** AI 技能文件 Response VO */
export interface AiSkillFileRespVO {
  id: number // 编号
  skillId: number // 技能编号
  parentId: number // 父目录编号
  name: string // 名称
  type: number // 类型，参见 AiSkillFileTypeEnum 枚举
  fileType?: string // 文件扩展名
  content?: string // 文件内容
  fileSize: number // 内容字节数
  locked: boolean // 是否固定
  sort: number // 排序
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
  children?: AiSkillFileRespVO[] // 子节点，前端构建树时使用
}

/** AI 技能文件新增 Request VO */
export interface AiSkillFileCreateReqVO {
  skillId: number // 技能编号
  parentId: number // 父目录编号
  name: string // 名称
  type: number // 类型，参见 AiSkillFileTypeEnum 枚举
}

/** AI 技能文件重命名 Request VO */
export interface AiSkillFileRenameReqVO {
  id: number // 编号
  name: string // 新名称
}

/** AI 技能文件移动 Request VO */
export interface AiSkillFileMoveReqVO {
  id: number // 编号
  parentId: number // 目标父目录编号
}

/** AI 技能文件保存内容 Request VO */
export interface AiSkillFileContentReqVO {
  id: number // 编号
  content: string // 文件内容
}

/** 查询技能分页（控制台） */
export const getSkillPage = async (params: AiSkillPageReqVO) => {
  return await request.get<PageResult<AiSkillRespVO>>({ url: '/ai1/skill/page', params })
}

/** 查询【我的】技能分页 */
export const getSkillMyPage = async (params: AiSkillPageReqVO) => {
  return await request.get<PageResult<AiSkillRespVO>>({ url: '/ai1/skill/my-page', params })
}

/** 查询技能市场分页 */
export const getSkillMarketPage = async (params: AiSkillPageReqVO) => {
  return await request.get<PageResult<AiSkillRespVO>>({ url: '/ai1/skill/market-page', params })
}

/** 查询技能：本人的、公开的，或拥有发布权限的管理员可看 */
export const getSkill = async (id: number) => {
  return await request.get<AiSkillRespVO>({ url: '/ai1/skill/get?id=' + id })
}

/** 查询可用技能精简列表：只有编号、名称、描述 */
export const getSimpleSkillList = async () => {
  return await request.get<AiSkillRespVO[]>({ url: '/ai1/skill/simple-list' })
}

/** 新增【我的】技能 */
export const createSkillMy = async (data: AiSkillSaveReqVO) => {
  return await request.post<number>({ url: '/ai1/skill/create-my', data })
}

/** ZIP 导入【我的】技能：单个 ZIP 对应一个技能，根级必须有 SKILL.md；overwrite 为 true 时覆盖我已有的同名技能 */
export const importSkillZipMy = async (file: File, overwrite?: boolean) => {
  const data = new FormData()
  data.append('file', file)
  data.append('overwrite', String(!!overwrite))
  const res = await request.upload<IResponse<number>>({ url: '/ai1/skill/import-zip-my', data })
  return res.data
}

/** 解析【我的】技能 ZIP 包：导入前确认用，不落库 */
export const previewSkillZipImportMy = async (file: File) => {
  const data = new FormData()
  data.append('file', file)
  const res = await request.upload<IResponse<AiSkillImportZipPreviewRespVO>>({
    url: '/ai1/skill/import-zip-preview-my',
    data
  })
  return res.data
}

/** 从 Git 导入【我的】技能：一次性拉取，仓库较大时耗时较长 */
export const importSkillGitMy = async (data: AiSkillImportGitReqVO) => {
  return await request.post<AiSkillImportGitRespVO>({
    url: '/ai1/skill/import-git-my',
    data,
    timeout: 150000
  })
}

/** AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库 */
export const generateSkillDraft = async (data: AiSkillDraftReqVO) => {
  return await request.post<string>({ url: '/ai1/skill/generate-draft', data, timeout: 120000 })
}

/** AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库 */
export const optimizeSkillDraft = async (data: AiSkillDraftOptimizeReqVO) => {
  return await request.post<string>({ url: '/ai1/skill/optimize-draft', data, timeout: 120000 })
}

/** 更新【我的】技能 */
export const updateSkillMy = async (data: AiSkillSaveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/skill/update-my', data })
}

/** 上架、下架技能市场 */
export const updateSkillPublicStatus = async (id: number, publicStatus: boolean) => {
  return await request.put<boolean>({
    url: '/ai1/skill/update-public-status',
    params: { id, publicStatus }
  })
}

/** 删除【我的】技能 */
export const deleteSkillMy = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/skill/delete-my?id=' + id })
}

/** 查询技能文件列表 */
export const getSkillFileList = async (skillId: number) => {
  return await request.get<AiSkillFileRespVO[]>({ url: '/ai1/skill/file/list?skillId=' + skillId })
}

/** 查询技能文件 */
export const getSkillFile = async (id: number) => {
  return await request.get<AiSkillFileRespVO>({ url: '/ai1/skill/file/get?id=' + id })
}

/** 新增技能目录或文件 */
export const createSkillFile = async (data: AiSkillFileCreateReqVO) => {
  return await request.post<number>({ url: '/ai1/skill/file/create', data })
}

/** 重命名技能目录或文件 */
export const renameSkillFile = async (data: AiSkillFileRenameReqVO) => {
  return await request.put<boolean>({ url: '/ai1/skill/file/rename', data })
}

/** 移动技能目录或文件 */
export const moveSkillFile = async (data: AiSkillFileMoveReqVO) => {
  return await request.put<boolean>({ url: '/ai1/skill/file/move', data })
}

/** 更新技能文件内容 */
export const updateSkillFileContent = async (data: AiSkillFileContentReqVO) => {
  return await request.put<boolean>({ url: '/ai1/skill/file/update-content', data })
}

/** 删除技能目录或文件 */
export const deleteSkillFile = async (id: number) => {
  return await request.delete<boolean>({ url: '/ai1/skill/file/delete?id=' + id })
}
