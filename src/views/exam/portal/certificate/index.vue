<!-- 我的证书：底图叠加文字预览，下载时才生成 PDF -->
<script lang="ts" setup>
import type { ExamCertificateRespVO } from '@/api/exam/certificate/record'

import { useClipboard } from '@vueuse/core'
import dayjs from 'dayjs'

import { downloadMyCertificatePdf, getMyCertificateList } from '@/api/exam/portal/certificate'
import { ExamCertificateStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'
import download from '@/utils/download'
import { ExamCertificateDetail, ExamCertificateView } from '@/views/exam/certificate/components'

defineOptions({ name: 'ExamPortalCertificate' })

const EXPIRING_DAYS = 30 // 剩余天数不超过该值时，提示即将到期

const message = useMessage()
const { copy, isSupported } = useClipboard({ legacy: true })

const loading = ref(true)
const downloadingId = ref(0) // 正在下载的证书编号
const list = ref<ExamCertificateRespVO[]>([])
const detailRef = ref<InstanceType<typeof ExamCertificateDetail>>()

/** 证书的状态徽标 */
function getBadge(item: ExamCertificateRespVO) {
  if (item.status === ExamCertificateStatusEnum.REVOKED) {
    return {
      label: '已吊销',
      type: 'danger' as const
    }
  }
  if (!item.expireTime) {
    return {
      label: '长期有效',
      type: 'success' as const
    }
  }
  const days = dayjs(item.expireTime).startOf('day').diff(dayjs().startOf('day'), 'day')
  if (dayjs(item.expireTime).isBefore(dayjs())) {
    return {
      label: '已过期',
      type: 'info' as const
    }
  }
  if (days <= EXPIRING_DAYS) {
    return {
      label: days === 0 ? '今天到期' : `${days} 天后到期`,
      type: 'warning' as const
    }
  }
  return {
    label: '有效',
    type: 'success' as const
  }
}

/** 下载 PDF */
async function handleDownload(item: ExamCertificateRespVO) {
  downloadingId.value = item.id
  try {
    const data = await downloadMyCertificatePdf(item.id)
    download.pdf(data, `${item.userName}_${item.certificateNo}.pdf`)
  } finally {
    downloadingId.value = 0
  }
}

/** 复制编号 */
async function handleCopy(certificateNo: string) {
  if (!isSupported.value) {
    message.warning('浏览器不支持复制')
    return
  }
  await copy(certificateNo)
  message.success('复制成功')
}

/** 初始化 */
onMounted(async () => {
  try {
    list.value = await getMyCertificateList()
  } finally {
    loading.value = false
  }
})
</script>

<template>
  <div v-loading="loading" class="min-h-300px">
    <ElEmpty v-if="!loading && list.length === 0" description="还没有证书，通过考试后自动颁发" />
    <div class="certificate-list">
      <div v-for="item in list" :key="item.id" class="certificate-card">
        <div class="relative cursor-pointer" @click="detailRef?.open(item)">
          <ExamCertificateView
            :background-key="item.templateSnapshot.backgroundKey"
            :class="{ 'opacity-40': item.status === ExamCertificateStatusEnum.REVOKED }"
            :seal-url="item.templateSnapshot.sealUrl"
            :texts="{
              userName: item.userName,
              examName: item.examName,
              score: `成绩：${item.finalScore} 分`,
              organizationName: item.templateSnapshot.organizationName
            }"
          />
          <ElTag :type="getBadge(item).type" class="absolute right-10px top-10px" effect="dark">
            {{ getBadge(item).label }}
          </ElTag>
        </div>
        <div class="p-15px leading-24px">
          <div class="truncate font-bold" :title="item.examName">{{ item.examName }}</div>
          <div>编号：{{ item.certificateNo }}</div>
          <div class="text-[var(--el-text-color-secondary)]">
            颁发于 {{ formatDate(item.issueTime) }}，有效期至
            {{ formatDate(item.expireTime, 'YYYY-MM-DD', '永久') }}
          </div>
          <div
            v-if="item.status === ExamCertificateStatusEnum.REVOKED"
            class="text-[var(--el-color-danger)]"
          >
            {{ formatDateTime(item.revokeTime) }} 吊销：{{ item.revokeReason }}
          </div>
          <div class="mt-10px flex">
            <ElButton
              :disabled="item.status === ExamCertificateStatusEnum.REVOKED"
              :loading="downloadingId === item.id"
              type="primary"
              @click="handleDownload(item)"
            >
              {{ item.status === ExamCertificateStatusEnum.REVOKED ? '不可下载' : '下载 PDF' }}
            </ElButton>
            <ElButton @click="handleCopy(item.certificateNo)">复制编号</ElButton>
          </div>
        </div>
      </div>
    </div>
  </div>

  <!-- 证书弹窗 -->
  <ExamCertificateDetail ref="detailRef" />
  <!-- TODO @AI：下面的要 unocss 掉么？ -->
</template>

<style lang="scss" scoped>
.certificate-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(320px, 1fr));
  gap: 16px;
}

.certificate-card {
  overflow: hidden;
  font-size: 14px;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 8px;
}
</style>
