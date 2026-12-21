<!-- AI 工作流：生成音乐节点配置。参数与音乐创作页的灵感模式、自定义模式一致，运行时按创作页的请求校验 -->
<script setup lang="ts">
import {
  AiModelTypeEnum,
  AiMusicGenerateModeEnum,
  AiPlatformEnum,
  AiWorkflowNodeTypeEnum
} from '@/utils/constants'
import { ModelSelect } from '@/views/ai/model/components'
import { WORKFLOW_MEDIA_TIMEOUTS } from '@/views/ai/workflow/utils'

import NodeReferenceTags from './node-reference-tags.vue'

defineOptions({ name: 'AiWorkflowMusicNodeForm' })

defineProps<{
  references: string[] // 可引用变量
}>()

const emit = defineEmits<{
  'resource-name': [id: number, name: string] // 选择模型后回传名称，用于节点卡片摘要
}>()

const config = defineModel<Record<string, any>>('config', { required: true })

const timeout = WORKFLOW_MEDIA_TIMEOUTS[AiWorkflowNodeTypeEnum.MUSIC]
const modelSelectRef = ref<InstanceType<typeof ModelSelect>>()

const isCustom = computed(() => config.value.generateMode === AiMusicGenerateModeEnum.CUSTOM)

type FocusedField = 'prompt' | 'title' | 'tags' | 'lyric'
const focused = ref<FocusedField>() // 最近编辑的输入框

/** 选择模型：回传名称 */
function handleModelChange(id?: number) {
  const name = modelSelectRef.value?.format(id)
  if (id && name) {
    emit('resource-name', id, name)
  }
}

/** 点击变量：追加到最近编辑的输入框；没有时按模式追加到歌曲描述或歌词 */
function handleInsert(reference: string) {
  let key: FocusedField = focused.value || (isCustom.value ? 'lyric' : 'prompt')
  // 切换模式后，最近编辑的输入框可能已隐藏
  if (isCustom.value ? key === 'prompt' : key !== 'prompt') {
    key = isCustom.value ? 'lyric' : 'prompt'
  }
  config.value[key] = (config.value[key] || '') + reference
}
</script>

<template>
  <ElForm label-position="top" size="default">
    <ElFormItem label="音乐模型" required>
      <!-- 音乐只支持 Suno（中转） -->
      <ModelSelect
        ref="modelSelectRef"
        v-model="config.modelId"
        class="w-full"
        :type="AiModelTypeEnum.MUSIC"
        :platform="AiPlatformEnum.SUNO"
        placeholder="请选择音乐模型"
        @change="handleModelChange"
      />
    </ElFormItem>
    <ElFormItem label="生成模式">
      <ElRadioGroup v-model="config.generateMode">
        <ElRadioButton :value="AiMusicGenerateModeEnum.INSPIRATION">灵感模式</ElRadioButton>
        <ElRadioButton :value="AiMusicGenerateModeEnum.CUSTOM">自定义模式</ElRadioButton>
      </ElRadioGroup>
    </ElFormItem>

    <!-- 灵感模式：歌曲描述 -->
    <ElFormItem v-if="!isCustom" label="歌曲描述" required>
      <ElInput
        v-model="config.prompt"
        type="textarea"
        :rows="4"
        maxlength="1024"
        placeholder="例如：一首关于 {{start.topic}} 的轻快流行歌"
        @focus="focused = 'prompt'"
      />
    </ElFormItem>
    <!-- 自定义模式：歌曲名称、风格、歌词 -->
    <template v-else>
      <ElFormItem label="歌曲名称" required>
        <ElInput
          v-model="config.title"
          maxlength="100"
          placeholder="例如：{{llm_1.text}}"
          @focus="focused = 'title'"
        />
      </ElFormItem>
      <ElFormItem label="音乐风格">
        <ElInput
          v-model="config.tags"
          maxlength="120"
          placeholder="多个用英文逗号分隔，例如：pop,female vocals"
          @focus="focused = 'tags'"
        />
      </ElFormItem>
      <ElFormItem v-if="!config.makeInstrumental" label="歌词" required>
        <ElInput
          v-model="config.lyric"
          type="textarea"
          :rows="6"
          maxlength="1024"
          placeholder="例如：{{llm_1.text}}"
          @focus="focused = 'lyric'"
        />
      </ElFormItem>
    </template>
    <ElFormItem label="纯音乐">
      <ElSwitch v-model="config.makeInstrumental" />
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
      复用 AI 音乐：歌曲记录在「我的音乐」，一次生成可能有多首；每次提交都会计费，失败不重试。
      依赖音乐的同步任务查询、转存结果；停止、超时只中断等待，歌曲可能稍后完成
    </div>
    <div class="text-12px text-[var(--el-text-color-secondary)]">
      输出：<code v-pre>{{ 节点编号.url }}</code
      >（第一首音频）、<code v-pre>{{ 节点编号.urls }}</code
      >、<code v-pre>{{ 节点编号.musicId }}</code
      >、<code v-pre>{{ 节点编号.musicIds }}</code
      >、<code v-pre>{{ 节点编号.title }}</code
      >、<code v-pre>{{ 节点编号.coverUrl }}</code
      >、<code v-pre>{{ 节点编号.duration }}</code>
    </div>
    <NodeReferenceTags :references="references" @insert="handleInsert" />
  </ElForm>
</template>
