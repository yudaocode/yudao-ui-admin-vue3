<template>
  <div
    class="w-320px flex flex-shrink-0 flex-col overflow-hidden rounded-6px border border-[var(--el-border-color-light)] border-solid"
  >
    <!-- 工具栏 -->
    <div
      class="flex items-center justify-between px-10px py-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid"
    >
      <span class="font-600">文件</span>
      <el-button-group>
        <el-tooltip content="新建文件" placement="top">
          <el-button
            v-if="!readonly"
            v-hasPermi="['ai1:skill:update']"
            @click="handleCreate(false)"
          >
            <Icon icon="ep:document-add" />
          </el-button>
        </el-tooltip>
        <el-tooltip content="新建目录" placement="top">
          <el-button v-if="!readonly" v-hasPermi="['ai1:skill:update']" @click="handleCreate(true)">
            <Icon icon="ep:folder-add" />
          </el-button>
        </el-tooltip>
        <el-tooltip content="重命名" placement="top">
          <el-button
            :disabled="!selectedNode || selectedNode.locked"
            v-if="!readonly"
            v-hasPermi="['ai1:skill:update']"
            @click="handleRename"
          >
            <Icon icon="ep:edit" />
          </el-button>
        </el-tooltip>
        <el-tooltip content="删除" placement="top">
          <el-button
            :disabled="!selectedNode || selectedNode.locked"
            v-if="!readonly"
            v-hasPermi="['ai1:skill:update']"
            @click="handleDelete"
          >
            <Icon icon="ep:delete" />
          </el-button>
        </el-tooltip>
      </el-button-group>
    </div>
    <!-- 文件树 -->
    <div
      v-loading="loading"
      class="max-h-[calc(100vh-260px)] min-h-420px flex-1 overflow-auto px-6px py-8px"
    >
      <el-tree
        ref="treeRef"
        :data="treeData"
        node-key="id"
        :props="{ children: 'children', label: 'name' }"
        default-expand-all
        :expand-on-click-node="false"
        highlight-current
        :draggable="!readonly"
        :allow-drag="allowDrag"
        :allow-drop="allowDrop"
        @node-click="handleNodeClick"
        @node-drop="handleNodeDrop"
      >
        <template #default="{ data }">
          <span class="w-full flex items-center gap-4px overflow-hidden">
            <Icon :icon="isDirectory(data) ? 'ep:folder' : 'ep:document'" />
            <span class="truncate">{{ data.name }}</span>
            <el-tooltip v-if="dirtyIds?.includes(data.id)" content="有未保存的修改">
              <span
                class="h-8px w-8px flex-shrink-0 rounded-full bg-[var(--el-color-warning)]"
              ></span>
            </el-tooltip>
            <el-tooltip v-if="data.locked" content="固定文件/目录不可删除、改名或移动">
              <Icon icon="ep:lock" class="ml-auto mr-8px text-[var(--el-color-warning)]" />
            </el-tooltip>
          </span>
        </template>
      </el-tree>
    </div>
  </div>
</template>
<script setup lang="ts">
import type { AllowDropFunction, AllowDropType, NodeDropType, TreeInstance } from 'element-plus'
import { handleTree } from '@/utils/tree'
import type { AiSkillFileRespVO } from '@/api/ai1/skill'
import {
  createSkillFile,
  deleteSkillFile,
  getSkillFileList,
  moveSkillFile,
  renameSkillFile
} from '@/api/ai1/skill'
import { AiSkillFileTypeEnum } from '@/views/ai1/utils/constants'

/** AI 技能文件树 */
defineOptions({ name: 'AiSkillFileTree' })

const props = defineProps<{
  skillId: number // 技能编号
  readonly?: boolean // 是否只读
  dirtyIds?: number[] // 有未保存修改的文件编号
}>()
const emit = defineEmits<{
  select: [node?: AiSkillFileRespVO] // 选中节点
  loaded: [ids: number[]] // 文件树加载完成，携带现存的全部节点编号
}>()

/** el-tree 节点类型 */
type TreeNode = Parameters<AllowDropFunction>[1]

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const treeRef = ref<TreeInstance>() // 树组件 Ref
const loading = ref(false) // 树的加载中
const treeData = ref<AiSkillFileRespVO[]>([]) // 树的数据
const selectedNode = ref<AiSkillFileRespVO>() // 当前选中的节点

/** 是否为目录节点 */
const isDirectory = (node: AiSkillFileRespVO) => node.type === AiSkillFileTypeEnum.DIRECTORY

/** 查找节点 */
const findNode = (nodes: AiSkillFileRespVO[], id: number): AiSkillFileRespVO | undefined => {
  for (const node of nodes) {
    if (node.id === id) {
      return node
    }
    const child = node.children ? findNode(node.children, id) : undefined
    if (child) {
      return child
    }
  }
  return undefined
}

/** 加载文件树 */
const loadTree = async () => {
  loading.value = true
  try {
    const list = await getSkillFileList(props.skillId)
    treeData.value = handleTree(list)
    emit(
      'loaded',
      list.map((item) => item.id)
    )
  } finally {
    loading.value = false
  }
  // 保留当前选中；尚未选中（首次进入）时，默认选中根级 SKILL.md
  const selectedId = selectedNode.value?.id
  selectedNode.value = selectedId
    ? findNode(treeData.value, selectedId)
    : treeData.value.find((node) => node.parentId === 0 && node.name === 'SKILL.md')
  emit('select', selectedNode.value)
  await nextTick()
  treeRef.value?.setCurrentKey(selectedNode.value?.id)
}

/** 点击节点 */
const handleNodeClick = (data: AiSkillFileRespVO) => {
  selectedNode.value = data
  emit('select', data)
}

// ==================== 拖拽移动 ====================

/** 固定节点不可拖拽 */
const allowDrag = (node: TreeNode) => !node.data.locked

/** 是否允许放置：拖入内部时，目标必须是目录 */
const allowDrop = (_draggingNode: TreeNode, dropNode: TreeNode, type: AllowDropType) => {
  return type !== 'inner' || isDirectory(dropNode.data as AiSkillFileRespVO)
}

/** 拖拽完成 */
const handleNodeDrop = async (
  draggingNode: TreeNode,
  dropNode: TreeNode,
  dropType: NodeDropType
) => {
  const dragging = draggingNode.data as AiSkillFileRespVO
  // 计算新的父目录
  const parentId =
    dropType === 'inner'
      ? (dropNode.data as AiSkillFileRespVO).id
      : dropNode.level > 1 && dropNode.parent
        ? (dropNode.parent.data as AiSkillFileRespVO).id
        : 0
  if (parentId === dragging.parentId) {
    await loadTree()
    return
  }
  try {
    await moveSkillFile({ id: dragging.id, parentId })
    message.success('移动成功')
  } finally {
    // 刷新文件树
    await loadTree()
  }
}

// ==================== 新建 / 重命名 / 删除 ====================

/** 新建文件或目录 */
const handleCreate = async (directory: boolean) => {
  const node = selectedNode.value
  const parentId = node ? (isDirectory(node) ? node.id : node.parentId) : 0
  try {
    // 输入名称
    const { value } = await ElMessageBox.prompt(
      directory ? '请输入目录名称' : '请输入文件名（含扩展名，如 guide.md）',
      directory ? '新建目录' : '新建文件',
      { inputPattern: /\S/, inputErrorMessage: '名称不能为空' }
    )
    // 发起新建
    await createSkillFile({
      skillId: props.skillId,
      parentId,
      name: value.trim(),
      type: directory ? AiSkillFileTypeEnum.DIRECTORY : AiSkillFileTypeEnum.FILE
    })
    message.success(t('common.createSuccess'))
    // 刷新文件树
    await loadTree()
  } catch {}
}

/** 重命名 */
const handleRename = async () => {
  const node = selectedNode.value
  if (!node || node.locked) {
    return
  }
  try {
    // 输入新名称
    const { value } = await ElMessageBox.prompt('请输入新的名称', '重命名', {
      inputValue: node.name,
      inputPattern: /\S/,
      inputErrorMessage: '名称不能为空'
    })
    // 发起重命名
    await renameSkillFile({ id: node.id, name: value.trim() })
    message.success(t('common.updateSuccess'))
    // 刷新文件树
    await loadTree()
  } catch {}
}

/** 删除 */
const handleDelete = async () => {
  const node = selectedNode.value
  if (!node || node.locked) {
    return
  }
  const label = isDirectory(node) ? '目录' : '文件'
  try {
    // 删除的二次确认
    await message.delConfirm(`是否确认删除${label}"${node.name}"？（目录将递归删除其全部内容）`)
    // 发起删除
    await deleteSkillFile(node.id)
    message.success(t('common.delSuccess'))
    // 刷新文件树
    await loadTree()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  loadTree()
})
</script>
