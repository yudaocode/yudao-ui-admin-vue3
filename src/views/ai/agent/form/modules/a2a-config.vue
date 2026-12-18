<!-- AI Agent 编排台的远端 A2A 连接配置：连接方式、Agent 名称；Well-Known 地址填服务地址、Agent Card 路径、鉴权请求头，Nacos 注册中心填连接参数 -->
<script setup lang="ts">
import type { AiAgentA2aConfig } from '@/api/ai/agent'
import type { FormItemRule } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { DICT_TYPE, AiA2aTypeEnum } from '@/utils/constants'

import AgentKeyValueEditor from './key-value-editor.vue'

/** 放在编排台的表单里，校验随表单一起执行 */
defineOptions({ name: 'AiAgentA2aConfig' })

const RELATIVE_CARD_PATH_DEFAULT = '/.well-known/agent-card.json' // 默认的 Agent Card 路径
// 允许填写的 Nacos 连接参数，对应后端 AiA2aUtils
const NACOS_PROPERTY_NAMES = [
  'serverAddr',
  'namespace',
  'username',
  'password',
  'accessKey',
  'secretKey',
  'endpoint',
  'endpointPort',
  'contextPath',
  'clusterName'
]

const config = defineModel<AiAgentA2aConfig>({ required: true }) // 连接配置
const nacos = computed(() => config.value.type === AiA2aTypeEnum.NACOS)

const typeRules = [{ required: true, message: '连接方式不能为空', trigger: 'change' }]
const agentNameRules = [
  { required: true, whitespace: true, message: 'Agent 名称不能为空', trigger: 'blur' }
]
const baseUrlRules = [
  { required: true, whitespace: true, message: '服务地址不能为空', trigger: 'blur' },
  {
    pattern: /^https?:\/\/[^\s?#@]+$/i,
    message: '请输入 http / https 地址，不带查询参数',
    trigger: 'blur'
  }
]
const cardPathRules = [
  { pattern: /^\/\S*$/, message: 'Agent Card 路径必须以 / 开头', trigger: 'blur' }
]
type KeyValueEditorInstance = InstanceType<typeof AgentKeyValueEditor>
const headersRef = ref<KeyValueEditorInstance>() // 鉴权请求头的编辑器
const nacosRef = ref<KeyValueEditorInstance>() // Nacos 连接参数的编辑器
/** 键值的校验：名称由编辑器按行校验（不能为空、不能重复），值不能为空 */
function createEntryRules(
  editorRef: Ref<KeyValueEditorInstance | undefined>,
  valueMessage: string
): FormItemRule[] {
  return [
    {
      validator: (_rule, _value, callback) => {
        const error = editorRef.value?.validate()
        callback(error ? new Error(error) : undefined)
      },
      trigger: 'change'
    },
    {
      type: 'object',
      defaultField: { required: true, whitespace: true, message: valueMessage },
      trigger: 'change'
    }
  ]
}
const entryRules = createEntryRules(headersRef, '请求头的值不能为空，请填写或删除这一行')
const NACOS_SERVER_ADDR_MESSAGE = '请添加 serverAddr 并填写 Nacos 的地址'
const nacosRules: FormItemRule[] = [
  {
    type: 'object',
    required: true,
    message: NACOS_SERVER_ADDR_MESSAGE,
    fields: {
      serverAddr: { required: true, whitespace: true, message: NACOS_SERVER_ADDR_MESSAGE }
    },
    trigger: 'change'
  },
  ...createEntryRules(nacosRef, '连接参数的值不能为空，请填写或删除这一行')
]
</script>

<template>
  <div class="mb-12px text-16px font-bold">A2A 连接配置</div>
  <el-alert
    type="info"
    :closable="false"
    show-icon
    class="!mb-16px"
    title="只作为 A2A 客户端调用对方的智能体：提问转发给远端，上下文由远端按会话维护"
  />
  <el-form-item label-width="110px" label="连接方式" prop="a2aConfig.type" :rules="typeRules">
    <el-radio-group v-model="config.type">
      <el-radio
        v-for="dict in getIntDictOptions(DICT_TYPE.AI_A2A_TYPE)"
        :key="dict.value"
        :value="dict.value"
        border
      >
        {{ dict.label }}
      </el-radio>
    </el-radio-group>
    <div class="w-1/1 text-12px text-[var(--el-text-color-secondary)]">
      {{
        nacos
          ? '按 Agent 名称从 Nacos 读取 Agent Card；后端需引入 Nacos 的按需依赖'
          : '按「服务地址 + Agent Card 路径」读取 Agent Card'
      }}
    </div>
  </el-form-item>
  <el-form-item
    label-width="110px"
    label="Agent 名称"
    prop="a2aConfig.agentName"
    :rules="agentNameRules"
  >
    <el-input
      v-model="config.agentName"
      maxlength="64"
      :placeholder="nacos ? '在 Nacos 里注册的 Agent 名称' : '远端 Agent 的名称，用于展示'"
    />
  </el-form-item>

  <!-- Well-Known 地址 -->
  <template v-if="!nacos">
    <el-form-item
      label-width="110px"
      label="服务地址"
      prop="a2aConfig.baseUrl"
      :rules="baseUrlRules"
    >
      <el-input v-model="config.baseUrl" maxlength="500" placeholder="https://agent.example.com" />
    </el-form-item>
    <el-form-item
      label-width="110px"
      label="Card 路径"
      prop="a2aConfig.relativeCardPath"
      :rules="cardPathRules"
    >
      <el-input
        v-model="config.relativeCardPath"
        maxlength="200"
        :placeholder="RELATIVE_CARD_PATH_DEFAULT"
      />
      <div class="w-1/1 text-12px text-[var(--el-text-color-secondary)]">
        默认 {{ RELATIVE_CARD_PATH_DEFAULT }}，最终地址 = 服务地址 + 路径
      </div>
    </el-form-item>
    <el-form-item
      label-width="110px"
      label="鉴权请求头"
      prop="a2aConfig.authHeaders"
      :rules="entryRules"
    >
      <AgentKeyValueEditor
        ref="headersRef"
        v-model="config.authHeaders"
        :secret-keys="['*']"
        key-placeholder="名称，例如 Authorization"
        value-placeholder="值，例如 Bearer xxx"
        add-text="添加请求头"
      />
      <div class="w-1/1 text-12px text-[var(--el-text-color-secondary)]">
        读取 Agent Card、发送消息时都会带上
      </div>
    </el-form-item>
  </template>

  <!-- Nacos 注册中心 -->
  <el-form-item
    label-width="110px"
    v-else
    label="连接参数"
    prop="a2aConfig.nacosProperties"
    :rules="nacosRules"
  >
    <AgentKeyValueEditor
      ref="nacosRef"
      v-model="config.nacosProperties"
      :key-options="NACOS_PROPERTY_NAMES"
      :secret-keys="['password', 'secretKey']"
      key-placeholder="请选择参数"
      add-text="添加参数"
    />
    <div class="w-1/1 text-12px text-[var(--el-text-color-secondary)]">
      serverAddr 必填，例如 127.0.0.1:8848
    </div>
  </el-form-item>
</template>
