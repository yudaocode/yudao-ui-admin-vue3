<!-- AI 工作流：条件分支节点配置。按顺序求值，第一个命中的分支生效，都不命中走「默认」 -->
<template>
  <div>
    <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]">
      按顺序判断，命中第一个满足的分支；每个分支和「默认」各连一条出边
    </div>
    <div
      v-for="(item, caseIndex) in cases"
      :key="item.id"
      class="mb-12px border border-solid border-[var(--el-border-color)] rounded-6px p-10px"
    >
      <div class="mb-8px flex items-center justify-between">
        <span class="text-13px font-600">
          分支 {{ caseIndex + 1 }}
          <span class="ml-4px text-12px font-400 text-[var(--el-text-color-secondary)]">
            {{ item.id }}
          </span>
        </span>
        <div class="flex items-center gap-8px">
          <el-radio-group v-if="item.conditions.length > 1" v-model="item.logic" size="small">
            <el-radio-button label="且" value="AND" />
            <el-radio-button label="或" value="OR" />
          </el-radio-group>
          <el-button
            link
            type="danger"
            :disabled="cases.length <= 1"
            @click="handleRemoveCase(caseIndex)"
          >
            <Icon icon="ep:delete" />
          </el-button>
        </div>
      </div>
      <div
        v-for="(condition, conditionIndex) in item.conditions"
        :key="conditionIndex"
        class="mb-8px flex flex-col gap-4px"
      >
        <div class="flex items-center gap-4px">
          <el-input
            v-model="condition.left"
            placeholder="左值，如 {{start.type}}"
            @focus="focusOn(condition, 'left')"
          />
          <el-button
            link
            type="danger"
            :disabled="item.conditions.length <= 1"
            @click="item.conditions.splice(conditionIndex, 1)"
          >
            <Icon icon="ep:remove-outline" />
          </el-button>
        </div>
        <div class="flex items-center gap-4px">
          <el-select v-model="condition.operator" class="!w-110px shrink-0">
            <el-option
              v-for="operator in WORKFLOW_CONDITION_OPERATORS"
              :key="operator.value"
              :label="operator.label"
              :value="operator.value"
            />
          </el-select>
          <el-input
            v-if="!isUnaryConditionOperator(condition.operator)"
            v-model="condition.right"
            placeholder="右值，支持引用"
            @focus="focusOn(condition, 'right')"
          />
        </div>
      </div>
      <el-button size="small" plain @click="item.conditions.push(createWorkflowCondition())">
        添加条件
      </el-button>
    </div>
    <el-button plain @click="handleAddCase">添加分支</el-button>
    <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
      都不满足时走「默认」；输出 <code v-pre>{{ 节点编号.branch }}</code> 为命中的分支编号或 default
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </div>
</template>

<script setup lang="ts">
import {
  WORKFLOW_CONDITION_OPERATORS,
  createWorkflowCondition,
  isUnaryConditionOperator,
  nextConditionCaseId,
  toConditionCaseHandle,
  type WorkflowCondition,
  type WorkflowConditionCase
} from '../../../utils/node'
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：条件分支节点配置 */
defineOptions({ name: 'AiWorkflowConditionNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'remove-handle': [handleId: string] // 删除分支后，编辑器需删除该端口（sourceHandle）的出边
}>()

/** 条件节点配置（data.config），直接修改画布节点数据 */
const config = defineModel<Record<string, any>>('config', { required: true })

/** 分支列表；配置缺失时按空列表展示 */
const cases = computed<WorkflowConditionCase[]>(() => config.value.cases || [])

/** 最近聚焦的条件输入框，用于插入变量；非响应式，只在点击变量时读取 */
let focused: { condition: WorkflowCondition; side: 'left' | 'right' } | undefined

/** 记录聚焦的条件及左值、右值 */
const focusOn = (condition: WorkflowCondition, side: 'left' | 'right') => {
  focused = { condition, side }
}

/** 点击变量：追加到最近聚焦的输入框；未聚焦时追加到第一个条件的左值 */
const handleInsert = (reference: string) => {
  const target = focused ?? {
    condition: config.value.cases?.[0]?.conditions?.[0],
    side: 'left' as const
  }
  if (target.condition) {
    target.condition[target.side] = (target.condition[target.side] || '') + reference
  }
}

/** 分支编号自动生成、不可修改，保证出边 sourceHandle 稳定 */
const handleAddCase = () => {
  if (!Array.isArray(config.value.cases)) {
    config.value.cases = []
  }
  const cases: WorkflowConditionCase[] = config.value.cases
  cases.push({
    id: nextConditionCaseId(cases),
    logic: 'AND',
    conditions: [createWorkflowCondition()]
  })
}

/** 删除分支：清除聚焦记录，并通知编辑器删除该分支出口的连线 */
const handleRemoveCase = (index: number) => {
  const [removed] = config.value.cases.splice(index, 1)
  focused = undefined
  if (removed) {
    emit('remove-handle', toConditionCaseHandle(removed.id))
  }
}
</script>
