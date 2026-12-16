<!-- AI 工作流：画布设计。画布编辑、完整校验、按当前画布调试与运行记录；校验、调试、运行记录的入口在设计页顶栏 -->
<template>
  <div class="relative h-full w-full">
    <WorkflowGraphEditor
      ref="graphEditorRef"
      :graph="workflowData"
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
        <el-text type="danger">校验未通过，共 {{ graphErrors.length }} 处问题</el-text>
        <el-button link @click="clearErrors"><Icon icon="ep:close" /></el-button>
      </div>
      <el-alert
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

<script setup lang="ts">
import * as WorkflowApi from '@/api/ai1/workflow'
import type { WorkflowRunVO } from '@/api/ai1/workflow/run'
import { checkPermi } from '@/utils/permission'
import WorkflowGraphEditor from './WorkflowGraphEditor.vue'
import WorkflowRunDrawer from '../run/WorkflowRunDrawer.vue'
import WorkflowRunRecordList from '../run/WorkflowRunRecordList.vue'
import WorkflowNodeDebugDialog from '../run/WorkflowNodeDebugDialog.vue'
import { validateWorkflowGraph, type WorkflowGraph, type WorkflowGraphError } from '../graph/graph'

/** AI 工作流：画布设计 */
defineOptions({ name: 'AiWorkflowDesign' })

defineProps<{
  fullscreen?: boolean // 设计页是否全屏
}>()

const emit = defineEmits<{
  ready: [] // 画布加载完成
  change: [] // 画布有变化（已防抖）
  'toggle-fullscreen': []
}>()

/** 工作流表单（由 form/index.vue 通过 v-model 传入），用于取编号与名称 */
const formData = defineModel<Record<string, any>>()

const message = useMessage() // 消息弹窗
const graphEditorRef = ref<InstanceType<typeof WorkflowGraphEditor>>() // 画布编辑器
const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>() // 调试运行抽屉
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>() // 运行记录弹窗
const nodeDebugDialogRef = ref<InstanceType<typeof WorkflowNodeDebugDialog>>() // 单节点试跑弹窗
const workflowData = inject('workflowData') as Ref // 工作流图，由 form/index.vue 提供，保存时提交
const graphErrors = ref<WorkflowGraphError[]>([]) // 最近一次运行前校验的错误

/** 运行记录关联已保存的工作流；新建未保存时为空 */
const workflowId = computed<number | undefined>(() => formData.value?.id)

/** 获取当前编辑器中的流程数据 */
const getEditorData = () => graphEditorRef.value!.getData() as WorkflowGraph

/**
 * 运行前完整校验：先做前端基础校验；有设计权限时再调用后端 validate 拿完整错误列表。
 * /run/debug 执行前后端仍会再校验一次
 */
const validateBeforeRun = async (graph: WorkflowGraph) => {
  // 有校验权限时以后端的完整校验为准（错误带节点、连线、字段，可以定位）；前端基础校验的错误后端没有报出时追加在后面
  let errors: WorkflowGraphError[] = []
  const errorMessage = validateWorkflowGraph(graph)
  if (checkPermi(['ai1:workflow:create', 'ai1:workflow:update'])) {
    const result = await WorkflowApi.validateWorkflow({ graph: JSON.stringify(graph) })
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
const validateGraph = async () => {
  if (await validateBeforeRun(getEditorData())) {
    message.success('校验通过')
  }
}

/** 运行记录：查看当前工作流的历史运行 */
const openRecords = () => {
  recordListRef.value?.open(workflowId.value, formData.value?.name)
}

/** 调试：运行当前画布（可未保存修改）；运行记录需关联已保存的工作流 */
const openDebug = () => {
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
const openNodeDebug = (nodeId: string) => {
  if (!checkPermi(['ai1:workflow:test'])) {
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
const handleRunChange = (_run: WorkflowRunVO | undefined, statusMap: Record<string, number>) => {
  graphEditorRef.value?.setRunStatus(statusMap)
}

/** 关闭错误列表：同时清除画布上的错误标记 */
const clearErrors = () => {
  graphErrors.value = []
  graphEditorRef.value?.markErrors([])
}

/** 错误定位：节点、连线、字段 */
const formatErrorLocation = (item: WorkflowGraphError) => {
  const parts: string[] = []
  if (item.nodeId) parts.push(`节点 ${item.nodeId}`)
  if (item.edgeId) parts.push(`连线 ${item.edgeId}`)
  if (item.field) parts.push(`字段 ${item.field}`)
  return parts.join(' · ') || '整个工作流'
}

defineExpose({ validateGraph, openDebug, openRecords, getData: getEditorData })
</script>
