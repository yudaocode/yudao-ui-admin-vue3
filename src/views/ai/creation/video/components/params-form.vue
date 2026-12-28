<!-- AI 视频：生成参数；按模型的表单能力展示，取值范围由服务端按模型校验 -->
<script setup lang="ts">
import type { AiVideoOptions } from '@/api/ai/creation/video'
import type { VideoModelCapability } from '@/views/ai/utils'

import {
  AiVideoPromptExpansionModeOptions,
  AiVideoQualityOptions,
  AiVideoShotTypeOptions,
  AiVideoTypeEnum
} from '@/utils/constants'

defineOptions({ name: 'AiVideoParamsForm' })

const props = defineProps<{
  type: number // 创作类型
  capability: VideoModelCapability // 模型的表单能力
}>()
const resolution = defineModel<string>('resolution')
const ratio = defineModel<string>('ratio')
const duration = defineModel<number>('duration') // 时长（秒）
const options = defineModel<AiVideoOptions>('options', { required: true }) // 其它生成参数

/** 模型是否支持某个额外参数 */
function hasField(field: string) {
  return props.capability.fields.includes(field)
}
</script>

<template>
  <template v-if="type === AiVideoTypeEnum.GENERATE">
    <div class="flex gap-8px">
      <ElFormItem v-if="hasField('size')" label="尺寸" class="flex-1">
        <ElSelect v-model="options.size">
          <ElOption v-for="item in capability.sizes" :key="item" :label="item" :value="item" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="capability.resolutions.length" label="分辨率" class="flex-1">
        <ElSelect v-model="resolution" filterable allow-create>
          <ElOption
            v-for="item in capability.resolutions"
            :key="item"
            :label="item"
            :value="item"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="capability.ratios.length" label="比例" class="flex-1">
        <ElSelect v-model="ratio" filterable allow-create>
          <ElOption v-for="item in capability.ratios" :key="item" :label="item" :value="item" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="capability.durations.length" label="时长（秒）" class="flex-1">
        <ElSelect v-model="duration">
          <ElOption v-for="item in capability.durations" :key="item" :label="item" :value="item" />
        </ElSelect>
      </ElFormItem>
    </div>
    <ElFormItem v-if="hasField('negativePrompt')" label="反向提示词">
      <ElInput v-model="options.negativePrompt" maxlength="500" placeholder="不希望出现的内容" />
    </ElFormItem>
    <ElFormItem v-if="hasField('quality')" label="生成模式">
      <ElRadioGroup v-model="options.quality">
        <ElRadioButton v-for="item in AiVideoQualityOptions" :key="item.value" :value="item.value">
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem v-if="hasField('promptExpansionMode')" label="提示词扩写">
      <ElRadioGroup v-model="options.promptExpansionMode">
        <ElRadioButton
          v-for="item in AiVideoPromptExpansionModeOptions"
          :key="item.value"
          :value="item.value"
        >
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem v-if="hasField('shotType')" label="镜头类型">
      <ElRadioGroup v-model="options.shotType">
        <ElRadioButton v-for="item in AiVideoShotTypeOptions" :key="item.value" :value="item.value">
          {{ item.label }}
        </ElRadioButton>
      </ElRadioGroup>
    </ElFormItem>
    <div class="flex flex-wrap gap-x-16px">
      <ElFormItem v-if="hasField('generateAudio')" label="生成音频">
        <ElSwitch v-model="options.generateAudio" />
      </ElFormItem>
      <ElFormItem v-if="hasField('promptExtend')" label="优化提示词">
        <ElSwitch v-model="options.promptExtend" />
      </ElFormItem>
      <ElFormItem v-if="hasField('cameraFixed')" label="固定镜头">
        <ElSwitch v-model="options.cameraFixed" />
      </ElFormItem>
      <ElFormItem v-if="hasField('watermark')" label="水印">
        <ElSwitch v-model="options.watermark" />
      </ElFormItem>
    </div>
    <ElFormItem v-if="hasField('seed')" label="随机种子">
      <ElInputNumber
        v-model="options.seed"
        :min="0"
        :controls="false"
        placeholder="留空为随机"
        class="!w-full"
      />
    </ElFormItem>
  </template>
</template>
