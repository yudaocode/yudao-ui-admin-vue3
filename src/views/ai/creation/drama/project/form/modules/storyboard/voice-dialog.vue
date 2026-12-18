<!-- AI 短剧：镜头声音；发言角色可手动指定，预览生成视频时带上的样音、参考音频 -->
<script setup lang="ts">
import type { AiDramaProjectDetailRespVO } from '@/api/ai/creation/drama/project'
import type {
  AiDramaStoryboardRespVO,
  AiDramaStoryboardVoiceRespVO
} from '@/api/ai/creation/drama/storyboard'

import {
  getDramaStoryboardVoice,
  updateDramaStoryboardSpeakers
} from '@/api/ai/creation/drama/storyboard'

defineOptions({ name: 'AiDramaVoiceDialog' })

defineProps<{ detail: AiDramaProjectDetailRespVO }>()
const emit = defineEmits<{ success: [] }>()
const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const saving = ref(false)
const storyboard = ref<AiDramaStoryboardRespVO>()
const voice = ref<AiDramaStoryboardVoiceRespVO>()
const speakerIds = ref<number[]>([])

/** 加载镜头声音 */
async function loadVoice() {
  loading.value = true
  try {
    voice.value = await getDramaStoryboardVoice(storyboard.value!.id)
    speakerIds.value = voice.value.explicit
      ? voice.value.speakers.map((item) => item.characterId)
      : []
  } finally {
    loading.value = false
  }
}

/** 打开弹窗 */
async function open(row: AiDramaStoryboardRespVO) {
  storyboard.value = row
  voice.value = undefined
  dialogVisible.value = true
  await loadVoice()
}

/** 保存发言角色 */
async function save(characterIds?: number[]) {
  saving.value = true
  try {
    await updateDramaStoryboardSpeakers({ id: storyboard.value!.id, characterIds })
    message.success('已保存')
    emit('success')
    await loadVoice()
  } finally {
    saving.value = false
  }
}

/** 保存：未选择角色时按自动识别 */
function handleSave() {
  return save(speakerIds.value.length ? speakerIds.value : undefined)
}

/** 恢复自动识别 */
function handleAuto() {
  speakerIds.value = []
  save(undefined)
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`镜头声音 · #${storyboard?.sceneNo ?? ''}`" width="720px">
    <div v-loading="loading">
      <el-form label-width="100px">
        <el-form-item label="发言角色">
          <el-select
            v-model="speakerIds"
            multiple
            :multiple-limit="10"
            placeholder="为空时按台词自动识别"
            class="!w-full"
          >
            <el-option
              v-for="item in detail.characters"
              :key="item.id"
              :label="item.name"
              :value="item.id"
            />
          </el-select>
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            {{
              voice?.explicit ? '当前为手动指定' : '当前按台词自动识别'
            }}；按顺序对应参考音频的编号
          </div>
        </el-form-item>
      </el-form>
      <el-divider content-position="left">生成视频时使用</el-divider>
      <el-empty
        v-if="!voice?.speakers.length && !voice?.referenceAudios.length"
        description="没有发言角色和参考音频"
        :image-size="60"
      />
      <div v-for="item in voice?.speakers || []" :key="item.characterId" class="mb-8px">
        <span class="font-500">{{ item.name }}</span>
        <span class="ml-8px text-12px text-[var(--el-text-color-secondary)]">
          {{ item.voiceDescription || '未设置声音描述' }}
        </span>
        <el-tag v-if="!item.sampleAudioUrl" size="small" type="warning" class="ml-8px">
          未选用样音
        </el-tag>
      </div>
      <div
        v-for="item in voice?.referenceAudios || []"
        :key="item.url"
        class="mb-8px flex items-center gap-8px"
      >
        <span class="w-220px text-12px">{{ item.description }}</span>
        <audio :src="item.url" controls preload="none" class="h-32px flex-1"></audio>
      </div>
      <div class="text-12px leading-18px text-[var(--el-text-color-secondary)]">
        声音描述作为文字写入视频提示词（当前语音合成只支持选择音色，不支持按描述设计音色）；
        参考音频只在不使用起始帧、且视频模型支持参考生视频时提交，模型不支持时自动去掉
      </div>
    </div>
    <template #footer>
      <el-button @click="handleAuto">恢复自动识别</el-button>
      <el-button type="primary" :loading="saving" @click="handleSave">保 存</el-button>
    </template>
  </Dialog>
</template>
