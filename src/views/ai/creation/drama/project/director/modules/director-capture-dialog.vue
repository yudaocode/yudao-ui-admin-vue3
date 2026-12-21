<!-- AI 短剧 3D 导演：从参考视频提取动作。本地视频或项目已有视频 → 浏览器内 MediaPipe 识别姿态 → 可编辑的白模关键帧；不使用摄像头、麦克风，视频不上传 -->
<script setup lang="ts">
import type { UploadFile } from 'element-plus'

import type { AiDramaProjectDetailRespVO } from '@/api/ai/creation/drama/project'

import type { DirectorDocument } from '../director'

import { captureVideo } from '../director-capture'

defineOptions({ name: 'AiDramaDirectorCaptureDialog' })

const props = defineProps<{ detail: AiDramaProjectDetailRespVO }>()
const emit = defineEmits<{ import: [document: DirectorDocument] }>()
const message = useMessage()

const MAX_FILE_SIZE = 200 * 1024 * 1024

const dialogVisible = ref(false)
const sourceType = ref<'local' | 'project'>('local')
const source = ref('')
const fileName = ref('')
const projectVideoUrl = ref<string>()
const start = ref(0)
const end = ref(60)
const running = ref(false)
const progress = ref(0)
const result = ref<Awaited<ReturnType<typeof captureVideo>>>()
let controller: AbortController | undefined
let blobUrl = ''

const projectVideos = computed(() => [
  ...(props.detail.motionReferences || []).map((item) => ({
    url: item.fileUrl,
    label: `动作参考 · ${item.name}`
  })),
  ...props.detail.storyboards
    .filter((item) => item.videoUrl)
    .map((item) => ({ url: item.videoUrl!, label: `镜头 #${item.sceneNo} ${item.title || ''}` }))
]) // 项目中已有的视频：动作参考、已完成的镜头视频

/** 释放本地视频的临时地址 */
function release() {
  if (blobUrl) {
    URL.revokeObjectURL(blobUrl)
  }
  blobUrl = ''
}

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  result.value = undefined
  progress.value = 0
}

/** 选择本地视频 */
function handleFileChange(file: UploadFile) {
  if (!file.raw) {
    return
  }
  if (file.raw.size > MAX_FILE_SIZE) {
    message.warning('视频不能超过 200MB')
    return
  }
  release()
  blobUrl = URL.createObjectURL(file.raw)
  source.value = blobUrl
  fileName.value = file.name
  result.value = undefined
}

/** 选择项目视频 */
function handleProjectVideoChange(url: string) {
  release()
  source.value = url
  result.value = undefined
}

/** 解析视频动作 */
async function handleCapture() {
  running.value = true
  progress.value = 0
  result.value = undefined
  controller = new AbortController()
  try {
    result.value = await captureVideo(
      source.value,
      start.value,
      end.value,
      (value) => (progress.value = value),
      controller.signal
    )
  } catch (e) {
    message.error(e instanceof Error ? e.message : '动作解析失败')
  } finally {
    running.value = false
  }
}

/** 导入解析结果 */
function handleApply() {
  emit('import', result.value!.document)
  dialogVisible.value = false
}

/** 关闭弹窗：取消进行中的解析 */
function handleClose(done?: () => void) {
  controller?.abort()
  dialogVisible.value = false
  done?.()
}

/** 卸载 */
onBeforeUnmount(() => {
  controller?.abort()
  release()
})

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog
    v-model="dialogVisible"
    title="从参考视频提取动作"
    width="640px"
    :before-close="handleClose"
  >
    <ElAlert
      type="info"
      :closable="false"
      class="mb-12px"
      title="选择单人视频，在浏览器中识别关节动作，生成可编辑的白模关键帧。遮挡、转身和近景中看不到的肢体需手动修正。"
    />
    <ElForm label-width="90px">
      <ElFormItem label="视频来源">
        <ElRadioGroup v-model="sourceType" :disabled="running">
          <ElRadioButton value="local">本地视频</ElRadioButton>
          <ElRadioButton value="project">项目中的视频</ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem v-if="sourceType === 'local'" label="本地视频">
        <ElUpload
          :auto-upload="false"
          :show-file-list="false"
          accept="video/*"
          :disabled="running"
          :on-change="handleFileChange"
        >
          <ElButton :disabled="running">选择视频</ElButton>
        </ElUpload>
        <span class="ml-8px truncate text-12px text-[var(--el-text-color-secondary)]">
          {{ fileName || '不超过 200MB，只在本机读取' }}
        </span>
      </ElFormItem>
      <ElFormItem v-else label="项目视频">
        <ElSelect
          v-model="projectVideoUrl"
          placeholder="动作参考或已完成的镜头视频"
          filterable
          class="!w-full"
          :disabled="running"
          @change="handleProjectVideoChange"
        >
          <ElOption
            v-for="item in projectVideos"
            :key="item.url"
            :label="item.label"
            :value="item.url"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="source" label="预览">
        <video
          :src="source"
          controls
          preload="metadata"
          class="max-h-220px w-full rounded-4px bg-black"
          :crossorigin="sourceType === 'project' ? 'anonymous' : undefined"
        ></video>
      </ElFormItem>
      <ElFormItem label="区间（秒）">
        <ElInputNumber
          v-model="start"
          :min="0"
          :step="0.1"
          :precision="1"
          controls-position="right"
          :disabled="running"
        />
        <span class="mx-8px">至</span>
        <ElInputNumber
          v-model="end"
          :min="2"
          :max="600"
          :step="0.1"
          :precision="1"
          controls-position="right"
          :disabled="running"
        />
        <div class="w-full text-12px text-[var(--el-text-color-secondary)]">
          2~60 秒，每秒采样 12 次，输出 24 fps；应用会替换当前导演工程，未保存的修改先下载备份
        </div>
      </ElFormItem>
      <ElFormItem v-if="running" label="进度">
        <ElProgress :percentage="Math.round(progress * 100)" class="flex-1" />
        <ElButton link class="ml-8px" @click="controller?.abort()">取消</ElButton>
      </ElFormItem>
      <ElFormItem v-if="result" label="结果">
        <span class="text-13px">
          已识别 {{ result.detected }} / {{ result.samples }} 次采样；{{ result.document.duration }}
          秒，
          {{ result.document.objects[0]?.keys.length }}
          个可编辑关键帧。应用后请检查脚底、转体与遮挡部位
        </span>
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="handleClose()">取 消</ElButton>
      <ElButton :disabled="!source || running" :loading="running" @click="handleCapture">
        解析动作
      </ElButton>
      <ElButton type="primary" :disabled="!result || running" @click="handleApply">
        应用为导演工程
      </ElButton>
    </template>
  </Dialog>
</template>
