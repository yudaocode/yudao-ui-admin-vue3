<!-- 司机端完成本站弹窗：确认实装、实卸数量 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  DriverPortalStopCompleteReqVO,
  DriverPortalStopRespVO
} from '@/api/tms/portal/driver/task'

import { completeDriverStop } from '@/api/tms/portal/driver/task'
import { cloneDeep } from '@/utils'
import { TmsTripStopTypeEnum } from '@/utils/constants'
import { getMeasurePrecision, getMeasureUnit } from '@/views/tms/utils'

defineOptions({ name: 'TmsDriverPortalCompleteForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `完成第 ${stop.value?.sort ?? ''} 站`)
const formLoading = ref(false)
const defaultData: Partial<DriverPortalStopCompleteReqVO> = { cargos: [] }
const formData = ref<Partial<DriverPortalStopCompleteReqVO>>(cloneDeep(defaultData))
const formRef = ref<FormInstance>()
const stop = ref<DriverPortalStopRespVO>() // 当前站点
const actionName = computed(() =>
  stop.value?.stopType === TmsTripStopTypeEnum.LOAD ? '实装' : '实卸'
)
const quantityRules = computed(() => [
  { required: true, message: `${actionName.value}数量不能为空`, trigger: 'blur' },
  {
    type: 'number' as const,
    min: 0.001,
    message: `${actionName.value}数量必须大于 0`,
    trigger: 'blur'
  }
])

/** 打开表单 */
function open(tripId: number, currentStop: DriverPortalStopRespVO) {
  resetForm()
  dialogVisible.value = true
  stop.value = currentStop
  formData.value = {
    tripId,
    stopId: currentStop.stopId,
    cargos: currentStop.cargos.map(({ orderId, quantity }) => ({ orderId, quantity }))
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
    await completeDriverStop(formData.value as DriverPortalStopCompleteReqVO)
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
  stop.value = undefined
  formData.value = cloneDeep(defaultData)
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="640px">
    <ElForm ref="formRef" v-loading="formLoading" :model="formData" label-width="110px">
      <template v-for="(cargo, index) in stop?.cargos" :key="cargo.orderId">
        <ElFormItem label="订单 / 货物">{{ cargo.orderNo }} {{ cargo.goodsName }}</ElFormItem>
        <ElFormItem
          :label="`${actionName}(${getMeasureUnit(cargo.measureType)})`"
          :prop="`cargos.${index}.quantity`"
          :rules="quantityRules"
        >
          <ElInputNumber
            v-model="formData.cargos![index].quantity"
            :controls="false"
            :min="0"
            :placeholder="`请输入${actionName}数量`"
            :precision="getMeasurePrecision(cargo.measureType)"
            class="!w-full"
          />
        </ElFormItem>
      </template>
    </ElForm>
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
