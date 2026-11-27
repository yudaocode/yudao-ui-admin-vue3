<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="860px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <div class="mb-12px text-16px font-bold">基本信息</div>
      <el-row>
        <el-col :span="24">
          <el-form-item label="Agent 名称" prop="name">
            <el-input v-model="formData.name" placeholder="请输入 Agent 名称" maxlength="64" />
          </el-form-item>
        </el-col>
        <el-col :span="24">
          <el-form-item label="头像" prop="avatar">
            <UploadImg v-model="formData.avatar" height="60px" width="60px" />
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
      <el-form-item label="描述" prop="description">
        <el-input
          v-model="formData.description"
          type="textarea"
          :rows="2"
          placeholder="请输入 Agent 描述"
          maxlength="500"
        />
      </el-form-item>

      <div class="mb-12px text-16px font-bold">模型</div>
      <el-row>
        <el-col :span="12">
          <el-form-item label="模型供应商" prop="providerId">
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

      <div class="mb-12px text-16px font-bold">对话设定</div>
      <el-form-item label="系统指令" prop="systemPrompt">
        <el-input
          v-model="formData.systemPrompt"
          type="textarea"
          :rows="6"
          maxlength="10000"
          placeholder="请输入 Agent 系统指令"
        />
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
      <el-form-item label="预设问题">
        <div class="w-1/1">
          <div
            v-for="(_, index) in formData.presetQuestions"
            :key="index"
            class="mb-8px flex items-center gap-8px"
          >
            <el-input
              v-model="formData.presetQuestions[index]"
              maxlength="100"
              show-word-limit
              placeholder="请输入预设问题"
            />
            <el-button link type="danger" @click="formData.presetQuestions.splice(index, 1)">
              <Icon icon="ep:delete" />
            </el-button>
          </div>
          <el-button
            plain
            size="small"
            :disabled="formData.presetQuestions.length >= 5"
            @click="formData.presetQuestions.push('')"
          >
            <Icon icon="ep:plus" class="mr-5px" /> 添加问题（最多 5 条）
          </el-button>
        </div>
      </el-form-item>

      <div class="mb-12px text-16px font-bold">能力</div>
      <el-form-item label="SKILL" prop="skillIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.skillEnabled"
            aria-label="启用 SKILL"
            class="flex-shrink-0"
          />
          <el-select
            v-model="formData.skillIds"
            multiple
            clearable
            filterable
            :disabled="!formData.skillEnabled"
            aria-label="关联 SKILL"
            placeholder="请选择 SKILL"
            class="min-w-0 flex-1"
          >
            <el-option
              v-for="item in skillList"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
            />
          </el-select>
        </div>
      </el-form-item>
      <el-form-item label="MCP" prop="mcpIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch v-model="formData.mcpEnabled" aria-label="启用 MCP" class="flex-shrink-0" />
          <el-select
            v-model="formData.mcpIds"
            multiple
            clearable
            filterable
            :disabled="!formData.mcpEnabled"
            aria-label="关联 MCP"
            placeholder="请选择 MCP"
            class="min-w-0 flex-1"
          >
            <el-option
              v-for="item in mcpList"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
            />
          </el-select>
        </div>
      </el-form-item>
      <el-form-item label="知识库" prop="knowledgeBaseIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.knowledgeEnabled"
            aria-label="启用知识库"
            class="flex-shrink-0"
          />
          <el-select
            v-model="formData.knowledgeBaseIds"
            multiple
            clearable
            filterable
            :disabled="!formData.knowledgeEnabled"
            aria-label="关联知识库"
            placeholder="请选择知识库"
            class="min-w-0 flex-1"
          >
            <el-option
              v-for="item in knowledgeList"
              :key="item.id"
              :label="item.name"
              :value="item.id!"
            />
          </el-select>
        </div>
      </el-form-item>
      <el-row>
        <el-col :span="12">
          <el-form-item label="联网搜索" prop="webSearchEnabled">
            <el-switch v-model="formData.webSearchEnabled" />
          </el-form-item>
        </el-col>
        <el-col :span="12">
          <el-form-item label="长期记忆" prop="memoryEnabled">
            <el-switch v-model="formData.memoryEnabled" />
          </el-form-item>
        </el-col>
      </el-row>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { AgentApi, Agent, AgentDraft } from '@/api/ai/agent'
import { SkillApi } from '@/api/ai/skill'
import { McpApi } from '@/api/ai/mcp'
import { KnowledgeApi } from '@/api/ai/knowledge'
import ModelSelect from '@/views/ai/model/components/ModelSelect.vue'
import ModelProviderSelect from '@/views/ai/model/components/ModelProviderSelect.vue'
import { AiModelTypeEnum } from '@/views/ai/utils/constants'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'

/** AI Agent 表单：新增、修改【我的】Agent */
defineOptions({ name: 'AiAgentForm' })

interface ResourceItem {
  id?: number
  name: string
  description?: string
}

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const createFormData = () => ({
  id: undefined as number | undefined,
  name: undefined as string | undefined,
  avatar: undefined as string | undefined,
  description: undefined as string | undefined,
  category: 0 as number | undefined,
  sort: 0 as number | undefined,
  providerId: undefined as number | undefined,
  modelId: undefined as number | undefined,
  temperature: undefined as number | undefined,
  maxTokens: undefined as number | undefined,
  systemPrompt: undefined as string | undefined,
  welcomeMessage: undefined as string | undefined,
  presetQuestions: [] as string[],
  skillEnabled: false as boolean | undefined,
  skillIds: [] as number[],
  mcpEnabled: false as boolean | undefined,
  mcpIds: [] as number[],
  knowledgeEnabled: false as boolean | undefined,
  knowledgeBaseIds: [] as number[],
  webSearchEnabled: false as boolean | undefined,
  memoryEnabled: false as boolean | undefined
})
const formData = ref(createFormData())
const formRules = reactive({
  name: [{ required: true, message: 'Agent 名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  providerId: [{ required: true, message: '模型供应商不能为空', trigger: 'change' }],
  modelId: [{ required: true, message: '对话模型不能为空', trigger: 'change' }]
})
const formRef = ref() // 表单 Ref

// 能力绑定的下拉数据
const skillList = ref<ResourceItem[]>([]) // SKILL
const mcpList = ref<ResourceItem[]>([]) // MCP
const knowledgeList = ref<ResourceItem[]>([]) // 知识库

/**
 * 打开弹窗；draft 为智能创建生成的草稿，仅新增时回填，保存前可继续修改；
 * knowledge 为预选的知识库（如知识库市场「新建 Agent」），仅新增时打开知识库能力并选中
 */
const open = async (type: string, id?: number, draft?: AgentDraft, knowledge?: ResourceItem) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  if (knowledge?.id && !id) {
    formData.value.knowledgeEnabled = true
    formData.value.knowledgeBaseIds = [knowledge.id]
  }
  if (draft) {
    // TODO @AI：能不能直接赋值，不要逐个赋值噢；然后不要裁剪，用户自己选择。。。
    const f = formData.value
    f.name = draft.name
    f.description = draft.description
    f.welcomeMessage = draft.welcomeMessage
    f.presetQuestions = (draft.presetQuestions || []).slice(0, 5)
    f.systemPrompt = draft.systemPrompt
    message.success('草稿已填入表单，请检查后点击「确定」保存')
  }
  formLoading.value = true
  try {
    // 获得下拉数据：当前用户可用的（本人的，或已公开且启用的）
    ;[skillList.value, mcpList.value, knowledgeList.value] = await Promise.all([
      SkillApi.getSkillSimpleList(),
      McpApi.getMcpSimpleList(),
      KnowledgeApi.getKnowledgeSimpleList()
    ])
    // 预选的知识库不在可选列表时（如刚取消公开）仍展示名称，保存时由后端校验可用性
    if (knowledge?.id && !knowledgeList.value.some((item) => item.id === knowledge.id)) {
      knowledgeList.value.push(knowledge)
    }
    // 修改时，设置数据
    if (id) {
      const data = await AgentApi.getAgentMy(id)
      formData.value = {
        ...createFormData(), // TODO @AI：这个不用吧。
        ...data,
        // TODO @AI：后端一定返回 ok 的，不会 [] 不用哈；
        presetQuestions: data.presetQuestions || [],
        skillIds: data.skillIds || [],
        mcpIds: data.mcpIds || [],
        knowledgeBaseIds: data.knowledgeBaseIds || []
      }
    }
  } finally {
    formLoading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // TODO DONE @AI：报错把，不要直接过滤。。。
  // 校验预设问题：有空白项时提示具体序号，保留用户输入，不自动过滤
  // TODO @AI：validator 校验，可以么？
  const blankIndex = formData.value.presetQuestions.findIndex((q) => !q?.trim())
  if (blankIndex >= 0) {
    message.error(`第 ${blankIndex + 1} 条预设问题不能为空，请填写或删除`)
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = { ...formData.value } as unknown as Agent
    data.presetQuestions = formData.value.presetQuestions.map((q) => q.trim())
    if (formType.value === 'create') {
      await AgentApi.createAgentMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await AgentApi.updateAgentMy(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
  formData.value = createFormData()
  formRef.value?.resetFields()
}
</script>
