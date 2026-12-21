<!-- 产品新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotProductSaveReqVO } from '@/api/iot/product/product'

import { createProduct, getProduct, updateProduct } from '@/api/iot/product/product'
import { ImageUpload } from '@/components/upload'
import { generateRandomStr } from '@/utils'
import { DICT_TYPE, DeviceTypeEnum, ProtocolTypeEnum, SerializeTypeEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'
import { ProductCategorySelect } from '@/views/iot/product/category/components'

defineOptions({ name: 'IoTProductForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}产品`)
const formLoading = ref(false)
const defaultData: Partial<IotProductSaveReqVO> = {
  id: undefined,
  name: undefined,
  productKey: '',
  categoryId: undefined,
  icon: undefined,
  picUrl: undefined,
  description: undefined,
  deviceType: undefined,
  netType: undefined,
  protocolType: ProtocolTypeEnum.MQTT,
  serializeType: SerializeTypeEnum.JSON,
  registerEnabled: false
}
const formData = ref<Partial<IotProductSaveReqVO>>({ ...defaultData })
const formRules = reactive<FormRules<IotProductSaveReqVO>>({
  productKey: [{ required: true, message: 'ProductKey 不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '产品名称不能为空', trigger: 'blur' }],
  categoryId: [{ required: true, message: '产品分类不能为空', trigger: 'change' }],
  deviceType: [{ required: true, message: '设备类型不能为空', trigger: 'change' }],
  netType: [
    {
      required: true,
      message: '联网方式不能为空',
      trigger: 'change'
    }
  ],
  protocolType: [{ required: true, message: '协议类型不能为空', trigger: 'change' }],
  serializeType: [{ required: true, message: '序列化类型不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      const data = await getProduct(id)
      if (!data) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = data
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else {
    // 新增时，生成随机 productKey
    generateProductKey()
  }
}

/** 关闭表单 */
function close() {
  dialogVisible.value = false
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
    const data = formData.value as IotProductSaveReqVO
    if (!formData.value.id) {
      await createProduct(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProduct(data)
      message.success(t('common.updateSuccess'))
    }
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
  formRef.value?.resetFields()
}

/** 生成 ProductKey */
function generateProductKey() {
  formData.value.productKey = generateRandomStr(16)
}

defineExpose({ open, close })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <ElFormItem label="ProductKey" prop="productKey">
        <ElInput
          v-model="formData.productKey"
          placeholder="请输入 ProductKey"
          :readonly="!!formData.id"
        >
          <template #append>
            <ElButton @click="generateProductKey" :disabled="!!formData.id"> 重新生成 </ElButton>
          </template>
        </ElInput>
      </ElFormItem>
      <ElFormItem label="产品名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入产品名称" />
      </ElFormItem>
      <ElFormItem label="产品分类" prop="categoryId">
        <ProductCategorySelect v-model="formData.categoryId" clearable />
      </ElFormItem>
      <ElFormItem label="设备类型" prop="deviceType">
        <ElRadioGroup v-model="formData.deviceType" :disabled="!!formData.id">
          <ElRadio
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem
        v-if="[DeviceTypeEnum.DEVICE, DeviceTypeEnum.GATEWAY].includes(formData.deviceType!)"
        label="联网方式"
        prop="netType"
      >
        <ElSelect v-model="formData.netType" placeholder="请选择联网方式">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_NET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="协议类型" prop="protocolType">
        <ElSelect v-model="formData.protocolType" placeholder="请选择协议类型">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.IOT_PROTOCOL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem prop="serializeType">
        <template #label>
          <ElTooltip
            content="iot-gateway-server 默认根据接入的协议类型确定数据格式，仅 MQTT、EMQX 协议支持自定义序列化类型"
            placement="top"
          >
            <span>
              序列化类型
              <Icon icon="ep:question-filled" class="ml-2px" />
            </span>
          </ElTooltip>
        </template>
        <ElSelect v-model="formData.serializeType" placeholder="请选择序列化类型">
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.IOT_SERIALIZE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElCollapse>
        <ElCollapseItem title="更多配置">
          <ElFormItem label="动态注册" prop="registerEnabled">
            <template #label>
              <ElTooltip
                content="设备动态注册无需一一烧录设备证书（DeviceSecret），每台设备烧录相同的产品证书，即 ProductKey 和 ProductSecret ，云端鉴权通过后下发设备证书，您可以根据需要开启或关闭动态注册，保障安全性。"
                placement="top"
              >
                <span>
                  动态注册
                  <Icon icon="ep:question-filled" class="ml-2px" />
                </span>
              </ElTooltip>
            </template>
            <ElSwitch v-model="formData.registerEnabled" />
          </ElFormItem>
          <ElFormItem label="产品图标" prop="icon">
            <ImageUpload v-model="formData.icon" :height="'80px'" :width="'80px'" />
          </ElFormItem>
          <ElFormItem label="产品图片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" :height="'120px'" :width="'120px'" />
          </ElFormItem>
          <ElFormItem label="产品描述" prop="description">
            <ElInput type="textarea" v-model="formData.description" placeholder="请输入产品描述" />
          </ElFormItem>
        </ElCollapseItem>
      </ElCollapse>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
