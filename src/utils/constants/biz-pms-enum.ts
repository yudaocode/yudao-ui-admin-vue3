// ========== PMS 项目 ==========

/** PMS 项目分组类型 */
export const PmsProjectGroupType = {
  ALL: 1, // 全部项目
  UNGROUPED: 2, // 未分组
  CUSTOM: 3 // 自定义分组
} as const

/** PMS 项目状态 */
export const PmsProjectStatus = {
  ACTIVE: 1, // 进行中
  ARCHIVED: 2, // 已归档
  RECYCLED: 3 // 回收站
} as const

/** PMS 项目类型 */
export const PmsProjectType = {
  GENERAL: 1, // 通用项目
  AGILE: 2 // 敏捷开发项目
} as const

/** PMS 项目优先级 */
export const PmsProjectLevel = {
  NORMAL: 3 // 普通
} as const

/** PMS 项目列表场景 */
export const PmsProjectSceneType = {
  ALL: 1, // 全部项目
  MANAGED: 2, // 我负责的
  PARTICIPATED: 3 // 我参与的
} as const

/** PMS 项目排序类型 */
export const PmsProjectSortType = {
  ACCESS_TIME: 1, // 按访问时间
  CREATE_TIME: 2 // 按创建时间
} as const

/** PMS 项目成员权限级别 */
export const PmsProjectMemberLevel = {
  OWNER: 1, // 项目拥有者
  ADMIN: 2, // 项目管理员
  WRITE: 3, // 编辑
  READ: 4 // 只读
} as const

/** PMS 项目迭代状态 */
export const PmsIterationStatus = {
  PLANNED: 1, // 未开始
  ACTIVE: 2, // 进行中
  COMPLETED: 3 // 已完成
} as const

/** PMS 工作项类型 */
export const PmsWorkItemType = {
  REQUIREMENT: 2, // 需求
  TASK: 3, // 任务
  DEFECT: 4 // 缺陷
} as const

/** PMS 工作项语义状态 */
export const PmsWorkItemStatusType = {
  PENDING: 1, // 未开始
  PROCESSING: 2, // 进行中
  COMPLETED: 3 // 已完成
} as const

/** PMS 工作项生命周期状态 */
export const PmsWorkItemLifecycleStatus = {
  ACTIVE: 1, // 正常
  ARCHIVED: 2, // 已归档
  RECYCLED: 3 // 回收站
} as const

/** PMS 工作项优先级 */
export const PmsWorkItemPriority = {
  NONE: 0, // 无
  LOW: 1, // 低
  MEDIUM: 2, // 中
  HIGH: 3 // 高
} as const

/** PMS 缺陷类型 */
export const PmsWorkItemDefectType = {
  FUNCTION: 1, // 功能问题
  UI: 2, // 界面优化
  USABILITY: 3, // 易用性问题
  SECURITY: 4, // 安全问题
  PERFORMANCE: 5, // 性能问题
  CODE: 6 // 代码错误
} as const

// ========== PMS 知识库 ==========

/** PMS 知识库文档类型 */
export const PmsKnowledgeDocumentType = {
  RICH_TEXT: 3, // 富文本
  FILE: 4 // 文件
} as const

export const PmsKnowledgeUploadFileTypes = [
  'doc',
  'docx',
  'xls',
  'xlsx',
  'ppt',
  'pptx',
  'txt',
  'pdf',
  'rar',
  'zip',
  'png',
  'jpg',
  'jpeg'
] as const // PMS 知识库允许上传的文件扩展名

export const PmsKnowledgeUploadFileSize = 100 // PMS 知识库单文件上传上限，单位：MB

/** PMS 知识对象类型 */
export const PmsKnowledgeObjectType = {
  LIBRARY: 1, // 知识库
  FOLDER: 2, // 文件夹
  DOCUMENT: 3, // 文档
  FILE: 4 // 文件
} as const

export const PmsKnowledgeRootId = 0 // PMS 知识内容根节点编号

/** PMS 知识库文档状态 */
export const PmsKnowledgeDocumentStatus = {
  DRAFT: 0, // 草稿
  NORMAL: 1, // 正常
  TEMPLATE: 2 // 模板
} as const

/** PMS 知识内容协作等级 */
export const PmsKnowledgeContentLevel = {
  MANAGE: 1, // 管理员
  EDIT: 2, // 可编辑
  PREVIEW: 3, // 仅预览
  DOWNLOAD: 4, // 可下载
  UPLOAD_DOWNLOAD: 5 // 可上传下载
} as const

/** PMS 知识内容协作者身份类型 */
export const PmsKnowledgeContentIdentityType = {
  USER: 'user', // 用户
  DEPT: 'dept' // 部门
} as const
export type PmsKnowledgeContentIdentityType =
  (typeof PmsKnowledgeContentIdentityType)[keyof typeof PmsKnowledgeContentIdentityType]

/** PMS 知识库分组类型 */
export const PmsKnowledgeGroupType = {
  ALL: 1, // 全部知识库
  UNGROUPED: 2, // 未分组
  CUSTOM: 3 // 自定义分组
} as const

/** PMS 知识库成员等级 */
export const PmsKnowledgeLibraryMemberLevel = {
  CREATOR: 1, // 创建人
  ADMIN: 2, // 管理员
  MEMBER: 3 // 成员
} as const
