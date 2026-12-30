<!-- 回单上传和驳回重传弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsReceiptRespVO, TmsReceiptUploadReqVO } from '@/api/tms/transit/receipt'

import { getReceipt, uploadReceipt } from '@/api/tms/transit/receipt'
import { cloneDeep } from '@/utils'
import { TmsReceiptStatusEnum, TmsTransportModeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { isPdf } from '@/utils/file'
import { formatCount } from '@/utils/number'
import { getImageUrls } from '@/views/tms/utils'

defineOptions({ name: 'TmsReceiptUploadForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const receipt = ref<TmsReceiptRespVO>()
const defaultData: Partial<TmsReceiptUploadReqVO> = { fileUrls: [], poundFileUrls: [] }
const formData = ref<Partial<TmsReceiptUploadReqVO>>(cloneDeep(defaultData))
const documents = ref({ fileUrls: [] as string[], poundFileUrls: [] as string[] }) // 已上传的 PDF，不能按图片展示
const isBulk = computed(() => receipt.value?.transportMode === TmsTransportModeEnum.BULK)
const formRules = computed<FormRules>(() => ({
  fileUrls: [
    {
      required: !documents.value.fileUrls.length,
      message: '回单照片不能为空',
      trigger: 'change'
    }
  ],
  poundFileUrls: [
    {
      required: isBulk.value && !documents.value.poundFileUrls.length,
      message: '磅单照片不能为空',
      trigger: 'change'
    }
  ],
  loadWeight: [{ required: isBulk.value, message: '装货净重不能为空', trigger: 'blur' }],
  receiveWeight: [{ required: isBulk.value, message: '实收净重不能为空', trigger: 'blur' }]
}))
const diffWeight = computed(() => {
  const { loadWeight, receiveWeight } = formData.value
  return loadWeight != null && receiveWeight != null ? receiveWeight - loadWeight : undefined
})

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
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
    const fileUrls = data.fileUrls || []
    const poundFileUrls = data.poundFileUrls || []
    documents.value = {
      fileUrls: fileUrls.filter(isPdf),
      poundFileUrls: poundFileUrls.filter(isPdf)
    }
    formData.value = {
      ...data,
      fileUrls: getImageUrls(fileUrls),
      poundFileUrls: getImageUrls(poundFileUrls)
    }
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
    await uploadReceipt({
      ...formData.value,
      fileUrls: [...(formData.value.fileUrls || []), ...documents.value.fileUrls],
      poundFileUrls: [...(formData.value.poundFileUrls || []), ...documents.value.poundFileUrls]
    } as TmsReceiptUploadReqVO)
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
  documents.value = { fileUrls: [], poundFileUrls: [] }
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上传回单" width="760px">
    <template v-if="receipt">
      <ElDescriptions :column="2" border class="mb-16px">
        <ElDescriptionsItem label="订单号">{{ receipt.orderNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="派车单号">{{ receipt.tripNo }}</ElDescriptionsItem>
        <ElDescriptionsItem label="签收时间">
          {{ formatDateTime(receipt.signTime) }}
        </ElDescriptionsItem>
        <ElDescriptionsItem label="签收人">{{ receipt.signerName }}</ElDescriptionsItem>
      </ElDescriptions>
      <ElAlert
        v-if="receipt.status === TmsReceiptStatusEnum.REJECTED"
        :closable="false"
        :title="`驳回原因：${receipt.auditRemark}（${receipt.auditUserName || ''} ${formatDateTime(receipt.auditTime)}）`"
        class="!mb-16px"
        show-icon
        type="error"
      />
    </template>
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="120px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="回单照片" prop="fileUrls">
            <ImageUpload
              v-model="formData.fileUrls"
              :max-number="9 - documents.fileUrls.length"
              directory="tms"
              multiple
            />
            <div v-if="documents.fileUrls.length" class="mt-8px w-1/1 flex flex-wrap gap-8px">
              <ElTag
                v-for="(url, index) in documents.fileUrls"
                :key="url"
                closable
                type="info"
                @close="documents.fileUrls.splice(index, 1)"
              >
                <ElLink :href="url" rel="noopener noreferrer" target="_blank" type="primary">
                  PDF 附件 {{ index + 1 }}
                </ElLink>
              </ElTag>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="磅单照片" prop="poundFileUrls">
            <ImageUpload
              v-model="formData.poundFileUrls"
              :max-number="9 - documents.poundFileUrls.length"
              directory="tms"
              multiple
            />
            <div v-if="documents.poundFileUrls.length" class="mt-8px w-1/1 flex flex-wrap gap-8px">
              <ElTag
                v-for="(url, index) in documents.poundFileUrls"
                :key="url"
                closable
                type="info"
                @close="documents.poundFileUrls.splice(index, 1)"
              >
                <ElLink :href="url" rel="noopener noreferrer" target="_blank" type="primary">
                  PDF 附件 {{ index + 1 }}
                </ElLink>
              </ElTag>
            </div>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="装货净重(吨)" prop="loadWeight">
            <ElInputNumber
              v-model="formData.loadWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="请输入装货净重(吨)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="实收净重(吨)" prop="receiveWeight">
            <ElInputNumber
              v-model="formData.receiveWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="请输入实收净重(吨)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="磅差(吨)">{{ formatCount(diffWeight) }}</ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput
              v-model="formData.remark"
              :rows="2"
              maxlength="500"
              placeholder="请输入备注"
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
  </Dialog>
</template>
