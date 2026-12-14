<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="130px"
      v-loading="formLoading"
    >
      <el-form-item label="所属平台" prop="platform">
        <el-select v-model="formData.platform" placeholder="请输入平台" clearable>
          <el-option
            v-for="dict in getStrDictOptions(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item v-if="platformCapabilityHints.length > 0" label="能力提示">
        <div class="w-1/1 flex flex-col gap-8px">
          <el-alert
            v-for="hint in platformCapabilityHints"
            :key="`${hint.platform}-${hint.feature}`"
            :title="hint.message"
            :type="getCapabilityHintType(hint.level)"
            :closable="false"
            show-icon
          />
        </div>
      </el-form-item>
      <el-form-item label="模型类型" prop="type">
        <el-select
          v-model="formData.type"
          placeholder="请输入模型类型"
          clearable
          :disabled="formData.id"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_MODEL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="模型供应商" prop="providerId">
        <ModelProviderSelect v-model="formData.providerId" clearable />
      </el-form-item>
      <el-form-item label="模型名字" prop="name">
        <el-input v-model="formData.name" placeholder="请输入模型名字" maxlength="64" />
      </el-form-item>
      <el-form-item label="模型标识" prop="model">
        <el-input v-model="formData.model" placeholder="请输入模型标识" maxlength="100" />
      </el-form-item>
      <el-form-item label="模型图标" prop="iconUrl">
        <UploadImg v-model="formData.iconUrl" height="60px" width="60px" />
      </el-form-item>
      <el-form-item label="模型简介" prop="description">
        <template #label>
          <Tooltip message="选填，展示在模型选择框中，例如：通用推荐" title="模型简介" />
        </template>
        <el-input
          v-model="formData.description"
          placeholder="请输入模型简介"
          maxlength="255"
          show-word-limit
        />
      </el-form-item>
      <el-form-item label="模型排序" prop="sort">
        <el-input-number v-model="formData.sort" placeholder="请输入模型排序" class="!w-1/1" />
      </el-form-item>
      <el-form-item label="开启状态" prop="status">
        <el-radio-group v-model="formData.status">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :value="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        label="温度参数"
        prop="temperature"
        v-if="formData.type === AiModelTypeEnum.CHAT"
      >
        <el-input-number
          v-model="formData.temperature"
          placeholder="请输入温度参数"
          :min="0"
          :max="2"
          :precision="2"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="Top-P" prop="topP" v-if="formData.type === AiModelTypeEnum.CHAT">
        <template #label>
          <Tooltip message="核采样参数，取值 0 ~ 1；选填，为空时使用厂商默认值" title="Top-P" />
        </template>
        <el-input-number
          v-model="formData.topP"
          placeholder="为空时使用厂商默认值"
          :min="0"
          :max="1"
          :step="0.1"
          :precision="2"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item label="Top-K" prop="topK" v-if="formData.type === AiModelTypeEnum.CHAT">
        <template #label>
          <Tooltip
            message="候选词采样个数；选填，为空时使用厂商默认值。OpenAI 协议的平台没有该参数，不发送"
            title="Top-K"
          />
        </template>
        <el-input-number
          v-model="formData.topK"
          placeholder="为空时使用厂商默认值"
          :min="1"
          :precision="0"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item
        label="上下文窗口"
        prop="contextTokens"
        v-if="formData.type === AiModelTypeEnum.CHAT"
      >
        <template #label>
          <Tooltip
            message="一次请求输入、输出合计的 Token 上限，按供应商的模型说明填写；会话每轮的输入预算是它减去本轮的输出预留"
            title="上下文窗口"
          />
        </template>
        <el-input-number
          v-model="formData.contextTokens"
          placeholder="请输入上下文窗口"
          :min="1"
          :precision="0"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item
        label="输出 Token 上限"
        prop="maxOutputTokens"
        v-if="formData.type === AiModelTypeEnum.CHAT"
      >
        <template #label>
          <Tooltip
            message="模型单条回复的输出上限，必须小于上下文窗口；Agent 配置的最大 Token 不能超过它"
            title="输出 Token 上限"
          />
        </template>
        <el-input-number
          v-model="formData.maxOutputTokens"
          placeholder="请输入输出 Token 上限"
          :min="1"
          :precision="0"
          class="!w-1/1"
        />
      </el-form-item>
      <el-form-item
        label="输入能力"
        prop="inputModalities"
        v-if="formData.type === AiModelTypeEnum.CHAT"
      >
        <el-checkbox-group v-model="formData.inputModalities">
          <el-checkbox
            v-for="item in AiModelInputModalityOptions"
            :key="item.value"
            :value="item.value"
            :disabled="item.disabled"
          >
            {{ item.label }}
          </el-checkbox>
        </el-checkbox-group>
      </el-form-item>
      <el-form-item label="思考配置" v-if="formData.type === AiModelTypeEnum.CHAT">
        <template #label>
          <Tooltip :message="reasoningTooltip" title="思考配置" />
        </template>
        <div class="w-full">
          <div class="flex items-center">
            <el-switch v-model="reasoningEnabled" @change="handleReasoningEnabledChange" />
            <el-select
              v-if="reasoningEnabled"
              v-model="reasoningPresetKey"
              placeholder="从预设填入"
              clearable
              class="ml-10px !w-360px"
              @change="handleReasoningPresetChange"
            >
              <el-option
                v-for="preset in AiReasoningPresets"
                :key="preset.key"
                :label="preset.name"
                :value="preset.key"
              />
            </el-select>
          </div>
          <template v-if="reasoningEnabled">
            <div
              v-for="(row, index) in reasoningRows"
              :key="row.key"
              class="mt-8px flex items-start gap-8px"
            >
              <el-input v-model="row.level" placeholder="档位值，如 high" class="!w-140px" />
              <el-input
                v-model="row.options"
                type="textarea"
                :rows="2"
                placeholder="思考参数 JSON 对象"
                class="flex-1"
              />
              <el-button link :disabled="index === 0" @click="handleReasoningRowMove(index, -1)">
                <Icon icon="ep:top" />
              </el-button>
              <el-button
                link
                class="!ml-0"
                :disabled="index === reasoningRows.length - 1"
                @click="handleReasoningRowMove(index, 1)"
              >
                <Icon icon="ep:bottom" />
              </el-button>
              <el-button link type="danger" class="!ml-0" @click="handleReasoningRowDelete(index)">
                <Icon icon="ep:delete" />
              </el-button>
            </div>
            <el-button link type="primary" class="mt-8px" @click="handleReasoningRowAdd">
              <Icon icon="ep:plus" class="mr-5px" /> 添加档位
            </el-button>
            <div class="mt-8px flex items-center">
              <span class="mr-10px text-14px">默认档位</span>
              <el-select v-model="reasoningDefault" placeholder="请选择默认档位" class="!w-200px">
                <el-option
                  v-for="level in reasoningLevelOptions"
                  :key="level"
                  :label="level"
                  :value="level"
                />
              </el-select>
            </div>
          </template>
        </div>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { ModelApi, ModelCapabilityHintVO, ModelReasoningLevelVO, ModelVO } from '@/api/ai1/model'
import ModelProviderSelect from '@/views/ai1/model/components/ModelProviderSelect.vue'
import { CommonStatusEnum } from '@/utils/constants'
import { DICT_TYPE, getIntDictOptions, getStrDictOptions } from '@/utils/dict'
import {
  AiModelInputModalityEnum,
  AiModelInputModalityOptions,
  AiModelTypeEnum,
  AiReasoningPresets
} from '@/views/ai1/utils/constants'

/** API 模型的表单 */
defineOptions({ name: 'ModelForm' })

const { t } = useI18n() // 国际化
const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单的加载中：1）修改时的数据加载；2）提交的按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formData = ref({
  id: undefined,
  providerId: undefined,
  name: undefined,
  description: undefined,
  iconUrl: undefined,
  model: undefined,
  platform: undefined,
  type: undefined,
  sort: undefined,
  status: CommonStatusEnum.ENABLE,
  temperature: undefined,
  topP: undefined,
  topK: undefined,
  contextTokens: undefined,
  maxOutputTokens: undefined,
  inputModalities: [AiModelInputModalityEnum.TEXT] as string[] // 输入模态，默认 text
})
const formRules = reactive({
  providerId: [{ required: true, message: '模型供应商不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '模型名字不能为空', trigger: 'blur' }],
  model: [{ required: true, message: '模型标识不能为空', trigger: 'blur' }],
  platform: [{ required: true, message: '所属平台不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '模型类型不能为空', trigger: 'blur' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  temperature: [{ required: true, message: '温度参数不能为空', trigger: 'blur' }],
  contextTokens: [{ required: true, message: '上下文窗口不能为空', trigger: 'blur' }],
  maxOutputTokens: [{ required: true, message: '输出 Token 上限不能为空', trigger: 'blur' }]
})
const formRef = ref() // 表单 Ref

const capabilityHints = ref<ModelCapabilityHintVO[]>([]) // 当前制品的能力提示，只有存在差异时才有
const platformCapabilityHints = computed(() => {
  if (formData.value.type !== AiModelTypeEnum.CHAT) {
    return []
  }
  return capabilityHints.value.filter(
    (hint) => !hint.platform || hint.platform === formData.value.platform
  )
}) // 对话模型所选平台的能力提示：平台匹配的，加上适用于所有平台的

/** 加载能力提示；失败时不展示 */
const loadCapabilityHints = async () => {
  try {
    capabilityHints.value = await ModelApi.getModelCapabilityHintList()
  } catch {
    capabilityHints.value = []
  }
}

/** 能力级别对应的提示样式：一级是必须项未通过，用错误色 */
const getCapabilityHintType = (level: number) => {
  return level === 1 ? 'error' : level === 2 ? 'warning' : 'info'
}

// 思考配置：档位行只在表单内编辑，提交时转换成 reasoningConfig
interface ReasoningRow {
  key: number // 行标识
  level: string // 档位值
  options: string // 思考参数 JSON 文本
}
const reasoningEnabled = ref(false) // 是否启用思考配置
const reasoningRows = ref<ReasoningRow[]>([]) // 档位行，从低到高
const reasoningDefault = ref('') // 默认档位
const reasoningPresetKey = ref<string>() // 选中的预设
let reasoningRowKey = 0 // 档位行标识的自增值
const reasoningPresetNote = computed(
  () => AiReasoningPresets.find((preset) => preset.key === reasoningPresetKey.value)?.note
) // 选中预设的说明
const reasoningTooltip = computed(() => {
  const tip =
    '档位从低到高排列，off 表示发送关闭思考的参数；思考参数需按厂商文档核对。思考 Token 也计入回复 Token 数，档位越高越可能截断。'
  return reasoningPresetNote.value ? `${reasoningPresetNote.value}；${tip}` : tip
}) // 思考配置的标签提示：选中预设的说明 + 通用说明
const reasoningLevelOptions = computed(() => {
  const levels = reasoningRows.value.map((row) => row.level.trim()).filter((level) => level)
  return [...new Set(levels)]
}) // 默认档位的可选项

/** 创建档位行 */
const createReasoningRow = (level = '', options: Record<string, unknown> = {}): ReasoningRow => {
  return { key: ++reasoningRowKey, level, options: JSON.stringify(options) }
}

/** 设置思考配置的表单值；未传入时重置 */
const setReasoningForm = (data?: ModelVO) => {
  const levels = data?.reasoningConfig?.levels || []
  reasoningEnabled.value = levels.length > 0
  reasoningRows.value = levels.map((item) => createReasoningRow(item.level, item.options))
  reasoningDefault.value = data?.reasoningConfig?.defaultLevel || ''
  reasoningPresetKey.value = undefined
}

/** 切换思考配置开关：首次打开时补一行空档位 */
const handleReasoningEnabledChange = (enabled: boolean) => {
  if (enabled && reasoningRows.value.length === 0) {
    reasoningRows.value.push(createReasoningRow())
  }
}

/** 从预设填入档位、思考参数和默认档位 */
const handleReasoningPresetChange = (key?: string) => {
  const preset = AiReasoningPresets.find((item) => item.key === key)
  if (!preset) {
    return
  }
  reasoningRows.value = preset.levels.map(([level, options]) => createReasoningRow(level, options))
  reasoningDefault.value = preset.defaultLevel
}

/** 添加档位行 */
const handleReasoningRowAdd = () => {
  reasoningRows.value.push(createReasoningRow())
}

/** 上下移动档位行 */
const handleReasoningRowMove = (index: number, offset: number) => {
  const rows = reasoningRows.value
  const target = index + offset
  if (target < 0 || target >= rows.length) {
    return
  }
  const [row] = rows.splice(index, 1)
  rows.splice(target, 0, row)
}

/** 删除档位行；删除的是默认档位时清空默认档位 */
const handleReasoningRowDelete = (index: number) => {
  const [row] = reasoningRows.value.splice(index, 1)
  if (row && row.level.trim() === reasoningDefault.value) {
    reasoningDefault.value = ''
  }
}

/**
 * 校验并构建思考配置的提交数据，校验失败时抛出带提示的异常
 *
 * 关闭时提交空配置，表示清空；最终校验以后端为准
 */
const buildReasoningData = (): Pick<ModelVO, 'reasoningConfig'> => {
  if (!reasoningEnabled.value) {
    return { reasoningConfig: { levels: [] } }
  }
  const rows = reasoningRows.value
  if (rows.length === 0) {
    throw new Error('请至少配置一个思考档位')
  }
  const levels: ModelReasoningLevelVO[] = []
  for (const row of rows) {
    const level = row.level.trim()
    if (!level) {
      throw new Error('思考档位值不能为空')
    }
    if (!/^[a-z0-9_-]{1,32}$/.test(level)) {
      throw new Error(`档位值「${level}」只能包含小写字母、数字、下划线和中划线，最长 32 位`)
    }
    if (levels.some((item) => item.level === level)) {
      throw new Error(`档位值「${level}」重复`)
    }
    let options: unknown
    try {
      options = JSON.parse(row.options)
    } catch {
      throw new Error(`档位「${level}」的思考参数不是合法的 JSON`)
    }
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      throw new Error(`档位「${level}」的思考参数必须是 JSON 对象`)
    }
    levels.push({ level, options: options as Record<string, unknown> })
  }
  if (!reasoningDefault.value || !levels.some((item) => item.level === reasoningDefault.value)) {
    throw new Error('请选择默认档位，且必须是已配置的档位')
  }
  return { reasoningConfig: { levels, defaultLevel: reasoningDefault.value } }
}

/** 打开弹窗；新增时可传入默认的供应商，例如说模型页左侧选中的供应商 */
const open = async (
  type: string,
  id?: number,
  defaults?: { providerId?: number; platform?: string }
) => {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  resetForm()
  loadCapabilityHints()
  if (!id && defaults) {
    formData.value.providerId = defaults.providerId as any
    formData.value.platform = defaults.platform as any
  }
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const data = await ModelApi.getModel(id)
      // 保留已配置的 image/video，并补上必选的 text
      const inputModalities = data.inputModalities || []
      data.inputModalities = inputModalities.includes(AiModelInputModalityEnum.TEXT)
        ? inputModalities
        : [AiModelInputModalityEnum.TEXT, ...inputModalities]
      formData.value = data
      // 回显思考配置
      setReasoningForm(data)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 校验思考配置，仅聊天模型
  let reasoningData: ReturnType<typeof buildReasoningData> | undefined
  if (formData.value.type === AiModelTypeEnum.CHAT) {
    try {
      reasoningData = buildReasoningData()
    } catch (error: any) {
      message.error(error.message)
      return
    }
  }
  // 提交请求
  formLoading.value = true
  try {
    // 复制一份再删除字段，避免提交失败后表单丢失聊天参数
    const data = { ...formData.value, ...reasoningData } as unknown as ModelVO
    if (data.type !== AiModelTypeEnum.CHAT) {
      delete data.temperature
      delete data.topP
      delete data.topK
      delete data.contextTokens
      delete data.maxOutputTokens
      delete data.inputModalities
      delete data.reasoningConfig
    }
    if (formType.value === 'create') {
      await ModelApi.createModel(data)
      message.success(t('common.createSuccess'))
    } else {
      await ModelApi.updateModel(data)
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
  formData.value = {
    id: undefined,
    providerId: undefined,
    name: undefined,
    description: undefined,
    iconUrl: undefined,
    model: undefined,
    platform: undefined,
    type: undefined,
    sort: undefined,
    status: CommonStatusEnum.ENABLE,
    temperature: undefined,
    topP: undefined,
    topK: undefined,
    contextTokens: undefined,
    maxOutputTokens: undefined,
    inputModalities: [AiModelInputModalityEnum.TEXT]
  }
  setReasoningForm()
  formRef.value?.resetFields()
}
</script>
