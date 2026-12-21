<!-- AI 工作流：版本弹窗。左侧版本列表，右侧只读预览发布时的画布快照，可把版本恢复为草稿 -->
<script setup lang="ts">
import type { AiWorkflowResourceNames, AiWorkflowVersionRespVO } from '@/api/ai/workflow'
import type { WorkflowGraph } from '@/views/ai/workflow/utils'

import { getWorkflowVersionList, restoreWorkflowVersion } from '@/api/ai/workflow'
import { formatDateTime } from '@/utils/date'
import { parseWorkflowRunGraph, pickWorkflowResourceNames } from '@/views/ai/workflow/utils'

import WorkflowRunGraphViewer from './workflow-run-graph-viewer.vue'

defineOptions({ name: 'AiWorkflowVersionList' })

const emit = defineEmits<{
  restored: [version: AiWorkflowVersionRespVO] // 已把版本恢复为草稿，参数为被恢复的版本（含图）
}>()

const message = useMessage()
const visible = ref(false)
const loading = ref(false)
const restoring = ref(false) // 恢复中
const workflowName = ref('') // 工作流名称
const onlineVersion = ref<number | null>() // 线上版本号
const restorable = ref(false) // 是否可以恢复为草稿：只有所有者可以
const list = ref<AiWorkflowVersionRespVO[]>([]) // 版本列表，含图
const currentId = ref<number>() // 正在预览的版本编号
const current = ref<AiWorkflowVersionRespVO>() // 正在预览的版本
const graph = ref<WorkflowGraph>() // 正在预览的画布快照
const resourceNames = ref<AiWorkflowResourceNames>() // 正在预览的画布快照引用资源的名称
let pendingList: Promise<AiWorkflowVersionRespVO[]> | undefined // 进行中的版本列表请求：重新打开弹窗时丢弃，未返回的列表不再回写

const title = computed(() => (workflowName.value ? `版本：${workflowName.value}` : '版本'))

/** 打开弹窗：加载版本列表，默认预览最新版本 */
async function open(options: {
  workflowId: number
  workflowName?: string
  onlineVersion?: number | null
  restorable?: boolean
}) {
  visible.value = true
  workflowName.value = options.workflowName || ''
  onlineVersion.value = options.onlineVersion
  restorable.value = !!options.restorable
  list.value = []
  currentId.value = undefined
  current.value = undefined
  graph.value = undefined
  resourceNames.value = undefined
  loading.value = true
  const request = (pendingList = getWorkflowVersionList(options.workflowId))
  try {
    const data = await request
    // 迟到的旧列表不回写：避免在当前工作流下预览、恢复其它工作流的版本
    if (request !== pendingList) {
      return
    }
    list.value = data
    if (data.length > 0) {
      handleSelect(data[0])
    }
  } finally {
    if (request === pendingList) {
      pendingList = undefined
      loading.value = false
    }
  }
}

/** 预览版本：使用列表中发布时的画布快照 */
function handleSelect(version: AiWorkflowVersionRespVO) {
  if (version.id === currentId.value) {
    return
  }
  currentId.value = version.id
  current.value = version
  graph.value = parseWorkflowRunGraph(version.graph)
  resourceNames.value = pickWorkflowResourceNames(version)
}

/** 恢复为草稿：用版本的图覆盖草稿，线上版本不变 */
async function handleRestore() {
  const version = current.value
  if (!version) {
    return
  }
  try {
    await message.confirm(
      `确认把 v${version.version} 恢复为草稿吗？当前草稿会被覆盖，线上版本不变，重新发布后才生效。`
    )
  } catch {
    return
  }
  restoring.value = true
  try {
    await restoreWorkflowVersion(version.id)
    message.success(`已把 v${version.version} 恢复为草稿`)
    visible.value = false
    emit('restored', version)
  } finally {
    restoring.value = false
  }
}

/** 供设计页、列表页打开版本弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="visible" :title="title" width="1080px">
    <div v-loading="loading" class="h-560px flex gap-12px">
      <!-- 版本列表 -->
      <ElScrollbar class="w-280px flex-shrink-0">
        <div
          v-for="item in list"
          :key="item.id"
          class="mb-8px cursor-pointer border border-solid rounded-6px p-10px"
          :class="
            item.id === currentId
              ? 'border-[var(--el-color-primary)] bg-[var(--el-color-primary-light-9)]'
              : 'border-[var(--el-border-color-lighter)] hover:border-[var(--el-color-primary-light-5)]'
          "
          @click="handleSelect(item)"
        >
          <div class="flex items-center gap-6px">
            <span class="text-14px font-600">v{{ item.version }}</span>
            <ElTag v-if="item.version === onlineVersion" type="success" size="small">线上</ElTag>
            <span class="ml-auto text-12px text-[var(--el-text-color-secondary)]">
              {{ formatDateTime(item.createTime) }}
            </span>
          </div>
          <div
            class="mt-6px break-all text-12px leading-18px text-[var(--el-text-color-regular)]"
            :class="{ 'line-clamp-3': item.id !== currentId }"
          >
            {{ item.remark }}
          </div>
          <div class="mt-4px text-12px text-[var(--el-text-color-placeholder)]">
            {{ item.creatorNickname || item.creator }}
          </div>
        </div>
        <ElEmpty v-if="!loading && list.length === 0" description="还没有发布过版本" />
      </ElScrollbar>
      <!-- 画布快照：只读 -->
      <div
        class="min-w-0 flex flex-1 flex-col border border-[var(--el-border-color-lighter)] rounded-6px border-solid"
      >
        <div
          class="h-44px flex flex-shrink-0 items-center gap-8px border-b border-b-[var(--el-border-color-lighter)] border-b-solid px-12px"
        >
          <template v-if="current">
            <span class="text-14px font-600">v{{ current.version }} 画布快照</span>
            <ElTag type="info" size="small">只读</ElTag>
            <ElButton
              v-if="restorable"
              v-hasPermi="['ai:workflow:update']"
              class="!ml-auto"
              type="primary"
              plain
              size="small"
              :loading="restoring"
              @click="handleRestore"
            >
              恢复为草稿
            </ElButton>
          </template>
        </div>
        <div class="min-h-0 flex-1">
          <WorkflowRunGraphViewer
            v-if="graph"
            :key="currentId"
            :graph="graph"
            :resource-names="resourceNames"
            :status-map="{}"
          />
        </div>
      </div>
    </div>
  </Dialog>
</template>
