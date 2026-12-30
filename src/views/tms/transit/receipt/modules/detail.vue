<!-- 回单详情弹窗 -->
<script lang="ts" setup>
import type { TmsReceiptRespVO } from '@/api/tms/transit/receipt'

import { FilePreviewDialog } from '@/components/file-preview'
import { getReceipt } from '@/api/tms/transit/receipt'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { formatCount } from '@/utils/number'
import { getImageUrls } from '@/views/tms/utils'

defineOptions({ name: 'TmsReceiptDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsReceiptRespVO>()
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const imageGroups = computed(() => [
  { title: '签收回单', urls: detailData.value?.fileUrls || [] },
  { title: '磅单', urls: detailData.value?.poundFileUrls || [] }
])

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getReceipt(id)
    if (!data) {
      message.error('回单不存在')
      dialogVisible.value = false
      return
    }
    detailData.value = data
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    loading.value = false
  }
}

/** 预览 PDF 文件 */
function handlePreview(url: string) {
  filePreviewRef.value?.open({ url, fileName: getFileNameFromUrl(url), downloadable: true })
}

/** 供父组件打开回单详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="860px" title="回单详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.orderNo }}</span>
          <DictTag :type="DICT_TYPE.TMS_RECEIPT_STATUS" :value="detailData.status" />
          <ElTag :type="detailData.billed ? 'info' : 'success'">
            {{ detailData.billed ? '费用已入账' : '费用未入账' }}
          </ElTag>
        </div>
        <ElDescriptions :column="2" border title="签收与磅重">
          <ElDescriptionsItem label="派车单号">{{ detailData.tripNo }}</ElDescriptionsItem>
          <ElDescriptionsItem label="货主">{{ detailData.customerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="司机">
            {{ `${detailData.driverName || ''} ${detailData.vehicleNo || ''}` }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="业务模式">
            <DictTag :type="DICT_TYPE.TMS_TRANSPORT_MODE" :value="detailData.transportMode ?? ''" />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="签收时间">
            {{ formatDateTime(detailData.signTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="签收人">{{ detailData.signerName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="装货净重(吨)">
            {{ formatCount(detailData.loadWeight) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="实收净重(吨)">
            {{ formatCount(detailData.receiveWeight) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="磅差(吨)">
            {{ formatCount(detailData.diffWeight) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="备注">{{ detailData.remark }}</ElDescriptionsItem>
        </ElDescriptions>
        <ElDescriptions :column="2" border class="mt-16px" title="审核">
          <ElDescriptionsItem label="审核人">{{ detailData.auditUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="审核时间">
            {{ formatDateTime(detailData.auditTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="审核意见" :span="2">
            {{ detailData.auditRemark }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <div v-for="group in imageGroups" :key="group.title" class="mt-16px">
          <div class="mb-8px font-bold">{{ group.title }}（{{ group.urls.length }}）</div>
          <span v-if="group.urls.length === 0" class="text-gray-500">未上传</span>
          <div class="flex flex-wrap items-center gap-8px">
            <ElImage
              v-for="(url, index) in getImageUrls(group.urls)"
              :key="url"
              :initial-index="index"
              :preview-src-list="getImageUrls(group.urls)"
              :src="url"
              class="h-120px w-120px"
              fit="cover"
              preview-teleported
            />
            <ElLink
              v-for="url in group.urls.filter((item) => isPdf(item))"
              :key="url"
              type="primary"
              @click="handlePreview(url)"
            >
              {{ getFileNameFromUrl(url) }}
            </ElLink>
          </div>
        </div>
      </template>
    </div>
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="filePreviewRef" append-to-body />
  </Dialog>
</template>
