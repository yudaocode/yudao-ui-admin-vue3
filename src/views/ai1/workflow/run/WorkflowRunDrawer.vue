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
        {{ running ? '运行中' : runId ? '重新运行' : '运行' }}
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

    <template v-if="runId">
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
import { WorkflowRunApi, type WorkflowRunVO } from '@/api/ai1/workflow/run'
import WorkflowRunDetail from './WorkflowRunDetail.vue'
import { isWorkflowRunning, type WorkflowRunDrawerOptions } from './constants'

/** AI 工作流：运行抽屉 */
defineOptions({ name: 'AiWorkflowRunDrawer' })

interface RunParameter {
  name: string
  required?: boolean
}

const emit = defineEmits<{
  change: [run: WorkflowRunVO, statusMap: Record<string, number>] // 每次轮询结果，用于画布节点着色
}>()

const message = useMessage()
const visible = ref(false)
const mode = ref<'debug' | 'run'>('debug')
const graph = ref<any>()
const workflowId = ref<number>()
const workflowName = ref<string>()
const parameters = ref<RunParameter[]>([])
const formData = ref<Record<string, string>>({})
const formRef = ref<FormInstance>()
const detailRef = ref<InstanceType<typeof WorkflowRunDetail>>()
const runId = ref<number>()
const starting = ref(false)
const running = ref(false)
let getGraph: (() => any) | undefined
let beforeRun: ((graph: any) => Promise<boolean>) | undefined

/** 读取开始节点参数；同名参数保留上次填写的值 */
const resolveParameters = (value: any): RunParameter[] => {
  const startNode = (value?.nodes || []).find((node: any) => node.type === 'start')
  return (startNode?.data?.config?.parameters || [])
    .filter((item: RunParameter) => item?.name?.trim())
    .map((item: RunParameter) => ({ name: item.name.trim(), required: !!item.required }))
}

/** 打开抽屉；同一工作流再次打开时保留参数与最近一次运行 */
const open = (options: WorkflowRunDrawerOptions) => {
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

const handleRun = async () => {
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
    const inputs = buildInputs()
    runId.value =
      mode.value === 'debug'
        ? await WorkflowRunApi.debugWorkflowRun({
            workflowId: workflowId.value,
            graph: JSON.stringify(graph.value),
            inputs
          })
        : await WorkflowRunApi.createWorkflowRun({ workflowId: workflowId.value, inputs })
    running.value = true
  } finally {
    starting.value = false
  }
}

const handleRunChange = (run: WorkflowRunVO, statusMap: Record<string, number>) => {
  running.value = isWorkflowRunning(run.status)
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
