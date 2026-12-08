<!-- AI 工作流：设计步骤。画布编辑、运行前完整校验、按当前画布调试与运行记录 -->
<template>
  <div class="relative" style="width: 100%; height: 700px">
    <WorkflowGraphEditor ref="graphEditorRef" :graph="workflowData" />
    <div class="absolute top-30px right-30px z-10 flex items-center gap-10px">
      <el-button
        v-hasPermi="['ai1:workflow:query']"
        :disabled="!workflowId"
        @click="recordListRef?.open(workflowId, formData?.name)"
      >
        <Icon icon="ep:list" class="mr-4px" />运行记录
      </el-button>
      <el-button v-hasPermi="['ai1:workflow:test']" type="primary" @click="openDebug">
        <Icon icon="ep:video-play" class="mr-4px" />调试
      </el-button>
    </div>

    <!-- 校验未通过：列出全部错误，点击定位到节点；画布中对应节点、连线已标红 -->
    <div
      v-if="graphErrors.length > 0"
      class="absolute bottom-16px left-16px z-10 max-h-240px w-420px overflow-y-auto rounded-6px bg-[var(--el-bg-color)] p-12px shadow-[var(--el-box-shadow-light)]"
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
  </div>
</template>

<script setup lang="ts">
import type { AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'
import { validateWorkflow } from '@/api/ai1/workflow'
import { checkPermi } from '@/utils/permission'
import WorkflowGraphEditor from './workflow-graph-editor.vue'
import WorkflowRunDrawer from '../../components/workflow-run-drawer.vue'
import WorkflowRunRecordList from '../../components/workflow-run-record-list.vue'
import {
  validateWorkflowGraph,
  type WorkflowGraph,
  type WorkflowGraphError
} from '../../utils/graph'

/** AI 工作流：设计步骤 */
defineOptions({ name: 'AiWorkflowDesign' })

/** 工作流表单（由 form/index.vue 通过 v-model 传入），用于取编号与名称 */
const formData = defineModel<Record<string, any>>()

const message = useMessage() // 消息弹窗
const graphEditorRef = ref<InstanceType<typeof WorkflowGraphEditor>>() // 画布编辑器
const runDrawerRef = ref<InstanceType<typeof WorkflowRunDrawer>>() // 调试运行抽屉
const recordListRef = ref<InstanceType<typeof WorkflowRunRecordList>>() // 运行记录弹窗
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
  let errors: WorkflowGraphError[]
  const errorMessage = validateWorkflowGraph(graph)
  if (errorMessage) {
    errors = [{ message: errorMessage }]
  } else if (checkPermi(['ai1:workflow:create', 'ai1:workflow:update'])) {
    const result = await validateWorkflow({ graph: JSON.stringify(graph) })
    errors = result.valid ? [] : result.errors || []
  } else {
    errors = []
  }
  graphErrors.value = errors
  graphEditorRef.value?.markErrors(errors)
  if (errors.length > 0) {
    message.error(`校验未通过：${errors[0].message}`)
  }
  return errors.length === 0
}

/** 调试：运行当前画布（可未保存修改）；运行记录需关联已保存的工作流 */
const openDebug = () => {
  if (!workflowId.value) {
    message.warning('新建的工作流需先保存；保存后在列表中「修改」进入调试，或直接「运行」')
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

/** 运行进度：画布节点按运行状态着色 */
const handleRunChange = (
  _run: AiWorkflowRunRespVO | undefined,
  statusMap: Record<string, number>
) => {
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

/** 表单校验：同步画布数据并做基础校验；拓扑、引用等完整校验由后端负责 */
const validate = async () => {
  if (!workflowData.value) {
    throw new Error('请设计流程')
  }
  workflowData.value = getEditorData()
  const errorMessage = validateWorkflowGraph(workflowData.value)
  if (errorMessage) {
    throw new Error(errorMessage)
  }
  return true
}

defineExpose({ validate })
</script>
