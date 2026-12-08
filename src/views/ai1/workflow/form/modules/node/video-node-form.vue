<!-- AI 工作流：生成视频节点配置。参数与视频创作页一致（视频生成、数字人口播、动作模仿），运行时按创作页的请求、模型校验 -->
<template>
  <el-form label-position="top" size="default">
    <el-form-item label="创作类型">
      <el-radio-group v-model="config.type" @change="handleTypeChange">
        <el-radio-button :value="AiVideoTypeEnum.GENERATE">视频生成</el-radio-button>
        <el-radio-button :value="AiVideoTypeEnum.AVATAR">数字人口播</el-radio-button>
        <el-radio-button :value="AiVideoTypeEnum.MOTION">动作模仿</el-radio-button>
      </el-radio-group>
    </el-form-item>
    <el-form-item label="视频模型" required>
      <el-select
        v-model="config.modelId"
        class="w-full"
        placeholder="请选择视频模型"
        filterable
        :loading="modelLoading"
        @change="handleModelChange"
      >
        <el-option
          v-for="model in typeModels"
          :key="model.id"
          :label="model.name"
          :value="model.id!"
        >
          <span>{{ model.name }}</span>
          <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
            {{ model.platform }}
          </span>
        </el-option>
      </el-select>
    </el-form-item>
    <el-form-item v-if="isGenerate" label="生成方式">
      <el-radio-group v-model="config.mode" @change="handleModeChange">
        <el-radio-button
          v-for="item in AiVideoModeOptions"
          :key="item.value"
          :value="item.value"
          :disabled="!!selectedModel && !capability.modes.includes(item.value)"
        >
          {{ item.label }}
        </el-radio-button>
      </el-radio-group>
    </el-form-item>

    <!-- 输入文件：每项为地址或引用，引用取到数组时展开 -->
    <el-form-item
      v-for="role in inputRoles"
      :key="role"
      :label="`${VIDEO_ROLE_LABELS[role] || role}${getInputMax(role) > 1 ? `（最多 ${getInputMax(role)} 个）` : ''}`"
      :required="requiredRoles.includes(role)"
    >
      <div class="w-full">
        <div
          v-for="(_, index) in config.inputUrls?.[role] || []"
          :key="index"
          class="mb-8px flex items-center gap-8px"
        >
          <el-input
            v-model="config.inputUrls[role][index]"
            placeholder="文件地址，或 {{image_1.url}}"
            @focus="focused = { role, index: Number(index) }"
          />
          <el-button link type="danger" @click="config.inputUrls[role].splice(index, 1)">
            <Icon icon="ep:delete" />
          </el-button>
        </div>
        <el-button
          plain
          :disabled="(config.inputUrls?.[role] || []).length >= getInputMax(role)"
          @click="handleAddInput(role)"
        >
          添加{{ VIDEO_ROLE_LABELS[role] || role }}
        </el-button>
      </div>
    </el-form-item>

    <el-form-item
      v-if="config.type !== AiVideoTypeEnum.MOTION"
      label="提示词"
      :required="promptRequired"
    >
      <el-input
        v-model="config.prompt"
        type="textarea"
        :rows="4"
        maxlength="2000"
        placeholder="例如：{{llm_1.text}}，电影感镜头"
        @focus="focused = 'prompt'"
      />
    </el-form-item>

    <!-- 分辨率、比例、时长与其它生成参数：与视频创作页同一个表单 -->
    <VideoParamsForm
      v-if="selectedModel"
      v-model:resolution="config.resolution"
      v-model:ratio="config.ratio"
      v-model:duration="config.duration"
      v-model:options="config.options"
      :type="config.type"
      :capability="capability"
    />

    <el-form-item label="超时（秒）">
      <el-input-number
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        :placeholder="`默认 ${timeout.default}`"
      />
    </el-form-item>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      复用 AI 视频：视频记录在「我的作品」；每次提交都会计费，失败不重试。
      依赖视频的同步任务查询、转存结果；停止、超时只中断等待，服务商任务撤不回，视频可能稍后完成
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.url }}</code
      >（视频地址）、<code v-pre>{{ 节点编号.videoId }}</code
      >、<code v-pre>{{ 节点编号.duration }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>

<script setup lang="ts">
import type { AiModelRespVO } from '@/api/ai1/model'
import { getSimpleModelList } from '@/api/ai1/model'
import {
  AiModelTypeEnum,
  AiVideoModeEnum,
  AiVideoModeOptions,
  AiVideoTypeEnum,
  AiWorkflowNodeTypeEnum
} from '@/views/ai1/utils/constants'
import {
  getVideoInputRoles,
  getVideoModelCapability,
  isVideoModelOfType,
  VIDEO_ROLE_LABELS
} from '@/views/ai1/utils/video'
import { VideoParamsForm } from '@/views/ai1/creation/video/components'
import { WORKFLOW_MEDIA_TIMEOUTS } from '../../../utils/node'
import NodeReferenceTags from './node-reference-tags.vue'

/** AI 工作流：生成视频节点配置 */
defineOptions({ name: 'AiWorkflowVideoNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.VIDEO]

const allModels = ref<AiModelRespVO[]>([]) // 全部视频模型
const modelLoading = ref(false)

const isGenerate = computed(() => config.value.type === AiVideoTypeEnum.GENERATE)
/** 当前创作类型可用的模型 */
const typeModels = computed(() =>
  allModels.value.filter((item) => isVideoModelOfType(config.value.type, item.platform, item.model))
)
const selectedModel = computed(() =>
  allModels.value.find((item) => item.id === config.value.modelId)
)
/** 模型的表单能力：与生成方式、时长、生成音频有关 */
const capability = computed(() =>
  getVideoModelCapability(
    selectedModel.value?.platform,
    selectedModel.value?.model,
    config.value.mode,
    config.value.duration,
    config.value.options?.generateAudio
  )
)
/** 提示词是否必填：数字人口播、动作模仿以模型为准，未选模型时文生视频必填 */
const promptRequired = computed(() =>
  selectedModel.value
    ? capability.value.promptRequired
    : isGenerate.value && config.value.mode === AiVideoModeEnum.TEXT
)

/** 当前类型、方式使用的输入文件角色；参考视频、参考音频按模型能力 */
const inputRoles = computed(() =>
  getVideoInputRoles(config.value.type, config.value.mode).filter(
    (role) =>
      (role !== 'reference_video' || capability.value.referenceVideo) &&
      (role !== 'reference_audio' || capability.value.referenceAudio) &&
      (role !== 'reference_image' || capability.value.maxReferenceImages > 0)
  )
)
/** 必须提供的输入文件：参考生视频的素材任选其一，不逐个必填 */
const requiredRoles = computed(() =>
  config.value.mode === AiVideoModeEnum.REFERENCE && isGenerate.value ? [] : inputRoles.value
)
/** 每个角色的文件数上限：参考图按模型，其余各 1 个 */
const getInputMax = (role: string) =>
  role === 'reference_image' ? capability.value.maxReferenceImages : 1

type FocusedField = 'prompt' | { role: string; index: number }
const focused = ref<FocusedField>('prompt') // 最近编辑的输入框

/** 去掉不适用的参数：生成参数只保留模型支持的，输入文件只保留当前类型、方式使用的角色 */
const pruneConfig = () => {
  const fields = capability.value.fields
  const options = config.value.options || {}
  Object.keys(options).forEach((key) => {
    if (!fields.includes(key) || options[key] === undefined || options[key] === null) {
      delete options[key]
    }
  })
  config.value.options = options
  const roles = inputRoles.value
  const inputUrls = config.value.inputUrls || {}
  Object.keys(inputUrls).forEach((role) => {
    if (!roles.includes(role)) {
      delete inputUrls[role]
    } else if (inputUrls[role].length > getInputMax(role)) {
      inputUrls[role].splice(getInputMax(role))
    }
  })
  config.value.inputUrls = inputUrls
  focused.value = 'prompt'
}

/** 设置可选参数：为空时去掉，不保存 undefined */
const setOptional = (target: Record<string, any>, key: string, value: any) => {
  if (value === undefined || value === null || value === '') {
    delete target[key]
  } else {
    target[key] = value
  }
}

/** 切换创作类型：视频生成默认文生，其它类型不使用生成方式；模型不再适用时清空 */
const handleTypeChange = () => {
  if (isGenerate.value) {
    config.value.mode = config.value.mode || AiVideoModeEnum.TEXT
  } else {
    delete config.value.mode
  }
  if (!typeModels.value.some((item) => item.id === config.value.modelId)) {
    config.value.modelId = typeModels.value[0]?.id
  }
  handleModelChange()
}

/** 切换模型：生成方式、参数重置为模型的默认值，与视频创作页一致 */
const handleModelChange = () => {
  if (!selectedModel.value) {
    pruneConfig()
    return
  }
  if (isGenerate.value && !capability.value.modes.includes(config.value.mode)) {
    config.value.mode = capability.value.modes[0]
  }
  let cap = capability.value // 生成方式变化后，按新的方式重新计算
  setOptional(config.value, 'duration', cap.durations[0])
  const options: Record<string, any> = {}
  setOptional(options, 'size', cap.sizes[0])
  setOptional(options, 'quality', cap.fields.includes('quality') ? 'std' : undefined)
  setOptional(
    options,
    'promptExpansionMode',
    cap.fields.includes('promptExpansionMode') ? 'balanced' : undefined
  )
  config.value.options = options
  cap = capability.value // 可选分辨率与时长、生成音频有关，按重置后的值再计算
  setOptional(config.value, 'resolution', cap.resolutions[0])
  setOptional(config.value, 'ratio', cap.ratios[0])
  pruneConfig()
}

/** 切换生成方式、时长、生成音频：分辨率、比例、时长不再可选的，重置为默认值 */
const handleModeChange = () => {
  if (!selectedModel.value) {
    pruneConfig()
    return
  }
  const cap = capability.value
  if (!cap.resolutions.includes(config.value.resolution)) {
    setOptional(config.value, 'resolution', cap.resolutions[0])
  }
  if (!cap.ratios.includes(config.value.ratio)) {
    setOptional(config.value, 'ratio', cap.ratios[0])
  }
  if (!cap.durations.includes(config.value.duration)) {
    setOptional(config.value, 'duration', cap.durations[0])
  }
  pruneConfig()
}

// 海螺 10 秒只支持 768P，kling-2.6 生成音频只支持 1080p：时长、生成音频变化后，可选分辨率随之变化
watch(() => [config.value.duration, config.value.options?.generateAudio], handleModeChange)

const handleAddInput = (role: string) => {
  if (!config.value.inputUrls) {
    config.value.inputUrls = {}
  }
  if (!Array.isArray(config.value.inputUrls[role])) {
    config.value.inputUrls[role] = []
  }
  config.value.inputUrls[role].push('')
  focused.value = { role, index: config.value.inputUrls[role].length - 1 }
}

/** 点击变量：追加到最近编辑的输入框 */
const handleInsert = (reference: string) => {
  const key = focused.value
  if (typeof key === 'object') {
    const urls: string[] = config.value.inputUrls?.[key.role] || []
    if (key.index < urls.length) {
      urls[key.index] = (urls[key.index] || '') + reference
    }
    return
  }
  config.value.prompt = (config.value.prompt || '') + reference
}

onMounted(async () => {
  if (!config.value.options) {
    config.value.options = {}
  }
  if (!config.value.inputUrls) {
    config.value.inputUrls = {}
  }
  modelLoading.value = true
  try {
    allModels.value = await getSimpleModelList(AiModelTypeEnum.VIDEO)
  } finally {
    modelLoading.value = false
  }
})
</script>
