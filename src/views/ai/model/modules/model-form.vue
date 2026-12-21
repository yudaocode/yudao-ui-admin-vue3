<!-- 模型新增和编辑表单 -->
<script setup lang="ts">
import type { AiModelRespVO, AiModelSaveReqVO } from '@/api/ai/model'
import type { AiReasoningFormRow, AiReasoningFormValue } from '@/views/ai/utils'
import type { FormInstance } from 'element-plus'

import { createModel, getModel, updateModel } from '@/api/ai/model'
import {
  DICT_TYPE,
  CommonStatusEnum,
  AiModelInputModalityEnum,
  AiModelInputModalityOptions,
  AiModelTypeEnum,
  AiReasoningPresets
} from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { ModelProviderSelect } from '@/views/ai/model/components'
import { buildReasoningSaveData, validateReasoningFormValue } from '@/views/ai/utils'

defineOptions({ name: 'ModelForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}模型`)
const formLoading = ref(false)
const formData = ref<Partial<AiModelSaveReqVO>>({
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
  platform: [{ required: true, message: '所属平台不能为空', trigger: 'change' }],
  type: [{ required: true, message: '模型类型不能为空', trigger: 'change' }],
  sort: [{ required: true, message: '排序不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'blur' }],
  temperature: [{ required: true, message: '温度参数不能为空', trigger: 'blur' }],
  contextTokens: [{ required: true, message: '上下文窗口不能为空', trigger: 'blur' }],
  maxOutputTokens: [{ required: true, message: '输出 Token 上限不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

// 思考配置：档位行只在表单内编辑，提交时转换成 reasoningConfig
interface ReasoningRow extends AiReasoningFormRow {
  key: number // 行标识
}
const reasoningEnabled = ref(false)
const reasoningRows = ref<ReasoningRow[]>([]) // 档位行，从低到高
const reasoningDefault = ref('')
const reasoningPresetKey = ref<string>()
let reasoningRowKey = 0 // 档位行标识的自增值
const reasoningPresetNote = computed(
  () => AiReasoningPresets.find((preset) => preset.key === reasoningPresetKey.value)?.note
)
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
function createReasoningRow(level = '', options: Record<string, unknown> = {}): ReasoningRow {
  return { key: ++reasoningRowKey, level, options: JSON.stringify(options) }
}

/** 设置思考配置的表单值；未传入时重置 */
function setReasoningForm(data?: AiModelRespVO) {
  const levels = data?.reasoningConfig?.levels || []
  reasoningEnabled.value = levels.length > 0
  reasoningRows.value = levels.map((item) => createReasoningRow(item.level, item.options))
  reasoningDefault.value = data?.reasoningConfig?.defaultLevel || ''
  reasoningPresetKey.value = undefined
}

/** 切换思考配置开关：首次打开时补一行空档位 */
function handleReasoningEnabledChange(enabled: boolean) {
  if (enabled && reasoningRows.value.length === 0) {
    reasoningRows.value.push(createReasoningRow())
  }
}

/** 从预设填入档位、思考参数和默认档位 */
function handleReasoningPresetChange(key?: string) {
  const preset = AiReasoningPresets.find((item) => item.key === key)
  if (!preset) {
    return
  }
  reasoningRows.value = preset.levels.map(([level, options]) => createReasoningRow(level, options))
  reasoningDefault.value = preset.defaultLevel
}

/** 添加档位行 */
function handleReasoningRowAdd() {
  reasoningRows.value.push(createReasoningRow())
}

/** 上下移动档位行 */
function handleReasoningRowMove(index: number, offset: number) {
  const rows = reasoningRows.value
  const target = index + offset
  if (target < 0 || target >= rows.length) {
    return
  }
  const [row] = rows.splice(index, 1)
  rows.splice(target, 0, row)
}

/** 删除档位行；删除的是默认档位时清空默认档位 */
function handleReasoningRowDelete(index: number) {
  const [row] = reasoningRows.value.splice(index, 1)
  if (row && row.level.trim() === reasoningDefault.value) {
    reasoningDefault.value = ''
  }
}

/** 获得思考配置的表单值，用于校验和构建提交数据 */
function getReasoningFormValue(): AiReasoningFormValue {
  return {
    enabled: reasoningEnabled.value,
    rows: reasoningRows.value,
    defaultLevel: reasoningDefault.value
  }
}

/** 打开表单；新增时可传入默认的供应商，例如说模型页左侧选中的供应商 */
async function open(id?: number, defaults?: { providerId?: number; platform?: string }) {
  dialogVisible.value = true
  resetForm()
  if (!id && defaults) {
    formData.value.providerId = defaults.providerId
    formData.value.platform = defaults.platform
  }
  // 编辑时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getModel(id)
      // 保留已配置的 image/video，并补上必选的 text
      const inputModalities = data.inputModalities || []
      data.inputModalities = inputModalities.includes(AiModelInputModalityEnum.TEXT)
        ? inputModalities
        : [AiModelInputModalityEnum.TEXT, ...inputModalities]
      formData.value = data
      // 回显思考配置
      setReasoningForm(data)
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
  // 校验思考配置，仅聊天模型
  let reasoningData: ReturnType<typeof buildReasoningSaveData> | undefined
  if (formData.value.type === AiModelTypeEnum.CHAT) {
    const reasoningValue = getReasoningFormValue()
    const reasoningError = validateReasoningFormValue(reasoningValue)
    if (reasoningError) {
      message.error(reasoningError)
      return
    }
    reasoningData = buildReasoningSaveData(reasoningValue)
  }
  // 提交请求
  formLoading.value = true
  try {
    // 复制一份再删除字段，避免提交失败后表单丢失聊天参数
    const data = { ...formData.value, ...reasoningData } as AiModelSaveReqVO
    if (data.type !== AiModelTypeEnum.CHAT) {
      delete data.temperature
      delete data.topP
      delete data.topK
      delete data.contextTokens
      delete data.maxOutputTokens
      delete data.inputModalities
      delete data.reasoningConfig
    }
    if (!formData.value.id) {
      await createModel(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateModel(data)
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

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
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
            v-for="dict in getStringDictOptions(DICT_TYPE.AI_PLATFORM)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="模型类型" prop="type">
        <el-select
          v-model="formData.type"
          placeholder="请输入模型类型"
          clearable
          :disabled="!!formData.id"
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
        <ImageUpload v-model="formData.iconUrl" height="60px" width="60px" />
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
