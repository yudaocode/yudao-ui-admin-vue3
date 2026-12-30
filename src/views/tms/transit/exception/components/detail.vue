<!-- 异常理赔详情弹窗 -->
<script lang="ts" setup>
import type { TmsExceptionRespVO } from '@/api/tms/transit/exception'

import { FilePreviewDialog } from '@/components/file-preview'
import { getException } from '@/api/tms/transit/exception'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { formatFenToYuan } from '@/utils/number'
import { checkPermi } from '@/utils/permission'
import { getImageUrls } from '@/views/tms/utils'

defineOptions({ name: 'TmsExceptionDetail' })

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const detailData = ref<TmsExceptionRespVO>()
const feeVisible = checkPermi(['tms:fee:query']) // 是否可见费用
const imageUrls = computed(() => getImageUrls(detailData.value?.fileUrls || []))
const pdfUrls = computed(() => (detailData.value?.fileUrls || []).filter((url) => isPdf(url)))
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailData.value = undefined
  loading.value = true
  try {
    const data = await getException(id)
    if (!data) {
      message.error('异常单不存在')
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

/** 供父组件打开异常详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" width="860px" title="异常详情">
    <div v-loading="loading" class="min-h-200px">
      <template v-if="detailData">
        <div class="mb-12px flex items-center gap-8px">
          <span class="text-18px font-bold">{{ detailData.no }}</span>
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="detailData.type" />
          <DictTag :type="DICT_TYPE.TMS_EXCEPTION_STATUS" :value="detailData.status" />
        </div>
        <ElDescriptions :column="2" border title="异常事实">
          <ElDescriptionsItem label="订单号">
            {{ detailData.orderNo || '未定位到订单' }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="派车单号">{{ detailData.tripNo }}</ElDescriptionsItem>
          <ElDescriptionsItem label="发生时间">
            {{ formatDateTime(detailData.occurTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="上报来源">
            <DictTag
              :type="DICT_TYPE.TMS_EXCEPTION_REPORT_SOURCE"
              :value="detailData.reportSource"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="上报人">{{ detailData.reporterName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="上报时间">
            {{ formatDateTime(detailData.createTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="异常描述" :span="2">
            {{ detailData.description }}
          </ElDescriptionsItem>
          <ElDescriptionsItem :span="2" label="现场照片">
            <div v-if="detailData.fileUrls?.length" class="flex flex-wrap items-center gap-8px">
              <ElImage
                v-for="(url, index) in imageUrls"
                :key="url"
                :initial-index="index"
                :preview-src-list="imageUrls"
                :src="url"
                class="h-120px w-120px"
                fit="cover"
                preview-teleported
              />
              <ElLink v-for="url in pdfUrls" :key="url" type="primary" @click="handlePreview(url)">
                {{ getFileNameFromUrl(url) }}
              </ElLink>
            </div>
            <span v-else>未上传</span>
          </ElDescriptionsItem>
        </ElDescriptions>
        <ElDescriptions :column="2" border class="mt-16px" title="审核定责">
          <ElDescriptionsItem label="责任方类型">
            <DictTag
              :type="DICT_TYPE.TMS_EXCEPTION_LIABLE_TYPE"
              :value="detailData.liableType ?? ''"
            />
          </ElDescriptionsItem>
          <ElDescriptionsItem label="责任方">{{ detailData.liableName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="审核人">{{ detailData.auditUserName }}</ElDescriptionsItem>
          <ElDescriptionsItem label="审核时间">
            {{ formatDateTime(detailData.auditTime) }}
          </ElDescriptionsItem>
          <ElDescriptionsItem label="审核意见" :span="2">
            {{ detailData.auditRemark }}
          </ElDescriptionsItem>
        </ElDescriptions>
        <template v-if="feeVisible">
          <div class="mb-8px mt-16px font-bold">联动费用</div>
          <ElTable :data="detailData.fees || []" border empty-text="未生成费用">
            <ElTableColumn align="center" label="方向" prop="direction" width="90">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_FEE_DIRECTION" :value="row.direction" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="往来方" prop="partyName" min-width="150" />
            <ElTableColumn align="center" label="费用类型" prop="feeType" width="110">
              <template #default="{ row }">
                <DictTag :type="DICT_TYPE.TMS_FEE_TYPE" :value="row.feeType" />
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="归属" width="100">
              <template #default="{ row }">{{ row.orderId ? '订单直属' : '整车分摊' }}</template>
            </ElTableColumn>
            <ElTableColumn align="right" label="金额(元)" prop="amount" width="120">
              <template #default="{ row }">
                {{ formatFenToYuan(row.amount) }}
              </template>
            </ElTableColumn>
            <ElTableColumn align="center" label="入账" min-width="150">
              <template #default="{ row }">{{ row.statementNo || '未入账' }}</template>
            </ElTableColumn>
          </ElTable>
        </template>
      </template>
    </div>
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="filePreviewRef" append-to-body />
  </Dialog>
</template>
