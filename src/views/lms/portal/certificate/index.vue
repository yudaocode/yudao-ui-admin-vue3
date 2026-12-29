<!-- 我的证书页 -->
<script lang="ts" setup>
import type { LmsCertificateRespVO } from '@/api/lms/certificate/record'

import { getMyCertificatePage } from '@/api/lms/portal/certificate'
import { DICT_TYPE } from '@/utils/constants'
import { dateColumnFormatter, formatDate } from '@/utils/date'
import { CertificateCard } from '@/views/lms/certificate/components'

defineOptions({ name: 'LmsPortalCertificate' })

const { resolve } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsCertificateRespVO[]>([])
const queryParams = reactive<PageParam>({ pageNo: 1, pageSize: 10 })
const certificateCardRef = ref<InstanceType<typeof CertificateCard>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMyCertificatePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查看证书 */
function handlePreview(row: LmsCertificateRespVO) {
  certificateCardRef.value?.open(row)
}

/** 获取验真页地址 */
function getVerifyUrl(row: LmsCertificateRespVO) {
  return resolve({ name: 'LmsCertificateVerify', params: { verifyCode: row.verifyCode } }).href
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap data-testid="lms-my-certificate-list" title="我的证书">
    <ElTable v-loading="loading" :data="list" empty-text="暂无证书">
      <ElTableColumn label="证书名称" min-width="140">
        <template #default="{ row }">
          <ElLink type="primary" underline="never" @click="handlePreview(row)">
            {{ row.templateSnapshot?.title }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="培训内容" min-width="180" show-overflow-tooltip>
        <template #default="{ row }">{{ row.courseTitle || row.planTitle }}</template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateColumnFormatter"
        align="center"
        label="发证日期"
        prop="issueTime"
        width="120"
      />
      <ElTableColumn align="center" label="有效期至" width="120">
        <template #default="{ row }">
          {{ formatDate(row.expireTime, 'YYYY-MM-DD', '永久有效') }}
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="状态" width="90">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.LMS_CERTIFICATE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="操作" width="80">
        <template #default="{ row }">
          <ElLink
            :href="getVerifyUrl(row)"
            rel="noopener noreferrer"
            target="_blank"
            type="primary"
            underline="never"
          >
            验真
          </ElLink>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 证书弹窗 -->
  <CertificateCard ref="certificateCardRef" />
</template>
