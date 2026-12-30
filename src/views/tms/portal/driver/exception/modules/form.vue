<!-- 司机端上报异常弹窗：只填事实，不涉及金额和定责 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  DriverPortalExceptionCreateReqVO,
  DriverPortalExceptionTripRespVO
} from '@/api/tms/portal/driver/exception'

import { createDriverException } from '@/api/tms/portal/driver/exception'
import { cloneDeep } from '@/utils'
import { DICT_TYPE, TmsExceptionTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import DriverTripSelect from './trip-select.vue'

defineOptions({ name: 'TmsDriverPortalExceptionForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const defaultData: Partial<DriverPortalExceptionCreateReqVO> = { fileUrls: [] }
const formData = ref<Partial<DriverPortalExceptionCreateReqVO>>(cloneDeep(defaultData))
const formRules = reactive<FormRules>({
  tripId: [{ required: true, message: '派车单不能为空', trigger: 'change' }],
  type: [{ required: true, message: '异常类型不能为空', trigger: 'change' }],
  description: [{ required: true, whitespace: true, message: '问题描述不能为空', trigger: 'blur' }],
  fileUrls: [{ required: true, message: '现场照片不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const typeOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.TMS_EXCEPTION_TYPE).filter(
    (dict) => dict.value !== TmsExceptionTypeEnum.TOTAL_LOSS
  )
) // 全损只能由调度登记
const trip = ref<DriverPortalExceptionTripRespVO>() // 已选派车单
const orderOptions = computed(() => {
  const orderMap = new Map<number, string>()
  trip.value?.stops
    .flatMap((stop) => stop.cargos)
    .forEach((cargo) => orderMap.set(cargo.orderId, `${cargo.orderNo} ${cargo.goodsName || ''}`))
  return Array.from(orderMap, ([value, label]) => ({ label, value }))
}) // 只能选择该车次的订单

/** 打开表单 */
function open() {
  resetForm()
  dialogVisible.value = true
}

/** 派车单变化，清空订单 */
function handleTripChange(item?: DriverPortalExceptionTripRespVO) {
  trip.value = item
  formData.value.orderId = undefined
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
    await createDriverException(formData.value as DriverPortalExceptionCreateReqVO)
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
  trip.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="上报异常" width="640px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="100px"
    >
      <ElFormItem label="派车单" prop="tripId">
        <DriverTripSelect v-model="formData.tripId" @change="handleTripChange" />
      </ElFormItem>
      <ElFormItem label="订单" prop="orderId">
        <ElSelect v-model="formData.orderId" class="w-1/1" clearable placeholder="请选择订单">
          <ElOption
            v-for="item in orderOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="异常类型" prop="type">
        <ElSelect v-model="formData.type" class="w-1/1" placeholder="请选择异常类型">
          <ElOption
            v-for="dict in typeOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="问题描述" prop="description">
        <ElInput
          v-model="formData.description"
          :rows="3"
          maxlength="500"
          placeholder="请输入问题描述"
          show-word-limit
          type="textarea"
        />
      </ElFormItem>
      <ElFormItem label="现场照片" prop="fileUrls">
        <ImageUpload v-model="formData.fileUrls" :max-number="9" directory="tms" multiple />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
