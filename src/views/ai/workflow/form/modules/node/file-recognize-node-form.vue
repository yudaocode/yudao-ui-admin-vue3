<!-- AI 工作流：文字识别、语音识别节点配置。复用图片识别、语音识别的同一条识别链路，只有模型类型、文件类型不同 -->
<script setup lang="ts">
import type { AiModelRespVO } from '@/api/ai/model'

import { getSimpleModelList } from '@/api/ai/model'
import { AiModelTypeEnum, AiWorkflowNodeTypeEnum } from '@/utils/constants'
import { WORKFLOW_MEDIA_TIMEOUTS } from '@/views/ai/workflow/utils'

import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowFileRecognizeNodeForm' })

const props = defineProps<{
  type: string // 节点类型：ocr 文字识别、asr 语音识别
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择模型后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const meta = computed(() =>
  props.type === AiWorkflowNodeTypeEnum.ASR
    ? {
        modelType: AiModelTypeEnum.ASR,
        modelLabel: '语音识别模型',
        fileLabel: '音频地址',
        placeholder: '音频地址，或 {{speech_1.url}}',
        creationName: '语音识别',
        recordName: '我的语音识别',
        idField: 'asrId'
      }
    : {
        modelType: AiModelTypeEnum.OCR,
        modelLabel: '文字识别模型',
        fileLabel: '图片地址',
        placeholder: '图片地址，或 {{image_1.url}}',
        creationName: '图片识别',
        recordName: '我的图片识别',
        idField: 'ocrId'
      }
) // 两种节点的差异：模型类型、文件说明、输出的记录编号字段
const timeout = computed(() => WORKFLOW_MEDIA_TIMEOUTS[props.type])
const idReference = computed(() => `{{ 节点编号.${meta.value.idField} }}`) // 记录编号的引用写法，例如 {{节点编号.ocrId}}

const models = ref<AiModelRespVO[]>([])
const modelLoading = ref(false)

/** 选择模型：回传名称 */
function handleModelChange(id?: number) {
  const name = models.value.find((item) => item.id === id)?.name
  if (id && name) {
    emit('resource-name', id, name)
  }
}

/** 点击变量：追加到文件地址 */
function handleInsert(reference: string) {
  config.value.fileUrl = (config.value.fileUrl || '') + reference
}

/** 初始化 */
onMounted(async () => {
  modelLoading.value = true
  try {
    models.value = await getSimpleModelList(meta.value.modelType)
  } finally {
    modelLoading.value = false
  }
})
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem :label="meta.modelLabel" required>
      <ElSelect
        v-model="config.modelId"
        class="w-full"
        :placeholder="`请选择${meta.modelLabel}`"
        filterable
        :loading="modelLoading"
        @change="handleModelChange"
      >
        <ElOption v-for="model in models" :key="model.id" :label="model.name" :value="model.id!">
          <span>{{ model.name }}</span>
          <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
            {{ model.platform }}
          </span>
        </ElOption>
      </ElSelect>
    </ElFormItem>
    <ElFormItem :label="meta.fileLabel" required>
      <ElInput
        v-model="config.fileUrl"
        :placeholder="meta.placeholder"
        maxlength="1024"
        clearable
      />
    </ElFormItem>
    <ElFormItem label="超时（秒）">
      <ElInputNumber
        v-model="config.timeoutSeconds"
        class="!w-full"
        :min="1"
        :max="timeout.max"
        :precision="0"
        :value-on-clear="null"
        controls-position="right"
        :placeholder="`默认 ${timeout.default}`"
      />
    </ElFormItem>
    <div class="mb-8px text-12px leading-18px text-[var(--el-text-color-secondary)]">
      复用 {{ meta.creationName }}：识别记录在「{{
        meta.recordName
      }}」，与创作页同一条下载、识别链路； 文件地址运行时只接受
      http(s)。每次执行都会计费，失败不重试；超时、停止只中断等待
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.text }}</code
      >（识别文本）、<code>{{ idReference }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
