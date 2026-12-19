<!-- AI Agent 编排台：新增、修改【我的】Agent。左栏是基础信息、模型与对话设定，右栏是能力配置与能力预览；运行控制等在「高级设置」里。
     智能体类型为「远端 A2A」时，右栏换成 A2A 连接配置，本地的模型、系统指令、能力配置与高级设置不生效 -->
<script setup lang="ts">
import type {
  AiAgentA2aConfig,
  AiAgentDraftRespVO,
  AiAgentRespVO,
  AiAgentSaveReqVO
} from '@/api/ai/agent'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiA2aTypeEnum,
  AiAgentModeEnum,
  AiModelTypeEnum,
  AiToolChoiceStrategyEnum
} from '@/utils/constants'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useUserStore } from '@/store/modules/user'
import { parseId } from '@/utils'
import { createAgentMy, generateAgentDraft, getAgentMy, updateAgentMy } from '@/api/ai/agent'
import { AgentSelect } from '@/views/ai/agent/components'
import { KnowledgeSelect } from '@/views/ai/knowledge/components'
import { McpSelect } from '@/views/ai/mcp/components'
import { ModelProviderSelect, ModelSelect } from '@/views/ai/model/components'
import { SandboxConfigSelect } from '@/views/ai/sandbox/components'
import { SkillSelect } from '@/views/ai/skill/components'
import { ToolSelect } from '@/views/ai/tool/components'
import { WorkflowSelect } from '@/views/ai/workflow/components'

import AgentA2aConfig from './modules/a2a-config.vue'
import AgentAdvancedDrawer from './modules/advanced-drawer.vue'
import AgentArchitecture from './modules/architecture.vue'
import AgentResourceCard from './modules/resource-card.vue'

defineOptions({ name: 'AiAgentDesign' })

const { t } = useI18n()
const message = useMessage()
const route = useRoute()
const router = useRouter()
const { delView } = useTagsViewStore()
const userStore = useUserStore()

const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
/** 是否新增：新增、修改是两个路由，修改的路由带编号 */
const creating = computed(() => route.params.id === undefined)
/** 新增时的智能体类型：由列表页经路由 query 的 agentMode 指定，刷新后保留；缺省为本地 ReAct。修改时以后端为准 */
const createAgentMode =
  creating.value && Number(route.query.agentMode) === AiAgentModeEnum.A2A
    ? AiAgentModeEnum.A2A
    : AiAgentModeEnum.LOCAL
/** 空的 A2A 连接配置 */
function createA2aConfig(): AiAgentA2aConfig {
  return {
    type: AiA2aTypeEnum.WELLKNOWN,
    agentName: undefined,
    baseUrl: undefined,
    relativeCardPath: undefined,
    authHeaders: {},
    nacosProperties: {}
  }
}

/** 新增时的默认值 */
function createFormData(): Partial<AiAgentSaveReqVO> {
  return {
    id: undefined,
    name: undefined,
    avatar: undefined,
    description: undefined,
    category: 0,
    sort: 0,
    providerId: undefined,
    modelId: undefined,
    temperature: undefined,
    maxTokens: undefined,
    systemPrompt: undefined,
    welcomeMessage: undefined,
    presetQuestions: [],
    skillEnabled: false,
    skillIds: [],
    mcpEnabled: false,
    mcpIds: [],
    toolEnabled: false,
    toolIds: [],
    workflowEnabled: false,
    workflowIds: [],
    knowledgeEnabled: false,
    knowledgeBaseIds: [],
    webSearchEnabled: false,
    memoryEnabled: false,
    subAgentEnabled: false,
    subAgentIds: [],
    sandboxConfigId: undefined, // 默认「无」
    sensitiveFilterEnabled: false,
    sensitiveWordConfigId: undefined,
    hookIds: [],
    version: '1.0.0',
    maxIterations: 10,
    showToolProcess: true,
    toolChoiceStrategy: AiToolChoiceStrategyEnum.AUTO,
    toolChoiceName: undefined,
    taskEnabled: true,
    askQuestionEnabled: true,
    compactionEnabled: true,
    compactionConfig: undefined,
    agentMode: createAgentMode,
    a2aConfig: createAgentMode === AiAgentModeEnum.A2A ? createA2aConfig() : undefined
  }
}
const formData = ref<Partial<AiAgentRespVO>>(createFormData())
const formRules = reactive({
  name: [{ required: true, whitespace: true, message: 'Agent 名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  providerId: [{ required: true, message: '模型供应商不能为空', trigger: 'change' }],
  modelId: [{ required: true, message: '对话模型不能为空', trigger: 'change' }],
  presetQuestions: [
    {
      type: 'array',
      max: 5,
      message: '预设问题最多 5 条，请删除多余的问题',
      defaultField: { required: true, whitespace: true, message: '预设问题不能为空，请填写或删除' },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
/** 是否为远端 A2A：新增时由路由 query 决定，修改时以后端返回为准，页面内不可切换 */
const a2a = computed(() => formData.value.agentMode === AiAgentModeEnum.A2A)
const chatable = computed(
  () => formData.value.status === undefined || formData.value.status === CommonStatusEnum.ENABLE
) // 是否可以去对话：停用的 Agent 不能发起对话

/** 加载表单：新增时回填智能创建的草稿（经路由 state 传入）；修改时读取 Agent */
async function getDetail() {
  if (creating.value) {
    const draft = window.history.state?.draft as AiAgentDraftRespVO | undefined
    if (draft) {
      formData.value = { ...formData.value, ...draft, presetQuestions: draft.presetQuestions ?? [] }
      message.success('草稿已填入，请检查后点击「保存」')
    }
    return
  }
  // 编号无效、读不到时提示并返回，避免停留在空表单里被当成新增保存
  const id = parseId(route.params.id)
  if (!id) {
    message.error('Agent 编号无效')
    return handleBack()
  }
  formLoading.value = true
  try {
    const data = await getAgentMy(id)
    if (!data) {
      message.error('Agent 不存在或无权查看')
      return handleBack()
    }
    // 详情接口也返回市场中他人的 Agent（不含 A2A 配置），但只有创建者能保存
    if (data.userId !== userStore.getUser.id) {
      message.error('只能编辑自己创建的 Agent')
      return handleBack()
    }
    const agentMode = data.agentMode ?? AiAgentModeEnum.LOCAL
    formData.value = {
      ...data,
      presetQuestions: data.presetQuestions ?? [],
      agentMode,
      a2aConfig:
        agentMode === AiAgentModeEnum.A2A ? (data.a2aConfig ?? createA2aConfig()) : data.a2aConfig
    }
  } catch (error) {
    handleBack()
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单；chat 为 true 时保存后去对话 */
async function submitForm(chat: boolean) {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value } as AiAgentSaveReqVO
    data.sandboxConfigId = data.sandboxConfigId || undefined // 清空时按「无」提交
    data.sensitiveWordConfigId = data.sensitiveWordConfigId || undefined // 清空时按未选择提交
    data.a2aConfig = a2a.value ? buildA2aConfig(data.a2aConfig!) : undefined // 本地 ReAct 不提交连接配置
    const create = creating.value
    if (create) {
      formData.value.id = await createAgentMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateAgentMy(data)
      message.success(t('common.updateSuccess'))
    }
    promptBackup.value = undefined
    // 去对话；或者新增后换到这个 Agent 的编排地址，继续编辑时走修改
    if (chat) {
      delView(unref(router.currentRoute))
      await router.push({ name: 'AiSession', query: { agentId: String(formData.value.id) } })
    } else if (create) {
      delView(unref(router.currentRoute))
      await router.replace({ name: 'AiAgentDesign', params: { id: formData.value.id } })
    }
  } finally {
    formLoading.value = false
  }
}

/** 只提交当前连接方式用到的字段；另一种方式填过的内容留在表单里，切回时恢复 */
function buildA2aConfig(config: AiAgentA2aConfig): AiAgentA2aConfig {
  if (config.type === AiA2aTypeEnum.NACOS) {
    return {
      type: config.type,
      agentName: config.agentName,
      nacosProperties: config.nacosProperties
    }
  }
  return { ...config, nacosProperties: undefined }
}

/** 返回 Agent 配置 */
function handleBack() {
  // 先删除当前页签
  delView(unref(router.currentRoute))
  // 跳转到列表页
  router.push({ name: 'AiAgentConfig' })
}

const advancedRef = ref<InstanceType<typeof AgentAdvancedDrawer>>()
/** 打开高级设置 */
function openAdvanced() {
  advancedRef.value?.open(formData.value)
}

/** 高级设置确定：写回编排台 */
function handleAdvancedConfirm(data: Partial<AiAgentSaveReqVO>) {
  Object.assign(formData.value, data)
}

const activeTab = ref('capability') // 右栏的页签；切到能力预览时重新适应画布
const architectureRef = ref<InstanceType<typeof AgentArchitecture>>()
watch(activeTab, async (tab) => {
  if (tab === 'architecture') {
    await nextTick()
    architectureRef.value?.fit()
  }
})

/** 系统指令的 AI 生成、AI 优化：复用草稿接口，只取其中的系统指令；替换前留一份备份用于撤销 */
const promptLoading = ref(false) // 生成中
const promptBackup = ref<string>() // 替换前的系统指令；undefined 表示没有可撤销的内容
let promptController: AbortController | undefined // 进行中请求的取消控制器
/** 生成系统指令：optimize 为 true 时优化已有指令 */
async function generatePrompt(optimize: boolean) {
  // 按原样提交：描述为空白时改用名称
  const description = [formData.value.description, formData.value.name].find((item) => item?.trim())
  if (!description) {
    message.warning('请先填写 Agent 的名称或描述')
    return
  }
  const current = formData.value.systemPrompt ?? ''
  if (optimize) {
    if (!current.trim()) {
      message.warning('请先填写系统指令，或使用「AI 生成」')
      return
    }
    if (current.length > 4000) {
      message.warning('系统指令超过 4000 字，不能使用 AI 优化')
      return
    }
  } else if (current.trim()) {
    try {
      await message.confirm(
        '生成的内容会替换现有的系统指令，替换后可以点击「撤销」恢复。是否继续？'
      )
    } catch {
      return
    }
  }
  // 提交请求
  const controller = new AbortController()
  promptController = controller
  promptLoading.value = true
  try {
    const draft = await generateAgentDraft(
      {
        description,
        modelId: formData.value.modelId,
        systemPrompt: optimize ? current : undefined
      },
      controller.signal
    )
    // 期间已离开页面：丢弃结果
    if (controller.signal.aborted || !draft?.systemPrompt) {
      return
    }
    promptBackup.value = formData.value.systemPrompt ?? ''
    formData.value.systemPrompt = draft.systemPrompt
    message.success(optimize ? '系统指令已优化' : '系统指令已生成')
  } finally {
    if (promptController === controller) {
      promptController = undefined
      promptLoading.value = false
    }
  }
}

/** 撤销最近一次 AI 生成、AI 优化 */
function undoPrompt() {
  formData.value.systemPrompt = promptBackup.value
  promptBackup.value = undefined
}

/** 初始化 */
onMounted(getDetail)

/** 卸载 */
onBeforeUnmount(() => {
  promptController?.abort()
})
</script>

<template>
  <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
  <ContentWrap v-loading="formLoading">
    <!-- 顶栏 -->
    <div
      class="mb-16px flex items-center gap-12px border-b border-b-[var(--el-border-color-lighter)] border-b-solid pb-12px"
    >
      <el-button link aria-label="返回 Agent 配置" @click="handleBack">
        <Icon icon="ep:arrow-left" :size="18" />
      </el-button>
      <el-avatar :size="32" :src="formData.avatar || undefined" class="flex-shrink-0">
        <Icon icon="ep:cpu" />
      </el-avatar>
      <span class="truncate text-16px font-bold">{{ formData.name || '新建 Agent' }}</span>
      <el-tag size="small" round>v{{ formData.version || '1.0.0' }}</el-tag>
      <div class="flex-1"></div>
      <span class="flex-shrink-0 text-14px text-[var(--el-text-color-regular)]">智能体类型</span>
      <DictTag :type="DICT_TYPE.AI_AGENT_MODE" :value="formData.agentMode!" class="flex-shrink-0" />
      <el-button :disabled="a2a" @click="openAdvanced">
        <Icon icon="ep:setting" class="mr-5px" /> 高级设置
      </el-button>
      <el-button type="primary" plain :disabled="formLoading" @click="submitForm(false)">
        保 存
      </el-button>
      <el-button type="primary" :disabled="formLoading || !chatable" @click="submitForm(true)">
        保存并去对话
      </el-button>
    </div>

    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="90px" class="px-12px">
      <el-row>
        <!-- 左栏：基础信息、模型、对话设定 -->
        <el-col :lg="12" :span="24" class="min-[1200px]:pr-24px">
          <div class="mb-12px text-16px font-bold">基础信息</div>
          <el-row>
            <el-col :span="16">
              <el-form-item label="名称" prop="name">
                <el-input v-model="formData.name" placeholder="请输入 Agent 名称" maxlength="64" />
              </el-form-item>
            </el-col>
            <el-col :span="8">
              <el-form-item label="版本号" prop="version">
                <el-input v-model="formData.version" placeholder="1.0.0" maxlength="32" />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="分类" prop="category">
                <el-select v-model="formData.category" placeholder="请选择分类" class="!w-1/1">
                  <el-option
                    v-for="dict in getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
                    :key="dict.value"
                    :label="dict.label"
                    :value="dict.value"
                  />
                </el-select>
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="排序" prop="sort">
                <el-input-number v-model="formData.sort" :min="0" class="!w-1/1" />
              </el-form-item>
            </el-col>
          </el-row>
          <el-form-item label="头像" prop="avatar">
            <ImageUpload v-model="formData.avatar" height="60px" width="60px" />
          </el-form-item>
          <el-form-item label="描述" prop="description">
            <el-input
              v-model="formData.description"
              type="textarea"
              :rows="2"
              placeholder="请输入 Agent 描述"
              maxlength="500"
            />
          </el-form-item>

          <el-alert
            v-if="a2a"
            type="warning"
            :closable="false"
            show-icon
            class="!mb-18px"
            title="远端 A2A 智能体由对方运行"
            description="本地的模型、系统指令、能力配置与高级设置不生效，欢迎语、预设问题仍然在对话页展示。"
          />

          <div
            v-if="!a2a"
            class="mb-12px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
          >
            模型
          </div>
          <el-row v-if="!a2a">
            <el-col :span="12">
              <el-form-item label="供应商" prop="providerId">
                <ModelProviderSelect
                  v-model="formData.providerId"
                  class="!w-1/1"
                  @change="formData.modelId = undefined"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="对话模型" prop="modelId">
                <ModelSelect
                  v-model="formData.modelId"
                  :type="AiModelTypeEnum.CHAT"
                  :provider-id="formData.providerId"
                  placeholder="请选择对话模型"
                  class="!w-1/1"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="温度参数" prop="temperature">
                <el-input-number
                  v-model="formData.temperature"
                  :min="0"
                  :max="2"
                  :step="0.1"
                  :precision="1"
                  placeholder="默认"
                  class="!w-1/1"
                />
              </el-form-item>
            </el-col>
            <el-col :span="12">
              <el-form-item label="最大 Token" prop="maxTokens">
                <el-input-number
                  v-model="formData.maxTokens"
                  :min="1"
                  :step="256"
                  placeholder="默认"
                  class="!w-1/1"
                />
              </el-form-item>
            </el-col>
          </el-row>

          <div
            class="mb-12px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
          >
            对话设定
          </div>
          <el-form-item v-if="!a2a" label="系统指令" prop="systemPrompt">
            <div class="w-1/1">
              <div class="mb-6px flex items-center justify-end gap-4px">
                <el-button
                  link
                  type="primary"
                  :loading="promptLoading"
                  @click="generatePrompt(false)"
                >
                  <Icon icon="ep:magic-stick" class="mr-3px" /> AI 生成
                </el-button>
                <el-button
                  link
                  type="primary"
                  :disabled="promptLoading"
                  @click="generatePrompt(true)"
                >
                  <Icon icon="ep:edit-pen" class="mr-3px" /> AI 优化
                </el-button>
                <el-button
                  v-if="promptBackup !== undefined"
                  link
                  :disabled="promptLoading"
                  @click="undoPrompt"
                >
                  <Icon icon="ep:refresh-left" class="mr-3px" /> 撤销
                </el-button>
              </div>
              <el-input
                v-model="formData.systemPrompt"
                type="textarea"
                :rows="12"
                maxlength="10000"
                show-word-limit
                :disabled="promptLoading"
                placeholder="请输入 Agent 系统指令；也可以先填写名称、描述，再点击「AI 生成」"
              />
            </div>
          </el-form-item>
          <el-form-item label="欢迎语" prop="welcomeMessage">
            <el-input
              v-model="formData.welcomeMessage"
              type="textarea"
              :rows="2"
              placeholder="新会话中展示的欢迎语"
              maxlength="500"
              show-word-limit
            />
          </el-form-item>
          <el-form-item label="预设问题" prop="presetQuestions">
            <div class="w-1/1">
              <div
                v-for="(_, index) in formData.presetQuestions!"
                :key="index"
                class="mb-8px flex items-center gap-8px"
              >
                <el-input
                  v-model="formData.presetQuestions![index]"
                  maxlength="100"
                  show-word-limit
                  placeholder="请输入预设问题"
                />
                <el-button link type="danger" @click="formData.presetQuestions!.splice(index, 1)">
                  <Icon icon="ep:delete" />
                </el-button>
              </div>
              <el-button
                plain
                size="small"
                :disabled="formData.presetQuestions!.length >= 5"
                @click="formData.presetQuestions!.push('')"
              >
                <Icon icon="ep:plus" class="mr-5px" /> 添加问题（最多 5 条）
              </el-button>
            </div>
          </el-form-item>
        </el-col>

        <!-- 右栏：能力配置、能力预览；远端 A2A 时是连接配置 -->
        <el-col
          :lg="12"
          :span="24"
          class="max-[1199.98px]:border-t max-[1199.98px]:border-t-[var(--el-border-color-lighter)] max-[1199.98px]:border-t-solid max-[1199.98px]:pt-18px min-[1200px]:border-l min-[1200px]:border-l-[var(--el-border-color-lighter)] min-[1200px]:border-l-solid min-[1200px]:pl-24px"
        >
          <AgentA2aConfig v-if="a2a && formData.a2aConfig" v-model="formData.a2aConfig" />
          <el-tabs v-else v-model="activeTab">
            <el-tab-pane label="能力配置" name="capability">
              <div class="grid grid-cols-1 gap-12px xl:grid-cols-2">
                <AgentResourceCard
                  v-model:enabled="formData.toolEnabled"
                  title="工具"
                  icon="ep:tools"
                  description="模型可以调用的自定义工具"
                  :count="formData.toolIds?.length"
                >
                  <ToolSelect
                    v-model="formData.toolIds"
                    multiple
                    clearable
                    :disabled="!formData.toolEnabled"
                    aria-label="关联工具"
                    placeholder="请选择工具"
                  />
                </AgentResourceCard>
                <AgentResourceCard
                  v-model:enabled="formData.workflowEnabled"
                  title="工作流"
                  icon="ep:share"
                  description="已发布工作流挂载为可调用工具"
                  :count="formData.workflowIds?.length"
                >
                  <WorkflowSelect
                    v-model="formData.workflowIds"
                    multiple
                    clearable
                    :disabled="!formData.workflowEnabled"
                    aria-label="关联工作流"
                    placeholder="请选择已发布的工作流"
                  />
                </AgentResourceCard>
                <AgentResourceCard
                  v-model:enabled="formData.mcpEnabled"
                  title="MCP"
                  icon="ep:link"
                  description="接入 MCP 服务提供的工具"
                  :count="formData.mcpIds?.length"
                >
                  <McpSelect
                    v-model="formData.mcpIds"
                    multiple
                    clearable
                    :disabled="!formData.mcpEnabled"
                    aria-label="关联 MCP"
                    placeholder="请选择 MCP"
                  />
                </AgentResourceCard>
                <AgentResourceCard
                  v-model:enabled="formData.knowledgeEnabled"
                  title="知识库"
                  icon="ep:reading"
                  description="回答前检索知识库里的内容"
                  :count="formData.knowledgeBaseIds?.length"
                >
                  <KnowledgeSelect
                    v-model="formData.knowledgeBaseIds"
                    multiple
                    clearable
                    :disabled="!formData.knowledgeEnabled"
                    aria-label="关联知识库"
                    placeholder="请选择知识库"
                  />
                </AgentResourceCard>
                <AgentResourceCard
                  v-model:enabled="formData.skillEnabled"
                  title="Skill"
                  icon="ep:magic-stick"
                  description="按需加载的技能说明与脚本"
                  :count="formData.skillIds?.length"
                >
                  <SkillSelect
                    v-model="formData.skillIds"
                    multiple
                    clearable
                    :disabled="!formData.skillEnabled"
                    aria-label="关联 Skill"
                    placeholder="请选择 Skill"
                  />
                </AgentResourceCard>
                <AgentResourceCard
                  v-model:enabled="formData.subAgentEnabled"
                  title="子 Agent"
                  icon="ep:user"
                  description="可以委派任务的其他 Agent"
                  :count="formData.subAgentIds?.length"
                >
                  <AgentSelect
                    v-model="formData.subAgentIds"
                    :admin="false"
                    multiple
                    clearable
                    :disabled="!formData.subAgentEnabled"
                    aria-label="关联子 Agent"
                    placeholder="请选择可委派任务的 Agent"
                  />
                </AgentResourceCard>
              </div>

              <div
                class="mb-12px mt-18px border-t border-t-[var(--el-border-color-lighter)] border-t-solid pt-18px text-16px font-bold"
              >
                其他能力
              </div>
              <div class="grid grid-cols-1 gap-12px xl:grid-cols-2">
                <AgentResourceCard
                  v-model:enabled="formData.webSearchEnabled"
                  title="联网搜索"
                  icon="ep:search"
                  description="需要时联网搜索最新的信息"
                />
                <AgentResourceCard
                  v-model:enabled="formData.memoryEnabled"
                  title="长期记忆"
                  icon="ep:collection"
                  description="跨会话记住用户的偏好与事实"
                />
                <AgentResourceCard
                  title="代码沙箱"
                  icon="ep:box"
                  description="在隔离环境里执行命令、读写文件"
                  :switchable="false"
                >
                  <SandboxConfigSelect
                    v-model="formData.sandboxConfigId"
                    clearable
                    aria-label="沙箱配置"
                    placeholder="无（不使用沙箱）"
                  />
                </AgentResourceCard>
              </div>
            </el-tab-pane>
            <el-tab-pane label="能力预览" name="architecture" lazy>
              <AgentArchitecture ref="architectureRef" :agent="formData" />
            </el-tab-pane>
          </el-tabs>
        </el-col>
      </el-row>
    </el-form>
  </ContentWrap>

  <!-- 高级设置抽屉：确定后写回表单，保存时一并提交 -->
  <AgentAdvancedDrawer ref="advancedRef" @confirm="handleAdvancedConfirm" />
</template>
