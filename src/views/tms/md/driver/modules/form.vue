<!-- TMS 司机新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { TmsDriverSaveReqVO } from '@/api/tms/md/driver'

import { createDriver, getDriver, updateDriver } from '@/api/tms/md/driver'
import { DICT_TYPE, TmsOwnershipTypeEnum, TmsVehicleCategoryEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { CarrierSelect } from '@/views/tms/md/carrier/components'
import { VehicleSelect } from '@/views/tms/md/vehicle/components'

defineOptions({ name: 'TmsDriverForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}司机`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<TmsDriverSaveReqVO> = {
  id: undefined,
  name: undefined,
  mobile: undefined,
  idCardNo: undefined,
  ownershipType: TmsOwnershipTypeEnum.SELF,
  carrierId: undefined,
  licenseType: undefined,
  defaultVehicleId: undefined,
  remark: undefined
}
const formData = ref<Partial<TmsDriverSaveReqVO>>({ ...defaultData })
const isOutsource = computed(() => formData.value.ownershipType === TmsOwnershipTypeEnum.OUTSOURCE)
const formRules = computed<FormRules>(() => ({
  name: [{ required: true, message: '姓名不能为空', trigger: 'blur' }],
  mobile: [{ required: true, message: '手机号不能为空', trigger: 'blur' }],
  ownershipType: [{ required: true, message: '归属不能为空', trigger: 'change' }],
  carrierId: [{ required: isOutsource.value, message: '承运商不能为空', trigger: 'change' }],
  licenseType: [{ required: true, message: '准驾车型不能为空', trigger: 'change' }]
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
    const data = await getDriver(id)
    if (!data) {
      message.error('司机不存在')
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

/** 归属变化后，默认车辆不再匹配，需要重选 */
function handleOwnerChange() {
  formData.value.defaultVehicleId = undefined
  if (!isOutsource.value) {
    formData.value.carrierId = undefined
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
    const data = formData.value as TmsDriverSaveReqVO
    if (data.id) {
      await updateDriver(data)
    } else {
      await createDriver(data)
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
  <Dialog v-model="dialogVisible" :title="title" width="720px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      :validate-on-rule-change="false"
      label-width="100px"
    >
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="姓名" prop="name">
            <ElInput v-model="formData.name" maxlength="64" placeholder="请输入姓名" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="手机号" prop="mobile">
            <ElInput v-model="formData.mobile" maxlength="20" placeholder="请输入手机号" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="身份证号" prop="idCardNo">
            <ElInput v-model="formData.idCardNo" maxlength="32" placeholder="可不填" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="准驾车型" prop="licenseType">
            <ElSelect v-model="formData.licenseType" class="w-1/1" placeholder="请选择准驾车型">
              <ElOption
                v-for="dict in getStringDictOptions(DICT_TYPE.TMS_LICENSE_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="归属" prop="ownershipType">
            <ElRadioGroup v-model="formData.ownershipType" @change="handleOwnerChange">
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
        <ElCol v-if="isOutsource" :span="12">
          <ElFormItem label="承运商" prop="carrierId">
            <CarrierSelect v-model="formData.carrierId" @change="handleOwnerChange" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="默认车辆" prop="defaultVehicleId">
            <VehicleSelect
              v-model="formData.defaultVehicleId"
              :carrier-id="formData.carrierId"
              :ownership-type="formData.ownershipType"
              :vehicle-category="TmsVehicleCategoryEnum.MAIN"
              placeholder="仅用于派车时预填"
            />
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
    <ElAlert
      :closable="false"
      show-icon
      title="无需开通账号即可派车；需要司机自助打卡时，再绑定登录账号。"
      type="info"
    />
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
