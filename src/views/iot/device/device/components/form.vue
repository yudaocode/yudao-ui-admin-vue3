<!-- 设备新增和编辑表单 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotDeviceSaveReqVO } from '@/api/iot/device/device'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { createDevice, getDevice, updateDevice } from '@/api/iot/device/device'
import { getSimpleDeviceGroupList } from '@/api/iot/device/group'
import { getSimpleProductList } from '@/api/iot/product/product'
import { MapDialog } from '@/components/map'
import { ImageUpload } from '@/components/upload'

defineOptions({ name: 'IoTDeviceForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formType = ref('') // 表单类型：create 新增；update 编辑
const title = computed(() => `${formType.value === 'update' ? '编辑' : '新增'}设备`)
const formLoading = ref(false)
const formData = ref<
  Omit<Partial<IotDeviceSaveReqVO>, 'latitude' | 'longitude'> & {
    deviceType?: number
    latitude?: number | string
    longitude?: number | string
  }
>({
  id: undefined,
  productId: undefined,
  deviceName: undefined,
  nickname: undefined,
  picUrl: undefined,
  deviceType: undefined as number | undefined,
  serialNumber: undefined,
  longitude: undefined as number | string | undefined,
  latitude: undefined as number | string | undefined,
  groupIds: [] as number[]
})

const formRules = reactive({
  productId: [{ required: true, message: '产品不能为空', trigger: 'blur' }],
  deviceName: [
    { required: true, message: 'DeviceName 不能为空', trigger: 'blur' },
    {
      pattern: /^[a-zA-Z0-9_.\-:@]{4,32}$/,
      message:
        '支持英文字母、数字、下划线（_）、中划线（-）、点号（.）、半角冒号（:）和特殊字符@，长度限制为 4~32 个字符',
      trigger: 'blur'
    }
  ],
  nickname: [
    {
      validator: (_rule, value: any) => {
        if (value === undefined || value === null) {
          return Promise.resolve()
        }
        const length = value.replace(/[\u4e00-\u9fa5\u3040-\u30ff]/g, 'aa').length
        if (length < 4 || length > 64) {
          return Promise.reject(new Error('备注名称长度限制为 4~64 个字符，中文及日文算 2 个字符'))
        }
        if (!/^[\u4e00-\u9fa5\u3040-\u30ff_a-zA-Z0-9]+$/.test(value)) {
          return Promise.reject(
            new Error('备注名称只能包含中文、英文字母、日文、数字和下划线（_）')
          )
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ],
  serialNumber: [
    {
      pattern: /^[a-zA-Z0-9-_]+$/,
      message: '序列号只能包含字母、数字、中划线和下划线',
      trigger: 'blur'
    }
  ],
  longitude: [
    {
      validator: (_rule: any, value: any) => {
        if (value !== undefined && value !== null && value !== '') {
          const num = Number(value)
          if (isNaN(num)) {
            return Promise.reject(new Error('经度必须是有效数字'))
          }
          if (num < -180 || num > 180) {
            return Promise.reject(new Error('经度范围为 -180 到 180'))
          }
          if (!formData.value.latitude && formData.value.latitude !== 0) {
            return Promise.reject(new Error('请同时填写纬度'))
          }
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ],
  latitude: [
    {
      validator: (_rule: any, value: any) => {
        if (value !== undefined && value !== null && value !== '') {
          const num = Number(value)
          if (isNaN(num)) {
            return Promise.reject(new Error('纬度必须是有效数字'))
          }
          if (num < -90 || num > 90) {
            return Promise.reject(new Error('纬度范围为 -90 到 90'))
          }
          if (!formData.value.longitude && formData.value.longitude !== 0) {
            return Promise.reject(new Error('请同时填写经度'))
          }
        }
        return Promise.resolve()
      },
      trigger: 'blur'
    }
  ]
})
const formRef = ref<FormInstance>()
const mapDialogRef = ref<InstanceType<typeof MapDialog>>()
const products = ref<IotProductRespVO[]>([])
const deviceGroups = ref<any[]>([])

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  formType.value = type
  resetForm()
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getDevice(id)
    } finally {
      formLoading.value = false
    }
  }

  // 加载产品和设备分组选项
  products.value = await getSimpleProductList()
  deviceGroups.value = await getSimpleDeviceGroupList()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef.value) return
  const valid = await formRef.value.validate(() => undefined)
  if (!valid) return
  formLoading.value = true
  try {
    // 提交请求
    const data = formData.value as IotDeviceSaveReqVO
    if (formType.value === 'create') {
      await createDevice(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateDevice(data)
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
  formData.value = {
    id: undefined,
    productId: undefined,
    deviceName: undefined,
    nickname: undefined,
    picUrl: undefined,
    deviceType: undefined,
    serialNumber: undefined,
    longitude: undefined,
    latitude: undefined,
    groupIds: []
  }
  formRef.value?.resetFields()
}

/** 切换产品时同步设备类型 */
function handleProductChange(productId: number) {
  if (!productId) {
    formData.value.deviceType = undefined
    return
  }
  const product = products.value?.find((item) => item.id === productId)
  formData.value.deviceType = product?.deviceType
}

/** 打开地图选择弹窗 */
function openMapDialog() {
  // 0 是合法经纬度；空白和非数字输入视为未填写
  const longitude = String(formData.value.longitude ?? '').trim()
  const latitude = String(formData.value.latitude ?? '').trim()
  const longitudeValue = longitude ? Number(longitude) : NaN
  const latitudeValue = latitude ? Number(latitude) : NaN
  mapDialogRef.value?.open(
    Number.isFinite(longitudeValue) ? longitudeValue : undefined,
    Number.isFinite(latitudeValue) ? latitudeValue : undefined
  )
}

/** 处理地图选择确认 */
function handleMapConfirm(data: { longitude: string; latitude: string; address: string }) {
  formData.value.longitude = data.longitude
  formData.value.latitude = data.latitude
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <el-form-item label="产品" prop="productId">
        <el-select
          v-model="formData.productId"
          placeholder="请选择产品"
          :disabled="formType === 'update'"
          clearable
          @change="handleProductChange"
        >
          <el-option
            v-for="product in products"
            :key="product.id"
            :label="product.name"
            :value="product.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="DeviceName" prop="deviceName">
        <el-input
          v-model="formData.deviceName"
          placeholder="请输入 DeviceName"
          :disabled="formType === 'update'"
        />
      </el-form-item>

      <el-collapse>
        <el-collapse-item title="更多配置">
          <el-form-item label="备注名称" prop="nickname">
            <el-input v-model="formData.nickname" placeholder="请输入备注名称" />
          </el-form-item>
          <el-form-item label="设备图片" prop="picUrl">
            <ImageUpload v-model="formData.picUrl" :height="'120px'" :width="'120px'" />
          </el-form-item>
          <el-form-item label="设备分组" prop="groupIds">
            <el-select v-model="formData.groupIds" placeholder="请选择设备分组" multiple clearable>
              <el-option
                v-for="group in deviceGroups"
                :key="group.id"
                :label="group.name"
                :value="group.id"
              />
            </el-select>
          </el-form-item>
          <el-form-item label="设备序列号" prop="serialNumber">
            <el-input v-model="formData.serialNumber" placeholder="请输入设备序列号" />
          </el-form-item>
          <el-form-item label="设备位置" prop="longitude">
            <div class="flex items-center gap-2 w-full">
              <el-input v-model="formData.longitude" placeholder="经度" class="flex-1">
                <template #prepend>经度</template>
              </el-input>
              <el-input v-model="formData.latitude" placeholder="纬度" class="flex-1">
                <template #prepend>纬度</template>
              </el-input>
              <el-button type="primary" @click="openMapDialog">坐标拾取</el-button>
            </div>
          </el-form-item>
        </el-collapse-item>
      </el-collapse>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
  <!-- 地图选择弹窗 -->
  <MapDialog ref="mapDialogRef" @confirm="handleMapConfirm" />
</template>
