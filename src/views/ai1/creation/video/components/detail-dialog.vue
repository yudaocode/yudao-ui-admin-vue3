<!-- AI 视频：作品详情；创作页与视频生成管理共用 -->
<script setup lang="ts">
import type { AiVideoRespVO } from '@/api/ai1/creation/video'

import { getVideo, getVideoDetail } from '@/api/ai1/creation/video'
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { AiVideoStatusEnum } from '@/views/ai1/utils/constants'
import { formatVideoOptions } from '@/views/ai1/utils/format'
import { VIDEO_MODE_LABELS, VIDEO_ROLE_LABELS } from '@/views/ai1/utils/video'

defineOptions({ name: 'AiVideoDetailDialog' })

const emit = defineEmits<{ same: [item: AiVideoRespVO] }>()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<AiVideoRespVO | null>()
const scope = ref('mine') // 详情的来源：mine - 创作页（我的、公开作品）；admin - 视频生成管理
const title = computed(() => (scope.value === 'admin' ? '视频详情' : '作品详情'))

/** 打开详情：重新查询；创作页本人可见输入文件，视频生成管理额外展示用户、密钥与服务商任务 */
async function open(id: number, detailScope = 'mine') {
  dialogVisible.value = true
  scope.value = detailScope
  detailData.value = undefined
  loading.value = true
  try {
    detailData.value = detailScope === 'admin' ? await getVideo(id) : await getVideoDetail(id)
  } finally {
    loading.value = false
  }
}
defineExpose({ open })

function handleDownload() {
  window.open(detailData.value!.videoUrl, '_blank')
}

function handleSame() {
  emit('same', detailData.value!)
  dialogVisible.value = false
}
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="720px">
    <div v-loading="loading">
      <template v-if="detailData">
        <video
          v-if="detailData.status === AiVideoStatusEnum.SUCCESS && detailData.videoUrl"
          :src="detailData.videoUrl"
          :poster="detailData.coverUrl"
          controls
          class="mb-12px max-h-400px w-full rounded-6px bg-black"
        ></video>
        <el-descriptions :column="2" border>
          <template v-if="scope === 'admin'">
            <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
            <el-descriptions-item label="用户">
              {{ detailData.userNickname || detailData.userId }}
            </el-descriptions-item>
          </template>
          <el-descriptions-item label="创作类型">
            <DictTag :type="DICT_TYPE.AI_VIDEO_TYPE" :value="detailData.type" />
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <DictTag :type="DICT_TYPE.AI_VIDEO_STATUS" :value="detailData.status" />
          </el-descriptions-item>
          <el-descriptions-item label="服务商">
            <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
          </el-descriptions-item>
          <el-descriptions-item label="模型">{{ detailData.model }}</el-descriptions-item>
          <el-descriptions-item v-if="detailData.mode" label="生成方式">
            {{ VIDEO_MODE_LABELS[detailData.mode] || detailData.mode }}
          </el-descriptions-item>
          <el-descriptions-item v-if="scope !== 'admin'" label="作者">
            {{ detailData.userNickname || '-' }}
          </el-descriptions-item>
          <template v-if="scope === 'admin'">
            <el-descriptions-item label="模型供应商">
              {{ detailData.providerName || detailData.providerId || '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="服务商任务" :span="2">
              <span class="break-all">{{ detailData.taskId || '-' }}</span>
            </el-descriptions-item>
          </template>
          <el-descriptions-item label="提示词" :span="2">
            <span class="whitespace-pre-wrap break-all">{{ detailData.prompt || '-' }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="参数" :span="2">
            <span class="break-all">{{ formatVideoOptions(detailData) }}</span>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.inputUrls" label="输入文件" :span="2">
            <div v-for="(urls, role) in detailData.inputUrls" :key="role" class="leading-22px">
              <span class="text-[var(--el-text-color-secondary)]">
                {{ VIDEO_ROLE_LABELS[role] || role }}：
              </span>
              <el-link
                v-for="(url, index) in urls"
                :key="index"
                :href="url"
                target="_blank"
                type="primary"
                class="mr-8px"
              >
                查看{{ urls.length > 1 ? index + 1 : '' }}
              </el-link>
            </div>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.errorMessage" label="失败原因" :span="2">
            <span class="break-all text-[var(--el-color-danger)]">{{
              detailData.errorMessage
            }}</span>
          </el-descriptions-item>
          <el-descriptions-item label="创建时间">
            {{ formatDate(detailData.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ detailData.finishTime ? formatDate(detailData.finishTime) : '-' }}
          </el-descriptions-item>
        </el-descriptions>
      </template>
      <el-empty v-else-if="!loading" description="视频不存在" />
    </div>
    <template v-if="scope !== 'admin'" #footer>
      <el-button v-if="detailData?.videoUrl" @click="handleDownload">下载</el-button>
      <el-button type="primary" :disabled="!detailData" @click="handleSame">做同款</el-button>
    </template>
  </Dialog>
</template>
