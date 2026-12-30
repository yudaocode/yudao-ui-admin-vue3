<!-- 回单核收、驳回弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsReceiptConfirmReqVO,
  TmsReceiptRejectReqVO,
  TmsReceiptRespVO
} from '@/api/tms/transit/receipt'

import { FilePreviewDialog } from '@/components/file-preview'
import { confirmReceipt, getReceipt, rejectReceipt } from '@/api/tms/transit/receipt'
import { TmsTransportModeEnum } from '@/utils/constants'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { formatCount } from '@/utils/number'
import { getImageUrls } from '@/views/tms/utils'

/** 审核动作 */
type AuditAction = 'confirm' | 'reject'

defineOptions({ name: 'TmsReceiptAuditForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => (action.value === 'confirm' ? '核收回单' : '驳回回单'))
const formLoading = ref(false)
const action = ref<AuditAction>('confirm')
const receipt = ref<TmsReceiptRespVO>()
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const defaultData: Partial<TmsReceiptConfirmReqVO & TmsReceiptRejectReqVO> = { auditRemark: '' }
const formData = ref<Partial<TmsReceiptConfirmReqVO & TmsReceiptRejectReqVO>>({ ...defaultData })
const isBulk = computed(() => receipt.value?.transportMode === TmsTransportModeEnum.BULK)
const formRules = computed<FormRules>(() => ({
  auditRemark: [
    { required: action.value === 'reject', message: '审核意见不能为空', trigger: 'blur' }
  ]
}))
const formRef = ref<FormInstance>()
const fileGroups = computed(() =>
  [
    { title: '回单照片', urls: receipt.value?.fileUrls || [] },
    { title: '磅单照片', urls: receipt.value?.poundFileUrls || [] }
  ].filter((group) => group.urls.length > 0)
)
const tip = computed(() => {
  if (action.value === 'reject') {
    return '驳回后由司机或调度重新上传。'
  }
  return isBulk.value
    ? '核收后按实收净重生成应收，并放行费用入账。'
    : '核收后放行该订单的费用入账。'
})

/** 预览 PDF 文件 */
function handlePreview(url: string) {
  filePreviewRef.value?.open({ url, fileName: getFileNameFromUrl(url), downloadable: true })
}

/** 打开表单 */
async function open(id: number, auditAction: AuditAction) {
  resetForm()
  dialogVisible.value = true
  action.value = auditAction
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getReceipt(id)
    if (!data) {
      message.error('回单不存在')
      dialogVisible.value = false
      return
    }
    receipt.value = data
    // 核收时回传页面看到的重量，与库中不一致时由后端拒绝
    formData.value.loadWeight = data.loadWeight
    formData.value.receiveWeight = data.receiveWeight
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (action.value === 'confirm') {
      await confirmReceipt(formData.value as TmsReceiptConfirmReqVO)
    } else {
      await rejectReceipt(formData.value as TmsReceiptRejectReqVO)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  receipt.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="720px">
    <ElAlert :closable="false" :title="tip" class="!mb-16px" show-icon type="info" />
    <ElDescriptions v-if="receipt" :column="2" border class="mb-16px">
      <ElDescriptionsItem label="订单号">{{ receipt.orderNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="派车单号">{{ receipt.tripNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="货主">{{ receipt.customerName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="司机">
        {{ `${receipt.driverName || ''} ${receipt.vehicleNo || ''}` }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="装货净重(吨)">
        {{ formatCount(receipt.loadWeight) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="实收净重(吨)">
        {{ formatCount(receipt.receiveWeight) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem :span="2" label="磅差(吨)">
        {{ formatCount(receipt.diffWeight) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem :span="2" label="影像">
        <div
          v-for="group in fileGroups"
          :key="group.title"
          class="mb-8px flex flex-wrap items-center gap-8px"
        >
          <span>{{ group.title }}</span>
          <ElImage
            v-for="(url, index) in getImageUrls(group.urls)"
            :key="url"
            :initial-index="index"
            :preview-src-list="getImageUrls(group.urls)"
            :src="url"
            class="h-60px w-60px"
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
        <span v-if="fileGroups.length === 0">未上传</span>
      </ElDescriptionsItem>
    </ElDescriptions>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="审核意见" prop="auditRemark">
            <ElInput
              v-model="formData.auditRemark"
              :rows="2"
              maxlength="500"
              placeholder="请输入审核意见"
              type="textarea"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
    <!-- 文件预览弹窗 -->
    <FilePreviewDialog ref="filePreviewRef" append-to-body />
  </Dialog>
</template>
