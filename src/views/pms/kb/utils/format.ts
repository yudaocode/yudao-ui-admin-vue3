import { PmsKnowledgeDocumentStatus, PmsKnowledgeObjectType } from '@/utils/constants'
import { formatFileSize } from '@/utils/file'

/** 获得知识对象图标 */
export function getKnowledgeObjectIcon(type: number) {
  return (
    {
      [PmsKnowledgeObjectType.LIBRARY]: 'ep:notebook',
      [PmsKnowledgeObjectType.FOLDER]: 'ep:folder',
      [PmsKnowledgeObjectType.DOCUMENT]: 'ep:document',
      [PmsKnowledgeObjectType.FILE]: 'ep:paperclip'
    }[type] || 'ep:question-filled'
  )
}

/** 知识库文档状态对应的标签类型 */
export function getKnowledgeDocumentStatusTagType(status: number) {
  return status === PmsKnowledgeDocumentStatus.NORMAL ? 'success' : 'info'
}

/** 格式化知识库文件大小 */
export function formatKnowledgeFileSize(size?: number) {
  if (size === undefined || size === null || size < 0) return ''
  return formatFileSize(size)
}
