<!-- 产品新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance, FormRules } from 'element-plus'

import type { IotProductCategoryRespVO } from '@/api/iot/product/category'
import type { IotProductSaveReqVO } from '@/api/iot/product/product'

import { getSimpleProductCategoryList } from '@/api/iot/product/category'
import { createProduct, getProduct, updateProduct } from '@/api/iot/product/product'
import { ImageUpload } from '@/components/upload'
import { generateRandomStr } from '@/utils'
import { DICT_TYPE, DeviceTypeEnum, ProtocolTypeEnum, SerializeTypeEnum } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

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
const categoryList = ref<IotProductCategoryRespVO[]>([])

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
  // 加载产品分类列表
  categoryList.value = await getSimpleProductCategoryList()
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
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
    >
      <el-form-item label="ProductKey" prop="productKey">
        <el-input
          v-model="formData.productKey"
          placeholder="请输入 ProductKey"
          :readonly="!!formData.id"
        >
          <template #append>
            <el-button @click="generateProductKey" :disabled="!!formData.id"> 重新生成 </el-button>
          </template>
        </el-input>
      </el-form-item>
      <el-form-item label="产品名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入产品名称" />
      </el-form-item>
      <el-form-item label="产品分类" prop="categoryId">
        <el-select v-model="formData.categoryId" placeholder="请选择产品分类" clearable>
          <el-option
            v-for="category in categoryList"
            :key="category.id"
            :label="category.name"
            :value="category.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="设备类型" prop="deviceType">
        <el-radio-group v-model="formData.deviceType" :disabled="!!formData.id">
          <el-radio
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE)"
            :key="dict.value"
            :label="dict.value"
          >
            {{ dict.label }}
          </el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item
        v-if="[DeviceTypeEnum.DEVICE, DeviceTypeEnum.GATEWAY].includes(formData.deviceType!)"
        label="联网方式"
        prop="netType"
      >
        <el-select v-model="formData.netType" placeholder="请选择联网方式">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.IOT_NET_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="协议类型" prop="protocolType">
        <el-select v-model="formData.protocolType" placeholder="请选择协议类型">
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.IOT_PROTOCOL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item prop="serializeType">
        <template #label>
          <el-tooltip
            content="iot-gateway-server 默认根据接入的协议类型确定数据格式，仅 MQTT、EMQX 协议支持自定义序列化类型"
            placement="top"
          >
            <span>
              序列化类型
              <Icon icon="ep:question-filled" class="ml-2px" />
            </span>
          </el-tooltip>
        </template>
        <el-select v-model="formData.serializeType" placeholder="请选择序列化类型">
          <el-option
            v-for="dict in getStringDictOptions(DICT_TYPE.IOT_SERIALIZE_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-collapse>
        <el-collapse-item title="更多配置">
          <el-form-item label="动态注册" prop="registerEnabled">
            <template #label>
              <el-tooltip
                content="设备动态注册无需一一烧录设备证书（DeviceSecret），每台设备烧录相同的产品证书，即 ProductKey 和 ProductSecret ，云端鉴权通过后下发设备证书，您可以根据需要开启或关闭动态注册，保障安全性。"
                placement="top"
              >
                <span>
                  动态注册
                  <Icon icon="ep:question-filled" class="ml-2px" />
                </span>
              </el-tooltip>
            </template>
            <el-switch v-model="formData.registerEnabled" />
          </el-form-item>
          <el-form-item label="产品图标" prop="icon">
            <ImageUpload v-model="formData.icon" :height="'80px'" :width="'80px'" />
          </el-form-item>
          <el-form-item label="产品图片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" :height="'120px'" :width="'120px'" />
          </el-form-item>
          <el-form-item label="产品描述" prop="description">
            <el-input type="textarea" v-model="formData.description" placeholder="请输入产品描述" />
          </el-form-item>
        </el-collapse-item>
      </el-collapse>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
