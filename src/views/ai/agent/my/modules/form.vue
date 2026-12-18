<!-- 我的 Agent 新增和编辑表单 -->
<script setup lang="ts">
import type { AiAgentDraftRespVO, AiAgentRespVO, AiAgentSaveReqVO } from '@/api/ai/agent'
import type { FormInstance } from 'element-plus'

import { createAgentMy, getAgentMy, updateAgentMy } from '@/api/ai/agent'
import { DICT_TYPE, AiModelTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { AgentSelect } from '@/views/ai/agent/components'
import { HookSelect } from '@/views/ai/hook/components'
import { KnowledgeSelect } from '@/views/ai/knowledge/components'
import { McpSelect } from '@/views/ai/mcp/components'
import { ModelProviderSelect, ModelSelect } from '@/views/ai/model/components'
import { SensitiveWordConfigSelect } from '@/views/ai/safety/components'
import { SandboxConfigSelect } from '@/views/ai/sandbox/components'
import { SkillSelect } from '@/views/ai/skill/components'
import { ToolSelect } from '@/views/ai/tool/components'

defineOptions({ name: 'AiAgentForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'} Agent`)
/** 默认表单数据 */
function createFormData(): Partial<AiAgentRespVO> {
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
    knowledgeEnabled: false,
    knowledgeBaseIds: [],
    webSearchEnabled: false,
    memoryEnabled: false,
    subAgentEnabled: false,
    subAgentIds: [],
    sandboxConfigId: undefined, // 默认「无」
    sensitiveFilterEnabled: false,
    sensitiveWordConfigId: undefined,
    hookIds: []
  }
}
const formData = ref<Partial<AiAgentRespVO>>(createFormData())
const formRules = reactive({
  name: [{ required: true, message: 'Agent 名称不能为空', trigger: 'blur' }],
  category: [{ required: true, message: '分类不能为空', trigger: 'change' }],
  providerId: [{ required: true, message: '模型供应商不能为空', trigger: 'change' }],
  modelId: [{ required: true, message: '对话模型不能为空', trigger: 'change' }],
  presetQuestions: [
    {
      validator: (_rule: any, value: string[], callback: any) => {
        const blankIndex = value.findIndex((q) => !q?.trim())
        if (blankIndex >= 0) {
          callback(new Error(`第 ${blankIndex + 1} 条预设问题不能为空，请填写或删除`))
        } else if (value.length > 5) {
          callback(new Error('预设问题最多 5 条，请删除多余的问题'))
        } else {
          callback()
        }
      },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗；draft 为智能创建生成的草稿，仅新增时回填，保存前可继续修改 */
async function open(id?: number, draft?: AiAgentDraftRespVO) {
  dialogVisible.value = true
  resetForm()
  if (draft) {
    formData.value = { ...formData.value, ...draft, presetQuestions: draft.presetQuestions ?? [] }
    message.success('草稿已填入表单，请检查后点击「确定」保存')
  }
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getAgentMy(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  }
}

/** 提交表单 */
async function submitForm() {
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
    if (!formData.value.id) {
      await createAgentMy(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateAgentMy(data)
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
function resetForm() {
  formData.value = createFormData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="860px">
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
            <ImageUpload v-model="formData.avatar" height="60px" width="60px" />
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

      <div class="mb-12px text-16px font-bold">能力</div>
      <el-form-item label="SKILL" prop="skillIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.skillEnabled"
            aria-label="启用 SKILL"
            class="flex-shrink-0"
          />
          <SkillSelect
            v-model="formData.skillIds"
            multiple
            clearable
            :disabled="!formData.skillEnabled"
            aria-label="关联 SKILL"
            placeholder="请选择 SKILL"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
      <el-form-item label="MCP" prop="mcpIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch v-model="formData.mcpEnabled" aria-label="启用 MCP" class="flex-shrink-0" />
          <McpSelect
            v-model="formData.mcpIds"
            multiple
            clearable
            :disabled="!formData.mcpEnabled"
            aria-label="关联 MCP"
            placeholder="请选择 MCP"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
      <el-form-item label="工具" prop="toolIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch v-model="formData.toolEnabled" aria-label="启用工具" class="flex-shrink-0" />
          <ToolSelect
            v-model="formData.toolIds"
            multiple
            clearable
            :disabled="!formData.toolEnabled"
            aria-label="关联工具"
            placeholder="请选择工具"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
      <el-form-item label="知识库" prop="knowledgeBaseIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.knowledgeEnabled"
            aria-label="启用知识库"
            class="flex-shrink-0"
          />
          <KnowledgeSelect
            v-model="formData.knowledgeBaseIds"
            multiple
            clearable
            :disabled="!formData.knowledgeEnabled"
            aria-label="关联知识库"
            placeholder="请选择知识库"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
      <el-form-item label="子 Agent" prop="subAgentIds">
        <div class="w-1/1 flex items-center gap-12px">
          <el-switch
            v-model="formData.subAgentEnabled"
            aria-label="启用子 Agent"
            class="flex-shrink-0"
          />
          <AgentSelect
            v-model="formData.subAgentIds"
            :admin="false"
            multiple
            clearable
            :disabled="!formData.subAgentEnabled"
            aria-label="关联子 Agent"
            placeholder="请选择可委派任务的 Agent"
            class="min-w-0 flex-1"
          />
        </div>
      </el-form-item>
      <el-form-item label="沙箱" prop="sandboxConfigId">
        <SandboxConfigSelect
          v-model="formData.sandboxConfigId"
          clearable
          aria-label="沙箱配置"
          placeholder="无（不使用沙箱）"
        />
      </el-form-item>
      <el-form-item label="敏感词" prop="sensitiveWordConfigId">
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
