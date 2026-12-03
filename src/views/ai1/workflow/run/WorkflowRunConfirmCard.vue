<!-- AI 工作流：等待人工确认的卡片。展示确认提示与剩余时间，填写表单后提交并继续，或终止运行 -->
<template>
  <div
    v-loading="loading"
    class="mt-12px border border-solid border-[var(--el-color-warning-light-5)] rounded-6px bg-[var(--el-color-warning-light-9)] p-12px"
    data-testid="workflow-run-confirm-card"
  >
    <div class="mb-8px flex items-center justify-between gap-8px">
      <span class="text-14px font-600">
        <Icon icon="ep:bell" class="mr-4px align-[-2px] text-[var(--el-color-warning)]" />
        等待确认：{{ label }}
        <span v-if="iterationIndex !== undefined && iterationIndex >= 0">
          （第 {{ iterationIndex + 1 }} 轮）
        </span>
      </span>
      <el-text v-if="remainingText" :type="expired ? 'danger' : 'warning'" size="small">
        {{ remainingText }}
      </el-text>
    </div>
    <div
      v-if="loadFailed"
      class="mb-12px flex items-center gap-8px rounded-4px bg-[var(--el-bg-color)] px-10px py-8px text-13px"
    >
      <el-text type="danger" size="small">确认内容加载失败，加载成功后才能提交</el-text>
      <el-button link type="primary" data-testid="workflow-run-confirm-reload" @click="load">
        重新加载
      </el-button>
    </div>
    <div
      v-else
      class="mb-12px max-h-200px overflow-auto whitespace-pre-wrap break-all rounded-4px bg-[var(--el-bg-color)] px-10px py-8px text-13px"
    >
      {{ inputs?.message || '-' }}
    </div>
    <el-form v-if="fields.length > 0" label-position="top" size="default" :disabled="submitting">
      <el-form-item
        v-for="field in fields"
        :key="field.name"
        :label="field.label || field.name"
        :required="field.required"
      >
        <el-input
          v-if="field.type === 'textarea'"
          v-model="values[field.name]"
          type="textarea"
          :autosize="{ minRows: 2, maxRows: 8 }"
          maxlength="10000"
        />
        <el-input-number
          v-else-if="field.type === 'number'"
          v-model="values[field.name]"
          class="!w-full"
          :value-on-clear="null"
          controls-position="right"
        />
        <el-radio-group v-else-if="field.type === 'boolean'" v-model="values[field.name]">
          <el-radio :value="true">是</el-radio>
          <el-radio :value="false">否</el-radio>
        </el-radio-group>
        <el-select
          v-else-if="field.type === 'select'"
          v-model="values[field.name]"
          class="w-full"
          clearable
        >
          <el-option
            v-for="option in field.options"
            :key="option"
            :label="option"
            :value="option"
          />
        </el-select>
        <el-input v-else v-model="values[field.name]" maxlength="10000" />
      </el-form-item>
    </el-form>
    <div class="flex gap-8px">
      <el-button
        v-hasPermi="['ai1:workflow:confirm']"
        type="primary"
        :loading="submitting"
        :disabled="!loaded || expired"
        data-testid="workflow-run-confirm-submit"
        @click="handleSubmit"
      >
        提交并继续
      </el-button>
      <el-button
        v-hasPermi="['ai1:workflow:test']"
        type="danger"
        plain
        :disabled="submitting"
        @click="emit('stop')"
      >
        终止运行
      </el-button>
    </div>
  </div>
</template>

<script setup lang="ts">
import { WorkflowRunApi } from '@/api/ai1/workflow/run'
import type { WorkflowConfirmField } from '../node/constants'

/** AI 工作流：等待人工确认的卡片 */
defineOptions({ name: 'AiWorkflowRunConfirmCard' })

const props = defineProps<{
  runId: number // 运行编号
  nodeKey: string // 等待确认的节点编号
  iterationIndex?: number // 循环轮次；循环外为 -1
  label: string // 节点名称
}>()

const emit = defineEmits<{
  submitted: [] // 提交成功，运行已继续
  stop: [] // 点击终止运行，由详情确认后停止
}>()

const message = useMessage() // 消息弹窗
const loading = ref(false)
const loaded = ref(false) // 节点输入已加载成功：之前不能提交，包括没有表单字段的确认
const loadFailed = ref(false) // 节点输入加载失败：展示重新加载
const submitting = ref(false)
/** 挂起时保存的输入：message 渲染后的提示、fields 表单字段、expireTime 截止时间（毫秒） */
const inputs = ref<Record<string, any>>()
const values = ref<Record<string, any>>({}) // 字段名 → 填写的值
const now = ref(Date.now()) // 当前时间，每 30 秒刷新，用于剩余时间
let timer: ReturnType<typeof setInterval> | undefined
let unmounted = false // 已卸载：在途请求返回后不再更新、不再通知

const fields = computed<WorkflowConfirmField[]>(() => inputs.value?.fields || [])
const expireTime = computed<number | undefined>(() => inputs.value?.expireTime)
const expired = computed(() => !!expireTime.value && expireTime.value <= now.value)
/** 剩余时间：x 小时 y 分钟；已超时时提示 */
const remainingText = computed(() => {
  if (!expireTime.value) {
    return ''
  }
  const minutes = Math.floor((expireTime.value - now.value) / 60000)
  if (minutes < 0) {
    return '已超时，刷新后运行将失败'
  }
  const hours = Math.floor(minutes / 60)
  return `剩余 ${hours > 0 ? `${hours} 小时 ` : ''}${minutes % 60} 分钟`
})

/** 加载等待确认的节点输入，初始化表单值；先清空上一次的内容，加载成功前不能提交 */
const load = async () => {
  const { runId, nodeKey, iterationIndex } = props
  /** 期间切换了等待确认的节点：丢弃旧结果 */
  const isCurrent = () =>
    !unmounted &&
    runId === props.runId &&
    nodeKey === props.nodeKey &&
    iterationIndex === props.iterationIndex
  inputs.value = undefined
  values.value = {}
  loaded.value = false
  loadFailed.value = false
  loading.value = true
  try {
    const data = await WorkflowRunApi.getWorkflowRunNode(runId, nodeKey, iterationIndex)
    if (!isCurrent()) {
      return
    }
    inputs.value = data.inputs || {}
    const initial: Record<string, any> = {}
    fields.value.forEach((field) => {
      initial[field.name] =
        field.type === 'boolean' ? undefined : field.type === 'number' ? null : ''
    })
    values.value = initial
    loaded.value = true
  } catch {
    // 错误已由请求统一提示
    if (isCurrent()) {
      loadFailed.value = true
    }
  } finally {
    if (isCurrent()) {
      loading.value = false
    }
  }
}

/** 提交：必填项先在前端提示，类型、选项由后端按节点配置校验 */
const handleSubmit = async () => {
  if (!loaded.value) {
    return
  }
  const missing = fields.value.find((field) => {
    const value = values.value[field.name]
    return field.required && (value === undefined || value === null || value === '')
  })
  if (missing) {
    message.warning(`${missing.label || missing.name}不能为空`)
    return
  }
  submitting.value = true
  try {
    await WorkflowRunApi.confirmWorkflowRun({
      runId: props.runId,
      nodeKey: props.nodeKey,
      iterationIndex: props.iterationIndex,
      values: values.value
    })
    message.success('已提交，运行继续')
    if (!unmounted) {
      emit('submitted')
    }
  } finally {
    submitting.value = false
  }
}

watch(() => [props.runId, props.nodeKey, props.iterationIndex], load, { immediate: true })

onMounted(() => {
  timer = setInterval(() => (now.value = Date.now()), 30000)
})
onBeforeUnmount(() => {
  unmounted = true
  timer && clearInterval(timer)
})
</script>
