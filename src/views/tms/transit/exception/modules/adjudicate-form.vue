<!-- 异常审核定责弹窗 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsExceptionAdjudicateReqVO, TmsExceptionRespVO } from '@/api/tms/transit/exception'

import { FilePreviewDialog } from '@/components/file-preview'
import { adjudicateException, getException } from '@/api/tms/transit/exception'
import { DICT_TYPE, TmsExceptionLiableTypeEnum, TmsExceptionTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { getFileNameFromUrl, isPdf } from '@/utils/file'
import { yuanToFen } from '@/utils/number'
import { getImageUrls } from '@/views/tms/utils'

defineOptions({ name: 'TmsExceptionAdjudicateForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const exceptionData = ref<TmsExceptionRespVO>()
const imageUrls = computed(() => getImageUrls(exceptionData.value?.fileUrls || []))
const pdfUrls = computed(() => (exceptionData.value?.fileUrls || []).filter((url) => isPdf(url)))
const filePreviewRef = ref<InstanceType<typeof FilePreviewDialog>>()
const defaultData: Partial<TmsExceptionAdjudicateReqVO> = { orderUnlocatable: false }
const formData = ref<Partial<TmsExceptionAdjudicateReqVO>>({ ...defaultData }) // 金额以元为单位填写正数，提交时按业务方向转换正负
const isDetention = computed(() => exceptionData.value?.type === TmsExceptionTypeEnum.DETENTION)
const liableOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_LIABLE_TYPE).filter(
    (dict) => !isDetention.value || dict.value === TmsExceptionLiableTypeEnum.CUSTOMER
  )
) // 压车只能由货主承担
const receivableVisible = computed(
  () =>
    !formData.value.orderUnlocatable &&
    (isDetention.value || formData.value.liableType !== TmsExceptionLiableTypeEnum.CUSTOMER)
)
const payableVisible = computed(
  () =>
    formData.value.liableType === TmsExceptionLiableTypeEnum.CARRIER ||
    formData.value.liableType === TmsExceptionLiableTypeEnum.DRIVER
)
const formRules = computed<FormRules>(() => ({
  orderId: [
    {
      required: !formData.value.orderUnlocatable,
      message: '请选择归属订单，或确认无法定位',
      trigger: 'change'
    }
  ],
  liableType: [{ required: true, message: '责任方不能为空', trigger: 'change' }],
  receivableAmount: [
    { required: isDetention.value, message: '压车加收金额不能为空', trigger: 'blur' }
  ],
  auditRemark: [{ required: true, message: '审核意见不能为空', trigger: 'blur' }]
}))

/** 切换是否无法定位到订单 */
function handleUnlocatableChange() {
  if (formData.value.orderUnlocatable) {
    formData.value.orderId = undefined
    formData.value.receivableAmount = undefined
  }
  nextTick(() => formRef.value?.clearValidate('orderId'))
}

/** 预览 PDF 文件 */
function handlePreview(url: string) {
  filePreviewRef.value?.open({ url, fileName: getFileNameFromUrl(url), downloadable: true })
}

/** 打开表单 */
async function open(id: number) {
  resetForm()
  dialogVisible.value = true
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getException(id)
    if (!data) {
      message.error('异常单不存在')
      dialogVisible.value = false
      return
    }
    exceptionData.value = data
    formData.value.orderId = data.orderId
    formData.value.liableType = isDetention.value
      ? TmsExceptionLiableTypeEnum.CUSTOMER
      : data.liableType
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
    const { receivableAmount, payableAmount } = formData.value
    const receivable =
      receivableVisible.value && receivableAmount ? yuanToFen(receivableAmount) : undefined
    await adjudicateException({
      ...formData.value,
      receivableAmount: receivable && !isDetention.value ? -receivable : receivable,
      payableAmount: payableVisible.value && payableAmount ? -yuanToFen(payableAmount) : undefined
    } as TmsExceptionAdjudicateReqVO)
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
  exceptionData.value = undefined
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="审核定责" width="760px">
    <ElDescriptions v-if="exceptionData" :column="2" border class="mb-16px">
      <ElDescriptionsItem label="异常单号">{{ exceptionData.no }}</ElDescriptionsItem>
      <ElDescriptionsItem label="异常类型">
        <DictTag :type="DICT_TYPE.TMS_EXCEPTION_TYPE" :value="exceptionData.type" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="派车单号">{{ exceptionData.tripNo }}</ElDescriptionsItem>
      <ElDescriptionsItem label="锁定责任方">{{ exceptionData.liableName }}</ElDescriptionsItem>
      <ElDescriptionsItem label="异常描述" :span="2">
        {{ exceptionData.description }}
      </ElDescriptionsItem>
      <ElDescriptionsItem :span="2" label="现场照片">
        <div v-if="exceptionData.fileUrls?.length" class="flex flex-wrap items-center gap-8px">
          <ElImage
            v-for="(url, index) in imageUrls"
            :key="url"
            :initial-index="index"
            :preview-src-list="imageUrls"
            :src="url"
            class="h-60px w-60px"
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
          <ElFormItem label="归属订单" prop="orderId">
            <ElSelect
              v-model="formData.orderId"
              :disabled="formData.orderUnlocatable || !!exceptionData?.orderId"
              class="w-1/1"
              placeholder="请选择归属订单"
            >
              <ElOption
                v-for="order in exceptionData?.orders || []"
                :key="order.id"
                :label="`${order.no}（${order.customerName}）`"
                :value="order.id"
              />
            </ElSelect>
            <ElCheckbox
              v-if="!exceptionData?.orderId && !isDetention"
              v-model="formData.orderUnlocatable"
              @change="handleUnlocatableChange"
            >
              确认无法定位到具体订单，扣款由整车分摊
            </ElCheckbox>
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="责任方" prop="liableType">
            <ElRadioGroup v-model="formData.liableType">
              <ElRadio v-for="dict in liableOptions" :key="dict.value" :value="dict.value">
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="receivableVisible" :span="12">
          <ElFormItem
            :label="isDetention ? '加收货主(元)' : '赔付货主(元)'"
            prop="receivableAmount"
          >
            <ElInputNumber
              v-model="formData.receivableAmount"
              :controls="false"
              :min="0.01"
              :precision="2"
              :value-on-clear="null"
              class="!w-1/1"
              placeholder="请输入正数"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="payableVisible" :span="12">
          <ElFormItem label="扣责任方(元)" prop="payableAmount">
            <ElInputNumber
              v-model="formData.payableAmount"
              :controls="false"
              :min="0.01"
              :precision="2"
              :value-on-clear="null"
              class="!w-1/1"
              placeholder="请输入正数"
            />
          </ElFormItem>
        </ElCol>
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
