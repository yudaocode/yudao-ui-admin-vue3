<!-- AI 工作流：画布设计。画布编辑、完整校验、按当前画布调试与运行记录；校验、调试、运行记录的入口在设计页顶栏 -->
<script setup lang="ts">
import type { AiWorkflowResourceNames } from '@/api/ai/workflow'
import type { AiWorkflowRunRespVO } from '@/api/ai/workflow/run'
import type { WorkflowGraph, WorkflowGraphError } from '@/views/ai/workflow/utils'

import { validateWorkflow } from '@/api/ai/workflow'
import { checkPermi } from '@/utils/permission'
import { validateWorkflowGraph } from '@/views/ai/workflow/utils'

import WorkflowGraphEditor from './workflow-graph-editor.vue'
import WorkflowNodeDebugDialog from './workflow-node-debug-dialog.vue'
import { WorkflowRunDrawer, WorkflowRunRecordList } from '../../components'

defineOptions({ name: 'AiWorkflowDesign' })

defineProps<{
  resourceNames?: AiWorkflowResourceNames // 工作流图引用资源的名称，用于节点卡片摘要
  fullscreen?: boolean // 设计页是否全屏
}>()

const emit = defineEmits<{
  ready: [] // 画布加载完成
  change: [] // 画布有变化（已防抖）
  'toggle-fullscreen': [] // 切换全屏
}>()

const formData = defineModel<Record<string, any>>() // 工作流表单，用于取编号与名称

const message = useMessage()
const graphEditorRef = ref<InstanceType<typeof WorkflowGraphEditor>>()
const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>() // 调试运行抽屉
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>()
const nodeDebugDialogRef = ref<InstanceType<typeof WorkflowNodeDebugDialog>>() // 单节点试跑弹窗
const workflowData = inject('workflowData') as Ref // 工作流图，由 form/index.vue 提供，保存时提交
const graphErrors = ref<WorkflowGraphError[]>([]) // 最近一次运行前校验的错误

const workflowId = computed<number | undefined>(() => formData.value?.id) // 运行记录关联已保存的工作流；新建未保存时为空

/** 获取当前编辑器中的流程数据 */
function getEditorData() {
  return graphEditorRef.value!.getData() as WorkflowGraph
}

/**
 * 运行前完整校验：有设计权限时以后端 validate 的完整错误列表为准，前端基础校验的错误后端没有报出时追加在后面。
 * /run/debug 执行前后端仍会再校验一次
 */
async function validateBeforeRun(graph: WorkflowGraph) {
  // 后端的错误带节点、连线、字段，可以定位
  let errors: WorkflowGraphError[] = []
  const errorMessage = validateWorkflowGraph(graph)
  if (checkPermi(['ai:workflow:create', 'ai:workflow:update'])) {
    const result = await validateWorkflow({ graph: JSON.stringify(graph) })
    errors = result.valid ? [] : result.errors || []
  }
  if (errorMessage && !errors.some((item) => item.message === errorMessage)) {
    errors = [...errors, { message: errorMessage }]
  }
  graphErrors.value = errors
  graphEditorRef.value?.markErrors(errors)
  if (errors.length > 0) {
    message.error(`校验未通过：${errors[0].message}`)
  }
  return errors.length === 0
}

/** 校验当前画布：通过时提示，未通过时列出全部错误并在画布上标红 */
async function validateGraph() {
  if (await validateBeforeRun(getEditorData())) {
    message.success('校验通过')
  }
}

/** 运行记录：查看当前工作流的历史运行 */
function openRecords() {
  recordListRef.value?.open(workflowId.value, formData.value?.name)
}

/** 调试：运行当前画布（可未保存修改）；运行记录需关联已保存的工作流 */
function openDebug() {
  if (!workflowId.value) {
    message.warning('新建的工作流需先保存，保存后才能调试')
    return
  }
  runDrawerRef.value?.open({
    mode: 'debug',
    graph: getEditorData(),
    getGraph: getEditorData,
    beforeRun: validateBeforeRun,
    workflowId: workflowId.value,
    workflowName: formData.value?.name
  })
}

/** 单节点试跑：按当前画布（可未保存修改）只执行一个节点；与调试一样需工作流已保存、有调试权限 */
function openNodeDebug(nodeId: string) {
  if (!checkPermi(['ai:workflow:test'])) {
    message.warning('没有调试权限，无法试跑节点')
    return
  }
  if (!workflowId.value) {
    message.warning('新建的工作流需先保存，保存后才能试跑节点')
    return
  }
  nodeDebugDialogRef.value?.open({ workflowId: workflowId.value, graph: getEditorData(), nodeId })
}

/** 运行进度：画布节点按运行状态着色 */
function handleRunChange(_run: AiWorkflowRunRespVO | undefined, statusMap: Record<string, number>) {
  graphEditorRef.value?.setRunStatus(statusMap)
}

/** 关闭错误列表：同时清除画布上的错误标记 */
function clearErrors() {
  graphErrors.value = []
  graphEditorRef.value?.markErrors([])
}

/** 错误定位：节点、连线、字段 */
function formatErrorLocation(item: WorkflowGraphError) {
  const parts: string[] = []
  if (item.nodeId) {
    parts.push(`节点 ${item.nodeId}`)
  }
  if (item.edgeId) {
    parts.push(`连线 ${item.edgeId}`)
  }
  if (item.field) {
    parts.push(`字段 ${item.field}`)
  }
  return parts.join(' · ') || '整个工作流'
}

/** 供设计页顶栏校验、调试、查看运行记录，并读取当前画布 */
defineExpose({ validateGraph, openDebug, openRecords, getData: getEditorData })
</script>

<template>
  <div class="relative h-full w-full">
    <WorkflowGraphEditor
      ref="graphEditorRef"
      :graph="workflowData"
      :resource-names="resourceNames"
      :fullscreen="fullscreen"
      @ready="emit('ready')"
      @change="emit('change')"
      @toggle-fullscreen="emit('toggle-fullscreen')"
      @debug-node="openNodeDebug"
    />

    <!-- 校验未通过：列出全部错误，点击定位到节点；画布中对应节点、连线已标红 -->
    <div
      v-if="graphErrors.length > 0"
      class="absolute bottom-56px left-12px z-10 max-h-240px w-420px overflow-y-auto border border-solid border-[var(--el-border-color-light)] rounded-8px bg-[var(--el-bg-color-overlay)] p-12px shadow-[var(--el-box-shadow-light)]"
      data-testid="workflow-graph-errors"
    >
      <div class="mb-8px flex items-center justify-between">
        <ElText type="danger">校验未通过，共 {{ graphErrors.length }} 处问题</ElText>
        <ElButton link @click="clearErrors"><Icon icon="ep:close" /></ElButton>
      </div>
      <ElAlert
        v-for="(item, index) in graphErrors"
        :key="index"
        class="mb-6px"
        :class="{ 'cursor-pointer': item.nodeId }"
        type="error"
        :title="item.message"
        :description="formatErrorLocation(item)"
        :closable="false"
        @click="item.nodeId && graphEditorRef?.selectNode(item.nodeId)"
      />
    </div>

    <!-- 运行抽屉：调试当前画布，运行进度回写画布节点状态 -->
    <WorkflowRunDrawer ref="runDrawerRef" @change="handleRunChange" />
    <!-- 运行记录：查看当前工作流的历史运行 -->
    <WorkflowRunRecordList ref="recordListRef" />
    <!-- 单节点试跑：按当前画布只执行一个节点 -->
    <WorkflowNodeDebugDialog ref="nodeDebugDialogRef" />
  </div>
</template>
