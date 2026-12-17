<!-- AI 工作流：语音合成节点配置。音色、格式、语速与语音创作页的平台能力一致，运行时按创作页的请求校验 -->
<script setup lang="ts">
import type { SpeechModel } from '@/views/ai1/utils'
import { getSimpleModelList } from '@/api/ai1/model'
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { buildSpeechModels, SPEECH_TEXT_UNIT_GBK } from '@/views/ai1/utils'
import { WORKFLOW_MEDIA_TIMEOUTS } from '@/views/ai1/workflow/utils'
import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowSpeechNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.SPEECH]

const models = ref<SpeechModel[]>([])
const modelLoading = ref(false)

const currentModel = computed(() => models.value.find((item) => item.id === config.value.modelId))
const speedFixed = computed(
  () => !!currentModel.value && currentModel.value.minSpeed === currentModel.value.maxSpeed
) // 模型不支持调节语速：不传语速

/** 切换模型：音色、格式不在新模型的可选范围时换为默认值；语速超出范围时取最近的边界，不支持调节时去掉 */
function handleModelChange() {
  const model = currentModel.value
  if (!model) {
    return
  }
  if (!model.voices.some((item) => item.value === config.value.voice)) {
    config.value.voice = model.voices[0]?.value || ''
  }
  if (!model.formats.includes(config.value.format)) {
    config.value.format = model.formats[0]
  }
  if (speedFixed.value) {
    delete config.value.speed
  } else if (config.value.speed !== undefined && config.value.speed !== null) {
    config.value.speed = Math.min(Math.max(config.value.speed, model.minSpeed), model.maxSpeed)
  }
}

/** 点击变量：追加到朗读文本 */
function handleInsert(reference: string) {
  config.value.inputText = (config.value.inputText || '') + reference
}

/** 初始化 */
onMounted(async () => {
  modelLoading.value = true
  try {
    models.value = buildSpeechModels(await getSimpleModelList(AiModelTypeEnum.VOICE))
  } finally {
    modelLoading.value = false
  }
})
</script>

<template>
  <el-form label-position="top" size="default">
    <el-form-item label="语音模型" required>
      <el-select
        v-model="config.modelId"
        class="w-full"
        placeholder="请选择语音模型"
        filterable
        :loading="modelLoading"
        @change="handleModelChange"
      >
        <el-option v-for="model in models" :key="model.id" :label="model.name" :value="model.id">
          <span>{{ model.name }}</span>
          <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
            {{ model.platform }}
          </span>
        </el-option>
      </el-select>
    </el-form-item>
    <el-form-item label="朗读文本" required>
      <el-input
        v-model="config.inputText"
        type="textarea"
        :rows="5"
        maxlength="10000"
        placeholder="例如：{{llm_1.text}}"
      />
      <div
        v-if="currentModel"
        class="mt-4px text-12px leading-18px text-[var(--el-text-color-secondary)]"
      >
        上限 {{ currentModel.maxTextLength }}
        {{ currentModel.textUnit === SPEECH_TEXT_UNIT_GBK ? 'GBK 字节' : '个字符' }}，
        引用替换后的长度由运行时校验，超出时节点失败
      </div>
    </el-form-item>
    <div class="flex gap-8px">
      <el-form-item label="音色" class="flex-1" required>
        <el-select
          v-model="config.voice"
          class="w-full"
          filterable
          allow-create
          default-first-option
          placeholder="选择或输入音色"
        >
          <el-option
            v-for="item in currentModel?.voices || []"
            :key="item.value"
            :label="`${item.name}（${item.value}）`"
            :value="item.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="音频格式" class="flex-1" required>
        <el-select v-model="config.format" class="w-full" placeholder="请选择">
          <el-option
            v-for="item in currentModel?.formats || []"
            :key="item"
            :label="item"
            :value="item"
          />
        </el-select>
      </el-form-item>
    </div>
    <el-form-item v-if="currentModel && !speedFixed" label="语速">
      <el-input-number
        v-model="config.speed"
        class="!w-full"
        :min="currentModel.minSpeed"
        :max="currentModel.maxSpeed"
        :step="0.1"
        :precision="2"
        :value-on-clear="null"
        controls-position="right"
        placeholder="默认 1"
      />
    </el-form-item>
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
      复用 AI 语音：音频记录在「我的语音」；每次提交都会计费，失败不重试。
      停止、超时只中断等待，语音可能稍后完成；腾讯云长文本由语音的同步任务继续查询结果
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.url }}</code
      >（音频地址）、<code v-pre>{{ 节点编号.speechId }}</code
      >、<code v-pre>{{ 节点编号.format }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </el-form>
</template>
