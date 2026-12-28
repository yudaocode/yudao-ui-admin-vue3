<!-- TMS 货主常用地址新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  TmsCustomerAddressRespVO,
  TmsCustomerAddressSaveReqVO
} from '@/api/tms/md/customer/address'

import { createCustomerAddress, updateCustomerAddress } from '@/api/tms/md/customer/address'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { AreaCascader } from '@/views/system/area/components'

defineOptions({ name: 'TmsCustomerAddressForm' })

const ADDRESS_TYPE_LOAD = 1 // 装货地址，字典 tms_customer_address_type

const props = defineProps<{ customerId: number }>()
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}常用地址`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const formData = ref<Partial<TmsCustomerAddressSaveReqVO>>({})
const formRules = reactive<FormRules>({
  addressType: [{ required: true, message: '地址类型不能为空', trigger: 'change' }],
  contactName: [{ required: true, message: '联系人不能为空', trigger: 'blur' }],
  contactMobile: [{ required: true, message: '联系手机不能为空', trigger: 'blur' }],
  areaId: [{ required: true, message: '所在地区不能为空', trigger: 'change' }],
  address: [{ required: true, message: '详细地址不能为空', trigger: 'blur' }]
})

/** 打开表单 */
function open(address?: TmsCustomerAddressRespVO) {
  dialogVisible.value = true
  formData.value = address
    ? { ...address }
    : {
        customerId: props.customerId,
        addressType: ADDRESS_TYPE_LOAD,
        defaultStatus: false
      }
  nextTick(() => formRef.value?.clearValidate())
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
    const data = formData.value as TmsCustomerAddressSaveReqVO
    if (data.id) {
      await updateCustomerAddress(data)
    } else {
      await createCustomerAddress(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" append-to-body width="720px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="110px"
    >
      <ElRow :gutter="20">
        <ElCol :span="24">
          <ElFormItem label="地址类型" prop="addressType">
            <ElRadioGroup v-model="formData.addressType">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.TMS_CUSTOMER_ADDRESS_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="装卸点名称" prop="siteName">
            <ElInput v-model="formData.siteName" maxlength="128" placeholder="请输入装卸点名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="默认地址" prop="defaultStatus">
            <ElSwitch v-model="formData.defaultStatus" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系人" prop="contactName">
            <ElInput v-model="formData.contactName" maxlength="64" placeholder="请输入联系人" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="联系手机" prop="contactMobile">
            <ElInput v-model="formData.contactMobile" maxlength="20" placeholder="请输入联系手机" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="所在地区" prop="areaId">
            <AreaCascader v-model="formData.areaId" class="w-1/1" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="24">
          <ElFormItem label="详细地址" prop="address">
            <ElInput v-model="formData.address" maxlength="255" placeholder="请输入详细地址" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="经度" prop="longitude">
            <ElInputNumber
              v-model="formData.longitude"
              :controls="false"
              :max="180"
              :min="-180"
              :precision="6"
              class="!w-1/1"
              placeholder="请输入经度"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="纬度" prop="latitude">
            <ElInputNumber
              v-model="formData.latitude"
              :controls="false"
              :max="90"
              :min="-90"
              :precision="6"
              class="!w-1/1"
              placeholder="请输入纬度"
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
    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
