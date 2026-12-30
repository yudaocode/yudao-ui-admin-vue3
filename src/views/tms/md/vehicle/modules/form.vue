<!-- TMS 车辆新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsVehicleSaveReqVO } from '@/api/tms/md/vehicle'

import { createVehicle, getVehicle, updateVehicle } from '@/api/tms/md/vehicle'
import { DICT_TYPE, TmsOwnershipTypeEnum, TmsVehicleCategoryEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { VehicleSelect } from '@/views/tms/md/vehicle/components'

defineOptions({ name: 'TmsVehicleForm' })

const PLATE_COLOR_YELLOW = 2 // 黄牌，字典 tms_plate_color
const VEHICLE_TYPE_TRACTOR = 1 // 牵引车，字典 tms_vehicle_type

const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}车辆`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsVehicleSaveReqVO> = {
  id: undefined,
  plateNo: undefined,
  plateColor: PLATE_COLOR_YELLOW,
  vehicleCategory: TmsVehicleCategoryEnum.MAIN,
  ownershipType: TmsOwnershipTypeEnum.SELF,
  carrierId: undefined,
  vehicleType: undefined,
  vehicleLength: undefined,
  loadWeight: undefined,
  loadVolume: undefined,
  grossWeight: undefined,
  tractionWeight: undefined,
  defaultTrailerId: undefined,
  vin: undefined,
  remark: undefined
}
const formData = ref<Partial<TmsVehicleSaveReqVO>>({ ...defaultData })
const isOutsource = computed(() => formData.value.ownershipType === TmsOwnershipTypeEnum.OUTSOURCE)
const isTractor = computed(
  () =>
    formData.value.vehicleCategory === TmsVehicleCategoryEnum.MAIN &&
    formData.value.vehicleType === VEHICLE_TYPE_TRACTOR
)
const formRules = computed<FormRules>(() => ({
  plateNo: [{ required: true, message: '车牌号不能为空', trigger: 'blur' }],
  plateColor: [{ required: true, message: '车牌颜色不能为空', trigger: 'change' }],
  vehicleCategory: [{ required: true, message: '类别不能为空', trigger: 'change' }],
  ownershipType: [{ required: true, message: '归属不能为空', trigger: 'change' }],
  carrierId: [{ required: isOutsource.value, message: '承运商不能为空', trigger: 'change' }],
  vehicleType: [{ required: true, message: '车型不能为空', trigger: 'change' }],
  loadWeight: [{ required: !isTractor.value, message: '核载吨位不能为空', trigger: 'blur' }]
}))

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    const data = await getVehicle(id)
    if (!data) {
      message.error('车辆不存在')
      dialogVisible.value = false
      return
    }
    formData.value = { ...data }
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
    const data = {
      ...formData.value,
      carrierId: isOutsource.value ? formData.value.carrierId : undefined,
      tractionWeight: isTractor.value ? formData.value.tractionWeight : undefined,
      defaultTrailerId: isTractor.value ? formData.value.defaultTrailerId : undefined
    } as TmsVehicleSaveReqVO
    if (data.id) {
      await updateVehicle(data)
    } else {
      await createVehicle(data)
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
  formData.value = { ...defaultData }
  nextTick(() => formRef.value?.clearValidate())
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="800px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="130px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="类别" prop="vehicleCategory">
            <ElRadioGroup v-model="formData.vehicleCategory">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_CATEGORY)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="归属" prop="ownershipType">
            <ElRadioGroup v-model="formData.ownershipType">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_OWNERSHIP_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车牌号" prop="plateNo">
            <ElInput v-model="formData.plateNo" maxlength="16" placeholder="自动去空格并转大写" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车牌颜色" prop="plateColor">
            <ElSelect v-model="formData.plateColor" class="w-1/1" placeholder="请选择车牌颜色">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_PLATE_COLOR)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol v-if="isOutsource" :span="12">
          <ElFormItem label="承运商" prop="carrierId">
            <CarrierSelect v-model="formData.carrierId" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车型" prop="vehicleType">
            <ElSelect v-model="formData.vehicleType" class="w-1/1" placeholder="请选择车型">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_VEHICLE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="车长(米)" prop="vehicleLength">
            <ElInputNumber
              v-model="formData.vehicleLength"
              :controls="false"
              :min="0"
              :precision="2"
              class="!w-1/1"
              placeholder="请输入车长(米)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="核载吨位(吨)" prop="loadWeight">
            <ElInputNumber
              v-model="formData.loadWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="请输入核载吨位(吨)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="核载方数(方)" prop="loadVolume">
            <ElInputNumber
              v-model="formData.loadVolume"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="请输入核载方数(方)"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="总质量(吨)" prop="grossWeight">
            <ElInputNumber
              v-model="formData.grossWeight"
              :controls="false"
              :min="0"
              :precision="3"
              class="!w-1/1"
              placeholder="请输入总质量(吨)"
            />
          </ElFormItem>
        </ElCol>
        <template v-if="isTractor">
          <ElCol :span="12">
            <ElFormItem label="准牵引质量(吨)" prop="tractionWeight">
              <ElInputNumber
                v-model="formData.tractionWeight"
                :controls="false"
                :min="0"
                :precision="3"
                class="!w-1/1"
                placeholder="请输入准牵引质量(吨)"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="默认挂车" prop="defaultTrailerId">
              <VehicleSelect
                v-model="formData.defaultTrailerId"
                :vehicle-category="TmsVehicleCategoryEnum.TRAILER"
                placeholder="仅用于派车时预填"
              />
            </ElFormItem>
          </ElCol>
        </template>
        <ElCol :span="12">
          <ElFormItem label="车辆识别代号" prop="vin">
            <ElInput v-model="formData.vin" maxlength="32" placeholder="请输入车辆识别代号" />
          </ElFormItem>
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
