<!-- AI 会话的工作空间：会话在沙箱里的工作目录。目录树、上传（文件、文件夹、ZIP 解压）、打包下载、删除、预览；窄屏时叠在会话上方 -->
<script setup lang="ts">
import type { ElTree } from 'element-plus'
import type { AiSessionWorkspaceRespVO } from '@/api/ai/session/workspace'

import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { downloadFileFromBlobPart } from '@/utils/download'
import { formatFileSize } from '@/utils/file'
import { FilePreviewDialog } from '@/components/file-preview'
import {
  clearSessionWorkspaceMy,
  deleteSessionWorkspaceFileListMy,
  downloadSessionWorkspaceFileMy,
  downloadSessionWorkspaceZipMy,
  getSessionWorkspaceMy,
  uploadSessionWorkspaceFileMy
} from '@/api/ai/session/workspace'

defineOptions({ name: 'AiSessionWorkspace' })

type WorkspaceFile = AiSessionWorkspaceRespVO['files'][number] // 工作空间里的文件或目录

/** 目录树的节点 */
interface WorkspaceNode extends WorkspaceFile {
  name: string // 名称：路径的最后一级
  children: WorkspaceNode[] // 下级，文件为空
}

/** 待上传的文件 */
interface UploadItem {
  file: File // 文件
  directory: string // 目标目录，相对会话工作目录
  unzip: boolean // 是否解压
}

const PREVIEW_MAX_SIZE = 20 * 1024 * 1024 // 预览的文件大小上限，单位：字节；超出时提示下载

const props = defineProps<{
  sessionId?: number // 会话编号；新会话还没有创建时为空
}>()

const emit = defineEmits<{
  close: [] // 关闭
}>()

const message = useMessage()

const loading = ref(false)
const workspace = ref<AiSessionWorkspaceRespVO>()
const refreshTime = ref<Date>() // 最近一次刷新的时间
const treeRef = ref<InstanceType<typeof ElTree>>()
const checkedPaths = ref<string[]>([]) // 勾选的路径
const currentDirectory = ref('') // 上传的目标目录：最近点击的目录，或最近点击的文件所在的目录；空为根目录

const fileInputRef = ref<HTMLInputElement>()
const zipInputRef = ref<HTMLInputElement>()
const dragOver = ref(false) // 是否正拖到上传区域上方
const uploading = ref(false)
const uploadProgress = reactive({ done: 0, total: 0 }) // 上传进度
const downloadingAll = ref(false) // 下载全部中
const downloadingChecked = ref(false) // 打包下载勾选项中

const previewRef = ref<InstanceType<typeof FilePreviewDialog>>()
let previewUrl: string | undefined // 预览使用的临时地址，换文件、卸载时释放

const files = computed(() => workspace.value?.files || []) // 文件与目录
const fileCount = computed(() => files.value.filter((item) => !item.directory).length) // 文件数，不含目录
const uploadable = computed(
  () => !!props.sessionId && !!workspace.value?.writable && !uploading.value
) // 是否可以上传
const unavailableText = computed(() => {
  if (!props.sessionId) {
    return '发送第一条消息后可以使用工作空间'
  }
  if (!workspace.value) {
    return '正在加载'
  }
  return (
    workspace.value.reason || (workspace.value.writable ? '还没有文件，可以上传' : '工作空间不可用')
  )
}) // 不可用时的说明

const treeData = computed(() => {
  const roots: WorkspaceNode[] = []
  const nodes = new Map<string, WorkspaceNode>()
  // 上级目录的路径一定排在下级之前（后端按路径排序）；被截断时上级可能缺失，直接挂到根下
  for (const file of files.value) {
    const index = file.path.lastIndexOf('/')
    const node: WorkspaceNode = { ...file, name: file.path.slice(index + 1), children: [] }
    nodes.set(file.path, node)
    const parent = index > 0 ? nodes.get(file.path.slice(0, index)) : undefined
    ;(parent ? parent.children : roots).push(node)
  }
  const sort = (list: WorkspaceNode[]) => {
    list.sort(
      (a, b) => Number(b.directory) - Number(a.directory) || a.name.localeCompare(b.name, 'zh-CN')
    )
    list.forEach((item) => sort(item.children))
  }
  sort(roots)
  return roots
}) // 目录树：按路径把文件挂到上级目录下，同级目录在前、再按名称排序

/** 刷新：会话切换时一并清掉勾选与目标目录 */
async function refresh() {
  const sessionId = props.sessionId
  if (!sessionId) {
    workspace.value = undefined
    return
  }
  loading.value = true
  try {
    const data = await getSessionWorkspaceMy(sessionId)
    // 加载期间切换了会话：丢弃
    if (sessionId !== props.sessionId) {
      return
    }
    workspace.value = data
    refreshTime.value = new Date()
    // 已不存在的路径不再保留勾选、目标目录
    const paths = new Set(data.files.map((item) => item.path))
    checkedPaths.value = checkedPaths.value.filter((path) => paths.has(path))
    if (currentDirectory.value && !paths.has(currentDirectory.value)) {
      currentDirectory.value = ''
    }
    await nextTick()
    treeRef.value?.setCheckedKeys(checkedPaths.value)
  } finally {
    loading.value = false
  }
}

watch(
  () => props.sessionId,
  () => {
    workspace.value = undefined
    refreshTime.value = undefined
    checkedPaths.value = []
    currentDirectory.value = ''
    refresh()
  },
  { immediate: true }
)

/** 勾选变化 */
function handleCheck(_: WorkspaceNode, state: { checkedKeys: (string | number)[] }) {
  checkedPaths.value = state.checkedKeys.map(String)
}

/** 点击节点：目录作为上传的目标目录，文件打开预览 */
function handleNodeClick(node: WorkspaceNode) {
  if (node.directory) {
    currentDirectory.value = node.path
    return
  }
  const index = node.path.lastIndexOf('/')
  currentDirectory.value = index > 0 ? node.path.slice(0, index) : ''
  handlePreview(node)
}

// ==================== 上传 ====================

/** 打开文件选择 */
function pickFiles(zip: boolean) {
  ;(zip ? zipInputRef : fileInputRef).value?.click()
}

/** 选择了文件：「上传 ZIP」解压到目标目录，「上传文件」原样保存 */
function handleFilePick(event: Event) {
  const input = event.target as HTMLInputElement
  const unzip = input === zipInputRef.value
  const items = Array.from(input.files || []).map((file) => ({
    file,
    directory: currentDirectory.value,
    unzip
  }))
  input.value = ''
  upload(items)
}

/** 拖拽上传：文件夹按原有层级上传，.zip 解压到目标目录 */
async function handleDrop(event: DragEvent) {
  dragOver.value = false
  if (!uploadable.value || !event.dataTransfer) {
    return
  }
  // 条目要在事件回调里同步取出，之后再异步读取目录
  const entries = Array.from(event.dataTransfer.items || [])
    .map((item) => item.webkitGetAsEntry?.())
    .filter((entry): entry is FileSystemEntry => !!entry)
  const fallback = Array.from(event.dataTransfer.files || [])
  const items: UploadItem[] = []
  if (entries.length > 0) {
    for (const entry of entries) {
      await readEntry(entry, currentDirectory.value, items)
    }
  } else {
    fallback.forEach((file) => items.push(buildUploadItem(file, currentDirectory.value)))
  }
  upload(items)
}

/** 拖入的文件：.zip 解压，其它原样保存 */
function buildUploadItem(file: File, directory: string): UploadItem {
  return {
    file,
    directory,
    unzip: file.name.toLowerCase().endsWith('.zip')
  }
}

/** 读取拖入的条目：目录递归展开，文件记下所在的目录 */
async function readEntry(entry: FileSystemEntry, directory: string, items: UploadItem[]) {
  if (entry.isFile) {
    const file = await new Promise<File>((resolve, reject) =>
      (entry as FileSystemFileEntry).file(resolve, reject)
    )
    items.push(buildUploadItem(file, directory))
    return
  }
  const reader = (entry as FileSystemDirectoryEntry).createReader()
  const childDirectory = directory ? `${directory}/${entry.name}` : entry.name
  // readEntries 一次只返回一部分，读到空为止
  for (;;) {
    const children = await new Promise<FileSystemEntry[]>((resolve, reject) =>
      reader.readEntries(resolve, reject)
    )
    if (children.length === 0) {
      break
    }
    for (const child of children) {
      await readEntry(child, childDirectory, items)
    }
  }
}

/** 逐个上传：失败的给出提示，不影响其余文件 */
async function upload(items: UploadItem[]) {
  const sessionId = props.sessionId
  if (!sessionId || items.length === 0 || uploading.value) {
    return
  }
  uploading.value = true
  uploadProgress.done = 0
  uploadProgress.total = items.length
  let failed = 0
  try {
    for (const item of items) {
      try {
        await uploadSessionWorkspaceFileMy({ sessionId, ...item })
      } catch {
        failed++
      }
      uploadProgress.done++
    }
  } finally {
    uploading.value = false
  }
  if (failed === 0) {
    message.success(`已上传 ${items.length} 个文件`)
  } else if (failed < items.length) {
    message.warning(`已上传 ${items.length - failed} 个文件，${failed} 个失败`)
  }
  await refresh()
}

// ==================== 下载、删除 ====================

/** 下载单个文件 */
async function handleDownload(file: WorkspaceFile) {
  if (!props.sessionId) {
    return
  }
  const blob = await downloadSessionWorkspaceFileMy(props.sessionId, file.path)
  downloadFileFromBlobPart({
    fileName: file.path.slice(file.path.lastIndexOf('/') + 1),
    source: blob
  })
}

/** 打包下载：不传路径时下载全部 */
async function handleDownloadZip(paths?: string[]) {
  if (!props.sessionId) {
    return
  }
  const downloading = paths ? downloadingChecked : downloadingAll
  downloading.value = true
  try {
    const blob = await downloadSessionWorkspaceZipMy({ sessionId: props.sessionId, paths })
    downloadFileFromBlobPart({ fileName: `workspace-${props.sessionId}.zip`, source: blob })
  } finally {
    downloading.value = false
  }
}

/** 删除文件、目录 */
async function handleDelete(paths: string[]) {
  if (!props.sessionId || paths.length === 0) {
    return
  }
  try {
    await message.confirm(
      paths.length === 1
        ? `确认删除「${paths[0]}」吗？目录会连同其下的文件一起删除`
        : `确认删除选中的 ${paths.length} 项吗？目录会连同其下的文件一起删除`
    )
  } catch {
    return
  }
  await deleteSessionWorkspaceFileListMy({ sessionId: props.sessionId, paths })
  message.success('删除成功')
  await refresh()
}

/** 清空 */
async function handleClear() {
  if (!props.sessionId) {
    return
  }
  try {
    await message.confirm('确认清空工作空间吗？其中的全部文件都会删除，不能恢复')
  } catch {
    return
  }
  await clearSessionWorkspaceMy(props.sessionId)
  message.success('已清空')
  await refresh()
}

// ==================== 预览 ====================

/** 释放预览使用的临时地址 */
function revokePreviewUrl() {
  if (previewUrl) {
    URL.revokeObjectURL(previewUrl)
    previewUrl = undefined
  }
}

/** 预览：文件需要登录后读取，先取回内容，再用临时地址交给预览组件 */
async function handlePreview(file: WorkspaceFile) {
  if (!props.sessionId) {
    return
  }
  if ((file.size || 0) > PREVIEW_MAX_SIZE) {
    message.warning(`文件超过 ${formatFileSize(PREVIEW_MAX_SIZE)}，请下载后查看`)
    return
  }
  const blob = await downloadSessionWorkspaceFileMy(props.sessionId, file.path)
  revokePreviewUrl()
  previewUrl = URL.createObjectURL(blob)
  previewRef.value?.open({
    url: previewUrl,
    fileName: file.path.slice(file.path.lastIndexOf('/') + 1),
    downloadable: true,
    downloadHandler: () => handleDownload(file)
  })
}

/** 卸载 */
onBeforeUnmount(revokePreviewUrl)

/** 智能体写文件后，供会话页刷新工作空间 */
defineExpose({ refresh })
</script>

<template>
  <aside class="session-workspace" aria-label="工作空间">
    <!-- 标题：执行后端、工作目录 -->
    <div
      class="h-52px flex flex-shrink-0 items-center gap-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid pl-16px pr-8px"
    >
      <span class="flex-shrink-0 text-14px font-600 text-[var(--el-text-color-primary)]">
        工作空间
      </span>
      <dict-tag
        v-if="workspace?.backendType"
        :type="DICT_TYPE.AI_SANDBOX_BACKEND_TYPE"
        :value="workspace.backendType"
      />
      <span
        v-if="workspace?.workingDirectory"
        class="min-w-0 flex-1 truncate text-12px text-[var(--el-text-color-secondary)]"
        :title="workspace.workingDirectory"
      >
        {{ workspace.workingDirectory }}
      </span>
      <el-button
        text
        circle
        class="!ml-auto flex-shrink-0"
        title="刷新"
        aria-label="刷新"
        :disabled="!sessionId"
        @click="refresh()"
      >
        <Icon icon="ep:refresh" :size="15" :class="{ 'animate-spin': loading }" />
      </el-button>
      <el-button
        text
        circle
        class="!ml-0 flex-shrink-0"
        title="关闭工作空间"
        aria-label="关闭工作空间"
        @click="emit('close')"
      >
        <Icon icon="ep:close" :size="16" />
      </el-button>
    </div>

    <!-- 工具栏 -->
    <div class="flex flex-shrink-0 flex-wrap items-center gap-6px px-12px pt-10px">
      <el-button size="small" :disabled="!uploadable" @click="pickFiles(false)">
        <Icon icon="ep:upload" :size="13" class="mr-4px" /> 上传文件
      </el-button>
      <el-button size="small" class="!ml-0" :disabled="!uploadable" @click="pickFiles(true)">
        <Icon icon="ep:files" :size="13" class="mr-4px" /> 上传 ZIP
      </el-button>
      <el-button
        size="small"
        class="!ml-0"
        :disabled="fileCount === 0"
        :loading="downloadingAll"
        @click="handleDownloadZip()"
      >
        <Icon icon="ep:download" :size="13" class="mr-4px" /> 下载全部
      </el-button>
      <el-button
        text
        type="danger"
        size="small"
        class="!ml-auto"
        :disabled="!workspace?.writable || files.length === 0"
        @click="handleClear"
      >
        清空
      </el-button>
      <input ref="fileInputRef" type="file" multiple class="hidden" @change="handleFilePick" />
      <input ref="zipInputRef" type="file" accept=".zip" class="hidden" @change="handleFilePick" />
    </div>

    <!-- 拖拽上传 -->
    <div
      class="session-workspace__drop mx-12px mt-10px flex-shrink-0"
      :class="{ 'is-over': dragOver, 'is-disabled': !uploadable }"
      @dragover.prevent="dragOver = uploadable"
      @dragleave.prevent="dragOver = false"
      @drop.prevent="handleDrop"
    >
      <template v-if="uploading">
        <Icon icon="ep:loading" :size="14" class="mr-6px animate-spin" />
        正在上传 {{ uploadProgress.done }}/{{ uploadProgress.total }}
      </template>
      <template v-else-if="uploadable">
        <div>拖拽文件或文件夹到此处上传</div>
        <div class="mt-2px text-12px">
          .zip 自动解压 · 上传到 {{ currentDirectory ? currentDirectory + '/' : '根目录' }}
        </div>
      </template>
      <template v-else>{{ unavailableText }}</template>
    </div>

    <!-- 已选：批量操作 -->
    <div
      v-if="checkedPaths.length > 0"
      class="mx-12px mt-8px flex flex-shrink-0 items-center gap-6px rounded-6px bg-[var(--el-color-primary-light-9)] px-10px py-6px text-12px text-[var(--el-color-primary)]"
    >
      <span class="mr-auto">已选 {{ checkedPaths.length }} 项</span>
      <el-button
        size="small"
        :loading="downloadingChecked"
        @click="handleDownloadZip(checkedPaths)"
      >
        打包下载
      </el-button>
      <el-button
        size="small"
        type="danger"
        plain
        class="!ml-0"
        :disabled="!workspace?.writable"
        @click="handleDelete(checkedPaths)"
      >
        删除
      </el-button>
    </div>

    <!-- 目录树 -->
    <div
      v-loading="loading && files.length === 0"
      class="min-h-0 flex-1 overflow-y-auto px-6px py-8px"
    >
      <el-tree
        v-if="treeData.length > 0"
        ref="treeRef"
        :data="treeData"
        node-key="path"
        show-checkbox
        check-strictly
        highlight-current
        default-expand-all
        :expand-on-click-node="false"
        @check="handleCheck"
        @node-click="handleNodeClick"
      >
        <template #default="{ data }">
          <div class="session-workspace__node">
            <Icon
              :icon="data.directory ? 'ep:folder' : 'ep:document'"
              :size="14"
              class="flex-shrink-0"
              :class="
                data.directory
                  ? 'text-[var(--el-color-warning)]'
                  : 'text-[var(--el-text-color-secondary)]'
              "
            />
            <span class="min-w-0 flex-1 truncate" :title="data.path">
              {{ data.name }}{{ data.directory ? '/' : '' }}
            </span>
            <span class="session-workspace__meta">
              {{ data.directory ? `${data.children.length} 项` : formatFileSize(data.size || 0) }}
            </span>
            <span class="session-workspace__actions">
              <el-button
                v-if="!data.directory"
                link
                size="small"
                title="下载"
                aria-label="下载"
                @click.stop="handleDownload(data)"
              >
                <Icon icon="ep:download" :size="13" />
              </el-button>
              <el-button
                v-if="workspace?.writable"
                link
                size="small"
                class="!ml-2px"
                title="删除"
                aria-label="删除"
                @click.stop="handleDelete([data.path])"
              >
                <Icon icon="ep:delete" :size="13" />
              </el-button>
            </span>
          </div>
        </template>
      </el-tree>
      <el-empty
        v-else-if="!loading"
        :image-size="60"
        :description="workspace?.available ? '还没有文件' : unavailableText"
      />
    </div>

    <!-- 状态栏 -->
    <div
      class="flex flex-shrink-0 items-center border-t border-t-[var(--el-border-color-lighter)] border-t-solid px-12px py-8px text-12px text-[var(--el-text-color-secondary)]"
    >
      <span class="mr-auto truncate">智能体写文件后自动刷新</span>
      <span v-if="refreshTime" class="flex-shrink-0">
        {{ fileCount }} 个文件 · {{ formatDate(refreshTime, 'HH:mm') }}
      </span>
    </div>

    <!-- 预览 -->
    <FilePreviewDialog ref="previewRef" />
  </aside>
</template>

<style scoped lang="scss">
.session-workspace {
  display: flex;
  width: 380px;
  min-height: 0;
  background: var(--el-bg-color);
  border-left: 1px solid var(--el-border-color-lighter);
  flex-direction: column;
  flex-shrink: 0;
}

/* 窄屏：叠在会话上方 */
@media (width <= 1200px) {
  .session-workspace {
    position: absolute;
    top: 0;
    right: 0;
    bottom: 0;
    z-index: 20;
    width: min(100%, 380px);
    box-shadow: -4px 0 16px rgb(0 0 0 / 12%);
  }
}

.session-workspace__drop {
  display: flex;
  min-height: 56px;
  padding: 8px 12px;
  font-size: 13px;
  line-height: 1.5;
  color: var(--el-text-color-secondary);
  text-align: center;
  border: 1px dashed var(--el-border-color);
  border-radius: 8px;
  flex-direction: column;
  align-items: center;
  justify-content: center;

  &.is-over {
    color: var(--el-color-primary);
    background: var(--el-color-primary-light-9);
    border-color: var(--el-color-primary);
  }

  &.is-disabled {
    background: var(--el-fill-color-lighter);
  }
}

.session-workspace__node {
  display: flex;
  min-width: 0;
  padding-right: 6px;
  font-size: 13px;
  flex: 1;
  align-items: center;
  gap: 6px;
}

.session-workspace__meta {
  flex-shrink: 0;
  font-size: 12px;
  color: var(--el-text-color-secondary);
}

/* 行内操作：悬停、键盘聚焦时才出现，平时让出位置给大小 */
.session-workspace__actions {
  display: none;
  flex-shrink: 0;
  align-items: center;
}

.session-workspace__node:hover .session-workspace__actions,
.session-workspace__node:focus-within .session-workspace__actions {
  display: inline-flex;
}

.session-workspace__node:hover .session-workspace__meta,
.session-workspace__node:focus-within .session-workspace__meta {
  display: none;
}
</style>
