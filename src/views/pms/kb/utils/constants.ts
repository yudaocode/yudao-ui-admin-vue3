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

/** PMS 知识内容根节点编号 */
export const PmsKnowledgeRootId = 0

/** PMS 知识库文档状态 */
export const PmsKnowledgeDocumentStatus = {
  DRAFT: 0,
  NORMAL: 1,
  TEMPLATE: 2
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
