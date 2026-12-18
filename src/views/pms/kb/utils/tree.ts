import type {
  PmsKnowledgeTreeDocumentNodeRespVO,
  PmsKnowledgeTreeFolderNodeRespVO
} from '@/api/pms/kb/content/folder'

import type { KnowledgeTreeNode } from '../document/types'

/** 构建文件夹树节点 */
export function buildFolderNode(folder: PmsKnowledgeTreeFolderNodeRespVO): KnowledgeTreeNode {
  return {
    key: `folder-${folder.id}`,
    entityId: folder.id,
    kind: 'folder',
    label: folder.title,
    currentUserLevel: folder.currentUserLevel,
    children: [...folder.children.map(buildFolderNode), ...folder.documents.map(buildDocumentNode)]
  }
}

/** 构建文档树节点 */
export function buildDocumentNode(document: PmsKnowledgeTreeDocumentNodeRespVO): KnowledgeTreeNode {
  return {
    key: `document-${document.id}`,
    entityId: document.id,
    kind: 'document',
    label: document.title,
    currentUserLevel: document.currentUserLevel,
    type: document.type,
    children: document.children.map(buildDocumentNode)
  }
}

/** 按节点标识查找目录树节点 */
export function findTreeNode(
  nodes: KnowledgeTreeNode[],
  key: string
): KnowledgeTreeNode | undefined {
  for (const node of nodes) {
    if (node.key === key) {
      return node
    }
    const child = findTreeNode(node.children, key)
    if (child) {
      return child
    }
  }
}
