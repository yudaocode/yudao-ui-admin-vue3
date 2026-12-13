// ========== PMS 项目 ==========

/** PMS 项目分组类型 */
export const PmsProjectGroupType = {
  ALL: 1,
  UNGROUPED: 2,
  CUSTOM: 3
} as const

/** PMS 项目状态 */
export const PmsProjectStatus = {
  ACTIVE: 1,
  ARCHIVED: 2,
  RECYCLED: 3
} as const

/** PMS 项目类型 */
export const PmsProjectType = {
  GENERAL: 1,
  AGILE: 2
} as const

/** PMS 项目优先级 */
export const PmsProjectLevel = {
  NORMAL: 3
} as const

/** PMS 项目列表场景 */
export const PmsProjectSceneType = {
  ALL: 1,
  MANAGED: 2,
  PARTICIPATED: 3
} as const

/** PMS 项目排序类型 */
export const PmsProjectSortType = {
  ACCESS_TIME: 1,
  CREATE_TIME: 2
} as const

/** PMS 项目成员权限级别 */
export const PmsProjectMemberLevel = {
  OWNER: 1,
  ADMIN: 2,
  WRITE: 3,
  READ: 4
} as const

/** PMS 项目迭代状态 */
export const PmsIterationStatus = {
  PLANNED: 1,
  ACTIVE: 2,
  COMPLETED: 3
} as const

/** PMS 工作项类型 */
export const PmsWorkItemType = {
  REQUIREMENT: 2,
  TASK: 3,
  DEFECT: 4
} as const

/** PMS 工作项语义状态 */
export const PmsWorkItemStatusType = {
  PENDING: 1,
  PROCESSING: 2,
  COMPLETED: 3
} as const

/** PMS 工作项生命周期状态 */
export const PmsWorkItemLifecycleStatus = {
  ACTIVE: 1,
  ARCHIVED: 2,
  RECYCLED: 3
} as const

/** PMS 工作项优先级 */
export const PmsWorkItemPriority = {
  NONE: 0,
  LOW: 1,
  MEDIUM: 2,
  HIGH: 3
} as const

/** PMS 缺陷类型 */
export const PmsWorkItemDefectType = {
  FUNCTION: 1,
  UI: 2,
  USABILITY: 3,
  SECURITY: 4,
  PERFORMANCE: 5,
  CODE: 6
} as const

// ========== PMS 知识库 ==========

/** PMS 知识库文档类型 */
export const PmsKnowledgeDocumentType = {
  RICH_TEXT: 3,
  FILE: 4
} as const

/** PMS 知识库允许上传的文件扩展名 */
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
] as const

/** PMS 知识库单文件上传上限，单位：MB */
export const PmsKnowledgeUploadFileSize = 100

/** PMS 知识对象类型 */
export const PmsKnowledgeObjectType = {
  LIBRARY: 1,
  FOLDER: 2,
  DOCUMENT: 3,
  FILE: 4
} as const

/** PMS 知识内容根节点编号 */
export const PmsKnowledgeRootId = 0

/** PMS 知识库文档状态 */
export const PmsKnowledgeDocumentStatus = {
  DRAFT: 0,
  NORMAL: 1,
  TEMPLATE: 2
} as const

/** PMS 知识内容协作等级 */
export const PmsKnowledgeContentLevel = {
  MANAGE: 1,
  EDIT: 2,
  PREVIEW: 3,
  DOWNLOAD: 4,
  UPLOAD_DOWNLOAD: 5
} as const

/** PMS 知识内容协作者身份类型 */
export const PmsKnowledgeContentIdentityType = {
  USER: 'user',
  DEPT: 'dept'
} as const
export type PmsKnowledgeContentIdentityType =
  (typeof PmsKnowledgeContentIdentityType)[keyof typeof PmsKnowledgeContentIdentityType]

/** PMS 知识库分组类型 */
export const PmsKnowledgeGroupType = {
  ALL: 1,
  UNGROUPED: 2,
  CUSTOM: 3
} as const

/** PMS 知识库成员等级 */
export const PmsKnowledgeLibraryMemberLevel = {
  CREATOR: 1,
  ADMIN: 2,
  MEMBER: 3
} as const
