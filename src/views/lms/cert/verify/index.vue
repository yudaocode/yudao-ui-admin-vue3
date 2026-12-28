<!-- 证书验真公开页，无需登录 -->
<script lang="ts" setup>
import type { LmsCertificateVerifyRespVO } from '@/api/lms/cert/certificate'

import { verifyCertificate } from '@/api/lms/cert/certificate'
import { LmsCertificateStatus } from '@/utils/constants'
import { formatDate } from '@/utils/date'

defineOptions({ name: 'LmsCertificateVerify' })

// TODO @AI：应该有字典的吧。。。。
// TODO @AI：如果没有字典，是不是应该 constants 里枚举噢。就是自己页面的，模块里的 constants 里；
const STATUS_MAP: Record<number, { icon: 'error' | 'success' | 'warning'; title: string }> = {
  [LmsCertificateStatus.VALID]: { icon: 'success', title: '证书有效' },
  [LmsCertificateStatus.EXPIRING]: { icon: 'success', title: '证书有效，即将到期' },
  [LmsCertificateStatus.EXPIRED]: { icon: 'warning', title: '证书已过期' },
  [LmsCertificateStatus.REVOKED]: { icon: 'error', title: '证书已撤销' }
} // 未登录时不加载字典，状态文案在页面内维护

const route = useRoute()

const loading = ref(true)
const certificate = ref<LmsCertificateVerifyRespVO>()
const verifyCode = computed(() => String(route.params.verifyCode ?? ''))
const status = computed(() =>
  certificate.value ? STATUS_MAP[certificate.value.status] : undefined
)

/** 查询证书；验真码不存在或请求过于频繁时，由请求层提示原因 */
async function getCertificate() {
  loading.value = true
  certificate.value = undefined
  try {
    certificate.value = await verifyCertificate(verifyCode.value)
  } catch (error) {
    console.error(error)
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(getCertificate)
</script>

<template>
  <div class="flex min-h-screen items-center justify-center bg-[var(--el-fill-color-light)] p-16px">
    <ElCard v-loading="loading" class="w-520px max-w-full" data-testid="lms-verify-card">
      <template #header><span class="font-bold">培训证书验真</span></template>
      <div class="min-h-160px" data-testid="lms-verify-status">
        <ElResult v-if="status" :icon="status.icon" :title="status.title" />
        <ElResult v-else-if="!loading" icon="error" title="未查询到该证书">
          <template #sub-title>请核对验真码是否正确，或稍后重试</template>
          <template #extra><ElButton @click="getCertificate">重新查询</ElButton></template>
        </ElResult>
      </div>
      <ElDescriptions v-if="certificate" :column="1" border>
        <ElDescriptionsItem label="证书名称">{{ certificate.certificateTitle }}</ElDescriptionsItem>
        <ElDescriptionsItem label="持证人">{{ certificate.userName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="培训内容">{{ certificate.sourceTitle }}</ElDescriptionsItem>
        <ElDescriptionsItem label="颁发机构">{{ certificate.issuerName }}</ElDescriptionsItem>
        <ElDescriptionsItem label="发证日期">
          {{ formatDate(certificate.issueTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="有效期至">
          {{ formatDate(certificate.expireTime, 'YYYY-MM-DD', '永久有效') }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="验真码">
          <span class="break-all">{{ verifyCode }}</span>
        </ElDescriptionsItem>
      </ElDescriptions>
    </ElCard>
  </div>
</template>
