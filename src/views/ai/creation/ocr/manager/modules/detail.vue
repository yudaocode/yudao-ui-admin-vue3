<!-- AI 文字识别管理：详情弹窗；只查看，不提供重新识别 -->
<script setup lang="ts">
import type { AiOcrRespVO } from '@/api/ai/creation/ocr'

import { getOcr } from '@/api/ai/creation/ocr'
import { DICT_TYPE, AiOcrStatusEnum } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'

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

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="识别详情" width="900px">
    <ElDescriptions v-loading="loading" :column="2" :label-width="120" border>
      <ElDescriptionsItem label="编号">{{ detailData.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="用户">{{ detailData.userNickname }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <template v-if="detailData.status !== undefined">
          {{ detailData.status === AiOcrStatusEnum.SUCCESS ? '识别成功' : '识别失败' }}
        </template>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="平台">
        <DictTag
          v-if="detailData.platform"
          :type="DICT_TYPE.AI_PLATFORM"
          :value="detailData.platform"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模型">
        {{ detailData.modelName || detailData.model }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="耗时">
        {{ formatMsDuration(detailData.duration) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="更新时间">
        {{ formatDateTime(detailData.updateTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="文件名" :span="2">
        {{ detailData.fileName }}
      </ElDescriptionsItem>
      <ElDescriptionsItem
        v-if="detailData.status === AiOcrStatusEnum.FAIL"
        label="失败原因"
        :span="2"
      >
        <span class="text-[var(--el-color-danger)]">{{ detailData.errorMessage }}</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="图片" :span="2">
        <ElImage
          v-if="detailData.imageUrl"
          :src="detailData.imageUrl"
          :preview-src-list="[detailData.imageUrl]"
          preview-teleported
          fit="contain"
          class="max-h-200px max-w-full"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="识别原文" :span="2">
        <div
          v-if="detailData.originalText"
          class="max-h-240px overflow-y-auto whitespace-pre-wrap leading-20px"
        >
          {{ detailData.originalText }}
        </div>
      </ElDescriptionsItem>
    </ElDescriptions>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
