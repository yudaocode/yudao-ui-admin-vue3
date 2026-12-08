<!-- AI 工作流：运行抽屉。debug 运行当前画布（可未保存），run 运行已保存的工作流定义 -->
<template>
  <el-drawer
    v-model="visible"
    :title="
      mode === 'debug' ? '调试工作流' : `运行工作流${workflowName ? '：' + workflowName : ''}`
    "
    :modal="mode !== 'debug'"
    size="480px"
    :before-close="handleBeforeClose"
  >
    <div class="mb-8px text-14px font-600">运行参数</div>
    <el-form
      v-if="parameters.length > 0"
      ref="formRef"
      :model="formData"
      label-position="top"
      :disabled="running"
    >
      <el-form-item
        v-for="param in parameters"
        :key="param.name"
        :label="param.name"
        :prop="param.name"
        :rules="
          param.required
            ? [{ required: true, message: `${param.name}不能为空`, trigger: 'blur' }]
            : []
        "
      >
        <el-input
          v-model="formData[param.name]"
          type="textarea"
          :autosize="{ minRows: 1, maxRows: 6 }"
          :placeholder="`请输入 ${param.name}`"
        />
      </el-form-item>
    </el-form>
    <el-text v-else type="info">开始节点没有配置参数</el-text>

    <div class="mt-12px flex gap-8px">
      <el-button
        v-hasPermi="['ai1:workflow:test']"
        class="flex-1"
        type="primary"
        :loading="starting || running"
        @click="handleRun"
      >
        {{ running ? (waiting ? '等待确认' : '运行中') : runId ? '重新运行' : '运行' }}
      </el-button>
      <el-button
        v-if="running"
        v-hasPermi="['ai1:workflow:test']"
        type="danger"
        plain
        @click="detailRef?.stop()"
      >
        停止
      </el-button>
    </div>

    <!-- 关闭抽屉时卸载运行详情，停止轮询；再次打开时重新加载 -->
    <template v-if="runId && visible">
      <el-divider />
      <WorkflowRunDetail
        ref="detailRef"
        :run-id="runId"
        :column="1"
        :stoppable="false"
        @change="handleRunChange"
        @finished="running = false"
      />
    </template>
  </el-drawer>
</template>

<script setup lang="ts">
import type { FormInstance } from 'element-plus'
import type { AiWorkflowRunRespVO } from '@/api/ai1/workflow/run'
import { createWorkflowRun, debugWorkflowRun } from '@/api/ai1/workflow/run'
import {
  AiWorkflowNodeTypeEnum,
  isAiWorkflowRunning,
  isAiWorkflowWaiting
} from '@/views/ai1/utils/constants'
import WorkflowRunDetail from './workflow-run-detail.vue'

/** AI 工作流：运行抽屉 */
defineOptions({ name: 'AiWorkflowRunDrawer' })

/** 运行抽屉的打开参数 */
interface WorkflowRunDrawerOptions {
  mode: 'debug' | 'run' // debug 运行当前画布（可未保存修改）；run 运行已保存的定义
  graph: any // debug 为当前画布图；run 为已保存的图，仅用于读取开始节点参数
  getGraph?: () => any // debug 时每次点击运行前读取最新画布
  beforeRun?: (graph: any) => Promise<boolean> // debug 运行前的完整校验；返回 false 时不运行
  workflowId?: number // 必填；新建未保存的工作流需先保存
  workflowName?: string // run 时展示在抽屉标题中
}

/** 运行参数：来自开始节点的参数定义 */
interface RunParameter {
  name: string // 参数名，即 {{start.参数名}} 中的字段
  required?: boolean // 是否必填；必填时运行前校验
}

const emit = defineEmits<{
  change: [run: AiWorkflowRunRespVO | undefined, statusMap: Record<string, number>] // 每次轮询结果，用于画布节点着色；切换运行时为空
}>()

const message = useMessage() // 消息弹窗
const visible = ref(false) // 抽屉是否展示
const mode = ref<'debug' | 'run'>('debug') // 运行方式，见 WorkflowRunDrawerOptions.mode
const graph = ref<any>() // 用于读取开始节点参数；debug 时也是提交运行的图
const workflowId = ref<number>() // 工作流编号；与 mode 一起判断再次打开是否为同一目标
const workflowName = ref<string>() // 工作流名称，run 时展示在标题中
const parameters = ref<RunParameter[]>([]) // 运行参数定义
const formData = ref<Record<string, string>>({}) // 参数名 → 填写的值
const formRef = ref<FormInstance>() // 参数表单
const detailRef = ref<InstanceType<typeof WorkflowRunDetail>>() // 运行详情，抽屉的停止按钮经由它停止运行
const runId = ref<number>() // 最近一次运行的编号；为空时不展示运行详情
const starting = ref(false) // 正在提交运行
const running = ref(false) // 最近一次运行是否未结束（运行中或等待确认）；未结束时禁用参数表单、不能再次运行
const waiting = ref(false) // 最近一次运行是否在等待确认
let openCycle = {} // 当前打开周期：每次打开换新；提交运行的结果只在同一周期内回填，关闭后再打开时作废在途的结果
let getGraph: (() => any) | undefined // debug 时读取最新画布，见 WorkflowRunDrawerOptions.getGraph
let beforeRun: ((graph: any) => Promise<boolean>) | undefined // debug 运行前的完整校验

/** 读取开始节点参数；同名参数保留上次填写的值 */
const resolveParameters = (value: any): RunParameter[] => {
  const startNode = (value?.nodes || []).find(
    (node: any) => node.type === AiWorkflowNodeTypeEnum.START
  )
  return (startNode?.data?.config?.parameters || [])
    .filter((item: RunParameter) => item?.name?.trim())
    .map((item: RunParameter) => ({ name: item.name.trim(), required: !!item.required }))
}

/** 打开抽屉；同一工作流再次打开时保留参数与最近一次运行 */
const open = (options: WorkflowRunDrawerOptions) => {
  openCycle = {}
  starting.value = false
  const sameTarget = mode.value === options.mode && workflowId.value === options.workflowId
  mode.value = options.mode
  graph.value = options.graph
  getGraph = options.getGraph
  beforeRun = options.beforeRun
  workflowId.value = options.workflowId
  workflowName.value = options.workflowName
  parameters.value = resolveParameters(options.graph)
  const values: Record<string, string> = {}
  parameters.value.forEach((param) => {
    values[param.name] = sameTarget ? (formData.value[param.name] ?? '') : ''
  })
  formData.value = values
  if (!sameTarget) {
    runId.value = undefined
    running.value = false
    waiting.value = false
    emit('change', undefined, {})
  }
  visible.value = true
}

/** 调试模式下，运行前由外部刷新画布数据 */
const setGraph = (value: any) => {
  graph.value = value
  parameters.value = resolveParameters(value)
}

/** 组装参数：空串视为未填 */
const buildInputs = () => {
  const inputs: Record<string, any> = {}
  parameters.value.forEach((param) => {
    const value = formData.value[param.name]
    if (value !== undefined && value !== '') {
      inputs[param.name] = value
    }
  })
  return inputs
}

/** 运行：校验参数后，debug 提交当前画布，run 运行已保存的定义；运行编号用于展示详情 */
const handleRun = async () => {
  const cycle = openCycle
  // 调试运行最新画布：参数定义可能已修改
  if (mode.value === 'debug' && getGraph) {
    setGraph(getGraph())
    await nextTick()
  }
  if (formRef.value) {
    const valid = await formRef.value.validate().catch(() => false)
    if (!valid) {
      return
    }
  }
  // 运行记录必须关联已保存的工作流（后端 workflowId 必填），新建的工作流需先保存
  if (!workflowId.value) {
    message.warning('请先保存工作流，再调试或运行')
    return
  }
  starting.value = true
  try {
    if (mode.value === 'debug' && beforeRun && !(await beforeRun(graph.value))) {
      return
    }
    // 校验期间已关闭并重新打开：图、参数可能已是另一个目标，不再提交
    if (cycle !== openCycle) {
      return
    }
    const inputs = buildInputs()
    const newRunId =
      mode.value === 'debug'
        ? await debugWorkflowRun({
            workflowId: workflowId.value,
            graph: JSON.stringify(graph.value),
            inputs
          })
        : await createWorkflowRun({ workflowId: workflowId.value, inputs })
    // 提交期间已关闭并重新打开：运行在后台继续（可在运行记录中查看），不展示到新的打开周期
    if (cycle !== openCycle) {
      return
    }
    runId.value = newRunId
    running.value = true
  } finally {
    if (cycle === openCycle) {
      starting.value = false
    }
  }
}

/** 运行进度：同步未结束状态，并转发给画布着色；切换运行时（run 为空）只清除画布状态 */
const handleRunChange = (
  run: AiWorkflowRunRespVO | undefined,
  statusMap: Record<string, number>
) => {
  if (run) {
    waiting.value = isAiWorkflowWaiting(run.status)
    running.value = isAiWorkflowRunning(run.status) || waiting.value
  }
  emit('change', run, statusMap)
}

/** 运行中关闭只收起抽屉，后台继续运行，可在运行记录中查看 */
const handleBeforeClose = (done: () => void) => {
  if (running.value) {
    message.notify('工作流仍在运行，可在运行记录中查看结果')
  }
  done()
}

defineExpose({ open, setGraph })
</script>
