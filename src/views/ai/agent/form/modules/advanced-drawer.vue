<!-- AI Agent 编排台的高级设置：运行控制、内置能力、Hook、敏感词；点击「确定」才写回编排台，保存 Agent 时一并提交 -->
<script setup lang="ts">
import type { AiAgentCompactionConfig, AiAgentSaveReqVO } from '@/api/ai/agent'
import type { AiToolRespVO } from '@/api/ai/tool'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, AiToolChoiceStrategyEnum } from '@/utils/constants'
import { getSimpleToolList } from '@/api/ai/tool'
import { HookSelect } from '@/views/ai/hook/components'
import { SensitiveWordConfigSelect } from '@/views/ai/safety/components'

defineOptions({ name: 'AiAgentAdvancedDrawer' })
const emit = defineEmits<{ confirm: [data: AgentAdvanced] }>()

/** 高级设置的字段：打开时从编排台复制，确定时写回 */
type AgentAdvanced = Pick<
  AiAgentSaveReqVO,
  | 'maxIterations'
  | 'showToolProcess'
  | 'toolChoiceStrategy'
  | 'toolChoiceName'
  | 'taskEnabled'
  | 'askQuestionEnabled'
  | 'compactionEnabled'
  | 'compactionConfig'
  | 'hookIds'
  | 'sensitiveFilterEnabled'
  | 'sensitiveWordConfigId'
>

const COMPACTION_FIELDS: {
  key: keyof AiAgentCompactionConfig
  label: string
  max: number
  step: number
}[] = [
  { key: 'triggerTokens', label: '触发 Token 数', max: 2000000, step: 1000 },
  { key: 'triggerMessages', label: '触发消息数', max: 10000, step: 10 },
  { key: 'keepTokens', label: '保留 Token 数', max: 2000000, step: 1000 },
  { key: 'keepMessages', label: '保留消息数', max: 10000, step: 10 }
] // 上下文压缩参数的输入项

const drawerVisible = ref(false)
const formData = ref<AgentAdvanced>({})
const compactionConfig = ref<AiAgentCompactionConfig>({}) // 上下文压缩参数：单独编辑，确定时整理后写回
const formRules = reactive({
  maxIterations: [{ required: true, message: '最大迭代轮数不能为空', trigger: 'blur' }],
  toolChoiceName: [{ required: true, message: '请选择一个工具', trigger: 'change' }],
  sensitiveWordConfigId: [
    {
      validator: (_rule: any, value: number | undefined, callback: any) => {
        if (formData.value.sensitiveFilterEnabled && !value) {
          callback(new Error('已开启敏感词过滤，请选择敏感词配置'))
        } else {
          callback()
        }
      },
      trigger: 'change'
    }
  ]
})
const formRef = ref<FormInstance>()

const toolList = ref<Pick<AiToolRespVO, 'id' | 'name' | 'code'>[]>([]) // 当前用户可用的工具
const selectedToolIds = ref<number[]>([]) // 编排台已选用的工具编号；没有开启工具时为空
const toolOptions = computed(() =>
  toolList.value.filter((item) => selectedToolIds.value.includes(item.id))
) // 可指定的工具：只能从已选用的工具里选

/** 打开抽屉：复制编排台当前的高级设置 */
async function open(agent: Partial<AiAgentSaveReqVO>) {
  drawerVisible.value = true
  formData.value = {
    maxIterations: agent.maxIterations,
    showToolProcess: agent.showToolProcess,
    toolChoiceStrategy: agent.toolChoiceStrategy,
    toolChoiceName: agent.toolChoiceName,
    taskEnabled: agent.taskEnabled,
    askQuestionEnabled: agent.askQuestionEnabled,
    compactionEnabled: agent.compactionEnabled,
    hookIds: [...(agent.hookIds ?? [])],
    sensitiveFilterEnabled: agent.sensitiveFilterEnabled,
    sensitiveWordConfigId: agent.sensitiveWordConfigId
  }
  compactionConfig.value = { ...agent.compactionConfig }
  selectedToolIds.value = agent.toolEnabled ? [...(agent.toolIds ?? [])] : []
  formRef.value?.clearValidate()
  // 工具列表只加载一次
  if (toolList.value.length === 0) {
    toolList.value = await getSimpleToolList()
  }
}

/** 确定：校验后把高级设置交回编排台 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 整理：策略不是指定工具时不带工具名；压缩参数只保留填写的项，都没有填时为空
  const data: AgentAdvanced = { ...formData.value }
  if (data.toolChoiceStrategy !== AiToolChoiceStrategyEnum.SPECIFIC) {
    data.toolChoiceName = undefined
  }
  const config: AiAgentCompactionConfig = {}
  COMPACTION_FIELDS.forEach(({ key }) => {
    const value = compactionConfig.value[key]
    if (value !== undefined && value !== null) {
      config[key] = value
    }
  })
  data.compactionConfig = Object.keys(config).length > 0 ? config : undefined
  data.sensitiveWordConfigId = data.sensitiveWordConfigId || undefined // 清空时按未选择提交
  drawerVisible.value = false
  emit('confirm', data)
}

/** 供编排台打开高级设置抽屉 */
defineExpose({ open })
</script>

<template>
  <el-drawer v-model="drawerVisible" title="高级设置" size="560px" append-to-body>
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="130px">
      <div class="mb-12px text-16px font-bold">运行控制</div>
      <el-form-item prop="maxIterations">
        <template #label>
          <Tooltip
            title="最大迭代轮数"
            message="一条回复里工具循环的轮数上限：一轮是模型的一次工具调用请求及其执行；超出后工具不再执行，由模型基于已有结果收尾"
          />
        </template>
        <el-input-number v-model="formData.maxIterations" :min="1" :max="100" class="!w-160px" />
      </el-form-item>
      <el-form-item prop="showToolProcess">
        <template #label>
          <Tooltip
            title="展示工具调用"
            message="关闭后，对话里只展示工具的名称与状态，不展示入参与结果"
          />
        </template>
        <el-switch v-model="formData.showToolProcess" />
      </el-form-item>
      <el-form-item prop="toolChoiceStrategy">
        <template #label>
          <Tooltip
            title="工具选择策略"
            message="作用于一条回复里的每次模型请求。「必须使用」「指定工具」在达到最大迭代轮数后改为不使用，由模型收尾；个别模型不支持时由模型供应商返回错误"
          />
        </template>
        <el-radio-group v-model="formData.toolChoiceStrategy">
          <el-radio-button
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_TOOL_CHOICE_STRATEGY)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio-button>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="formData.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC"
        label="指定工具"
        prop="toolChoiceName"
      >
        <el-select
          v-model="formData.toolChoiceName"
          filterable
          clearable
          placeholder="请选择工具"
          no-data-text="请先在「能力配置」里开启并选择工具"
          class="!w-1/1"
        >
          <el-option
            v-for="item in toolOptions"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          >
            <span>{{ item.name }}</span>
            <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
              {{ item.code }}
            </span>
          </el-option>
        </el-select>
      </el-form-item>

      <div
        class="mb-12px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
      >
        内置能力
      </div>
      <el-form-item prop="taskEnabled">
        <template #label>
          <Tooltip
            title="任务"
            message="复杂任务先拆成任务清单（todo_write），再逐项推进并同步进度"
          />
        </template>
        <el-switch v-model="formData.taskEnabled" />
      </el-form-item>
      <el-form-item prop="askQuestionEnabled">
        <template #label>
          <Tooltip
            title="向用户提问"
            message="信息不足时暂停并向用户提问（ask_question），用户回答后接着生成"
          />
        </template>
        <el-switch v-model="formData.askQuestionEnabled" />
      </el-form-item>
      <el-form-item prop="compactionEnabled">
        <template #label>
          <Tooltip
            title="上下文压缩"
            message="对话过长时把较早的消息整理成摘要，保留最近的原文；关闭后不再生成新的摘要"
          />
        </template>
        <el-switch v-model="formData.compactionEnabled" />
      </el-form-item>
      <template v-if="formData.compactionEnabled">
        <el-row>
          <el-col v-for="item in COMPACTION_FIELDS" :key="item.key" :span="12">
            <el-form-item :label="item.label">
              <el-input-number
                v-model="compactionConfig[item.key]"
                :min="0"
                :max="item.max"
                :step="item.step"
                :controls="false"
                placeholder="沿用全局配置"
                class="!w-1/1"
              />
            </el-form-item>
          </el-col>
        </el-row>
        <div class="mb-18px pl-130px text-12px text-[var(--el-text-color-secondary)]">
          留空沿用全局配置；0 表示自动：Token 数按模型的上下文窗口计算，消息数不限制。
        </div>
      </template>

      <div
        class="mb-12px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
      >
        Hook
      </div>
      <el-form-item prop="hookIds">
        <template #label>
          <Tooltip
            title="Hook"
            message="在每条回复的模型执行前后、每次工具执行前后依次调用，选择顺序就是执行顺序"
          />
        </template>
        <HookSelect
          v-model="formData.hookIds"
          clearable
          aria-label="Hook"
          placeholder="无（不使用 Hook）"
        />
      </el-form-item>

      <div
        class="mb-12px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
      >
        敏感词
      </div>
      <el-form-item label="敏感词过滤" prop="sensitiveWordConfigId">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.sensitiveFilterEnabled"
            aria-label="开启敏感词过滤"
            class="flex-shrink-0"
          />
          <SensitiveWordConfigSelect
            v-model="formData.sensitiveWordConfigId"
            clearable
            :disabled="!formData.sensitiveFilterEnabled"
            aria-label="敏感词配置"
            placeholder="请选择敏感词配置"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="drawerVisible = false">取 消</el-button>
    </template>
  </el-drawer>
</template>
