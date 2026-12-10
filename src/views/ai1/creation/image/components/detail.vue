<!-- AI 绘图：作品详情（我的作品：主人视角；公开画廊：公开视角；管理后台：管理员视角） -->
<script setup lang="ts">
import type { AiImageRespVO } from '@/api/ai1/creation/image'

import { getImage, getImageMarketDetail, getImageMy } from '@/api/ai1/creation/image'
import { DICT_TYPE } from '@/utils/dict'
import { formatDate } from '@/utils/formatTime'
import { AiImageStatusEnum } from '@/views/ai1/utils/constants'

import { AiImageInputRoleLabels, AiImageModeEnum, AiImagePlatformEnum } from '../constants'

defineOptions({ name: 'AiImageDetail' })

const dialogVisible = ref(false)
const loading = ref(false)
const scope = ref('mine') // 详情的来源：mine - 我的作品；public - 公开画廊；admin - 作品管理
const detailData = ref<AiImageRespVO>()

const title = computed(() =>
  scope.value === 'public' ? '作品详情' : `作品详情 #${detailData.value?.id ?? ''}`
)

const inputImages = computed(() => detailData.value?.inputImages || [])

const sizeText = computed(() => {
  const image = detailData.value
  if (!image) {
    return '-'
  }
  if (image.mode !== AiImageModeEnum.DRAW) {
    return (
      image.midjourneyOptions?.aspectRatio ||
      (image.width && image.height ? `${image.width}:${image.height}` : '-')
    )
  }
  if (image.seedreamOptions) {
    return image.seedreamOptions.resultSize || image.seedreamOptions.size || '-'
  }
  return image.width && image.height ? `${image.width}x${image.height}` : '-'
}) // 尺寸：MJ 记录的宽高为比例；宽高为 0 表示未知

const PARAM_LABELS: Record<string, string> = {
  // 通用模型
  quality: '画质',
  aspectRatio: '比例',
  seed: '随机种子',
  steps: '推理步数',
  cfgScale: '引导系数',
  sampler: '采样方法',
  stylePreset: '风格预设',
  clipGuidancePreset: 'CLIP 引导',
  // Midjourney
  version: '版本',
  stylize: '风格化 --s',
  chaos: '创意度 --c',
  tile: '平铺 --tile',
  raw: 'RAW --raw',
  hd: 'HD --hd',
  imageWeight: '图片权重 --iw',
  characterWeight: '角色权重 --cw',
  styleWeight: '风格权重 --sw',
  styleVersion: '风格版本 --sv',
  dimensions: '融图尺寸',
  actionLabel: '按钮动作',
  providerStatus: '中转状态',
  modalProtocol: '局部重绘协议',
  // Seedream
  size: '尺寸档位',
  optimizePromptMode: '提示词优化',
  watermark: '水印',
  resultSize: '结果尺寸',
  errorCode: '错误码'
} // 参数：三类 Options 中有值的字段
const HIDDEN_PARAMS = ['finalPrompt', 'buttons', 'customId', 'usage']
const params = computed(() => {
  const image = detailData.value
  if (!image) {
    return []
  }
  const result: { label: string; value: string }[] = []
  const append = (options?: Record<string, any>) => {
    Object.entries(options || {}).forEach(([key, value]) => {
      if (value === null || value === undefined || value === '' || HIDDEN_PARAMS.includes(key)) {
        return
      }
      if (scope.value === 'public' && (key === 'providerStatus' || key === 'errorCode')) {
        return
      }
      result.push({
        label: PARAM_LABELS[key] || key,
        value: typeof value === 'object' ? JSON.stringify(value) : String(value)
      })
    })
  }
  append(image.options)
  append(image.midjourneyOptions)
  append(image.seedreamOptions)
  return result
})

/** 打开作品详情 */
async function open(id: number, detailScope = 'mine') {
  dialogVisible.value = true
  scope.value = detailScope
  detailData.value = undefined
  loading.value = true
  try {
    let result: AiImageRespVO | null
    if (detailScope === 'public') {
      result = await getImageMarketDetail(id)
    } else if (detailScope === 'admin') {
      result = await getImage(id)
    } else {
      result = await getImageMy(id)
    }
    detailData.value = result ?? undefined
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="960px">
    <div v-loading="loading" class="min-h-320px flex gap-20px">
      <!-- 左：图片 -->
      <div class="w-360px flex-shrink-0">
        <div
          class="h-360px flex items-center justify-center overflow-hidden rounded-8px bg-[var(--el-fill-color-light)]"
        >
          <el-image
            v-if="detailData?.picUrl && detailData.status === AiImageStatusEnum.SUCCESS"
            :src="detailData.picUrl"
            :preview-src-list="[detailData.picUrl]"
            preview-teleported
            fit="contain"
            class="h-full w-full"
          />
          <span v-else class="text-12px text-[var(--el-text-color-secondary)]">
            {{ detailData?.status === AiImageStatusEnum.IN_PROGRESS ? '生成中' : '暂无图片' }}
          </span>
        </div>
        <!-- 输入图片：按角色 -->
        <div v-if="inputImages.length > 0" class="mt-12px">
          <div class="mb-6px text-13px font-bold">输入图片</div>
          <div class="flex flex-wrap gap-8px">
            <div v-for="(item, index) in inputImages" :key="index" class="w-80px text-center">
              <el-image
                :src="item.url"
                :preview-src-list="inputImages.map((input) => input.url)"
                :initial-index="index"
                preview-teleported
                fit="cover"
                class="h-80px w-80px rounded-6px"
              />
              <div class="text-12px text-[var(--el-text-color-secondary)]">
                {{ AiImageInputRoleLabels[item.role] || item.role }}
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 右：信息 -->
      <div v-if="detailData" class="min-w-0 flex-1">
        <el-descriptions :column="2" size="small" border>
          <el-descriptions-item label="类型">
            <el-tag v-if="detailData.platform === AiImagePlatformEnum.BYTEDANCE" size="small">
              Seedream
            </el-tag>
            <DictTag v-else :type="DICT_TYPE.AI_IMAGE_MODE" :value="detailData.mode" />
          </el-descriptions-item>
          <el-descriptions-item label="状态">
            <DictTag :type="DICT_TYPE.AI_IMAGE_STATUS" :value="detailData.status" />
            <span v-if="detailData.status === AiImageStatusEnum.IN_PROGRESS" class="ml-4px">
              {{ detailData.progress || 0 }}%
            </span>
          </el-descriptions-item>
          <el-descriptions-item label="平台">
            <DictTag :type="DICT_TYPE.AI_PLATFORM" :value="detailData.platform" />
          </el-descriptions-item>
          <el-descriptions-item label="模型">{{ detailData.model }}</el-descriptions-item>
          <el-descriptions-item label="尺寸">{{ sizeText }}</el-descriptions-item>
          <el-descriptions-item v-if="scope === 'admin'" label="公开">
            {{ detailData.publicStatus ? '已公开' : '未公开' }}
          </el-descriptions-item>
          <el-descriptions-item label="提交时间">
            {{ formatDate(detailData.createTime) }}
          </el-descriptions-item>
          <el-descriptions-item label="完成时间">
            {{ detailData.finishTime ? formatDate(detailData.finishTime) : '-' }}
          </el-descriptions-item>
          <template v-if="scope !== 'public'">
            <el-descriptions-item v-if="scope === 'admin'" label="用户编号">
              {{ detailData.userId }}
            </el-descriptions-item>
            <el-descriptions-item v-if="scope === 'admin'" label="供应商编号">
              {{ detailData.providerId ?? '-' }}
            </el-descriptions-item>
            <el-descriptions-item label="上游任务号" :span="2">
              <span class="break-all">{{ detailData.taskId || '-' }}</span>
            </el-descriptions-item>
          </template>
        </el-descriptions>

        <!-- 提示词：三段 -->
        <div class="mt-16px text-13px font-bold">提示词</div>
        <el-descriptions :column="1" size="small" border class="mt-6px">
          <el-descriptions-item label="画面描述">
            <div class="whitespace-pre-wrap break-all">{{ detailData.prompt || '-' }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.negativePrompt" label="不希望出现">
            <div class="whitespace-pre-wrap break-all">{{ detailData.negativePrompt }}</div>
          </el-descriptions-item>
          <el-descriptions-item v-if="detailData.midjourneyOptions?.finalPrompt" label="最终提示词">
            <div class="whitespace-pre-wrap break-all">
              {{ detailData.midjourneyOptions.finalPrompt }}
            </div>
          </el-descriptions-item>
        </el-descriptions>

        <!-- 参数 -->
        <template v-if="params.length > 0">
          <div class="mt-16px text-13px font-bold">参数</div>
          <el-descriptions :column="2" size="small" border class="mt-6px">
            <el-descriptions-item v-for="item in params" :key="item.label" :label="item.label">
              <span class="break-all">{{ item.value }}</span>
            </el-descriptions-item>
          </el-descriptions>
        </template>

        <!-- 失败原因：公开视角不展示 -->
        <el-alert
          v-if="scope !== 'public' && detailData.errorMessage"
          :title="detailData.errorMessage"
          type="error"
          :closable="false"
          class="mt-16px"
        />

        <!-- 来源、派生 -->
        <template v-if="scope !== 'public' && (detailData.parentId || detailData.children?.length)">
          <div class="mt-16px text-13px font-bold">来源与派生</div>
          <div class="mt-6px flex flex-col gap-6px text-13px">
            <div v-if="detailData.parentId">
              来源作品：
              <el-button link type="primary" @click="open(detailData.parentId, scope)">
                #{{ detailData.parentId }}
              </el-button>
            </div>
            <div
              v-for="child in detailData.children"
              :key="child.id"
              class="flex items-center gap-8px"
            >
              <span>派生作品：</span>
              <el-button link type="primary" @click="open(child.id, scope)"
                >#{{ child.id }}</el-button
              >
              <DictTag :type="DICT_TYPE.AI_IMAGE_MODE" :value="child.mode" />
              <span class="text-[var(--el-text-color-secondary)]">
                {{ child.midjourneyOptions?.actionLabel }}
              </span>
              <DictTag :type="DICT_TYPE.AI_IMAGE_STATUS" :value="child.status" />
            </div>
          </div>
        </template>
      </div>
    </div>
  </Dialog>
</template>
