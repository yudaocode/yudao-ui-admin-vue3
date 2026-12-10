<!-- AI 文字识别管理：详情弹窗；只查看，不提供重新识别 -->
<script setup lang="ts">
import type { AiOcrRespVO } from '@/api/ai1/creation/ocr'

import { getOcr } from '@/api/ai1/creation/ocr'
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { AiOcrStatusEnum } from '@/views/ai1/utils/constants'

defineOptions({ name: 'AiOcrDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<Partial<AiOcrRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = {}
  loading.value = true
  try {
    const data = await getOcr(id)
    // 打开期间被删除时，后端返回空
    if (!data) {
      message.warning('识别记录不存在或已删除')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } finally {
    loading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 识别耗时：毫秒转秒 */
function formatOcrDuration(duration?: number) {
  if (duration === undefined || duration === null) {
    return '-'
  }
  return `${(duration / 1000).toFixed(1)} 秒`
}
</script>

<template>
  <Dialog v-model="dialogVisible" title="识别详情" width="900px">
    <el-descriptions v-loading="loading" :column="2" :label-width="120" border>
      <el-descriptions-item label="编号">{{ detailData.id }}</el-descriptions-item>
      <el-descriptions-item label="用户">{{ detailData.userNickname || '-' }}</el-descriptions-item>
      <el-descriptions-item label="状态">
        <template v-if="detailData.status !== undefined">
          {{ detailData.status === AiOcrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
        </template>
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="平台">
        <DictTag
          v-if="detailData.platform"
          :type="DICT_TYPE.AI_PLATFORM"
          :value="detailData.platform"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="模型">
        {{ detailData.modelName || detailData.model || '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="耗时">
        {{ formatOcrDuration(detailData.duration) }}
      </el-descriptions-item>
      <el-descriptions-item label="创建时间">
        {{ detailData.createTime ? formatDate(detailData.createTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="更新时间">
        {{ detailData.updateTime ? formatDate(detailData.updateTime) : '-' }}
      </el-descriptions-item>
      <el-descriptions-item label="文件名" :span="2">{{
        detailData.fileName || '-'
      }}</el-descriptions-item>
      <el-descriptions-item
        v-if="detailData.status === AiOcrStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage || '-' }}</span>
      </el-descriptions-item>
      <el-descriptions-item label="图片" :span="2">
        <el-image
          v-if="detailData.imageUrl"
          :src="detailData.imageUrl"
          :preview-src-list="[detailData.imageUrl]"
          preview-teleported
          fit="contain"
          class="max-h-200px max-w-full"
        />
        <span v-else>-</span>
      </el-descriptions-item>
      <el-descriptions-item label="识别原文" :span="2">
        <div
          v-if="detailData.originalText"
          class="max-h-240px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.originalText }}
        </div>
        <span v-else>-</span>
      </el-descriptions-item>
    </el-descriptions>
    <template #footer>
      <el-button @click="dialogVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>
