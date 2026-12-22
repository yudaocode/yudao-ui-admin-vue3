<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import { getSimpleDeviceList } from '@/api/iot/device/device'
import { getSimpleProductList } from '@/api/iot/product/product'
import { getThingModelList } from '@/api/iot/thing-model'
import { IotDeviceMessageMethodEnum, IoTThingModelTypeEnum } from '@/utils/constants'

const message = useMessage()

const formData = ref<any[]>([])
const productList = ref<any[]>([])
const deviceList = ref<any[]>([])
const thingModelCache = ref<Map<number, any[]>>(new Map()) // 缓存物模型数据，key 为 productId
const formRules = reactive({
  productId: [{ required: true, message: '产品不能为空', trigger: 'change' }],
  deviceId: [{ required: true, message: '设备不能为空', trigger: 'change' }],
  method: [{ required: true, message: '消息方法不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

const upstreamMethods = computed(() =>
  Object.values(IotDeviceMessageMethodEnum).filter((item) => item.upstream)
)

/** 根据产品编号过滤设备 */
function getFilteredDevices(productId: number) {
  if (!productId) {
    return []
  }
  return deviceList.value.filter((device: any) => device.productId === productId)
}

/** 判断是否需要显示标识符选择器 */
function shouldShowIdentifierSelect(row: any) {
  return [
    IotDeviceMessageMethodEnum.EVENT_POST.method,
    IotDeviceMessageMethodEnum.PROPERTY_POST.method
  ].includes(row.method)
}

/** 获取标识符留空时的提示：留空表示转发全部 */
function getIdentifierPlaceholder(row: any) {
  return row.method === IotDeviceMessageMethodEnum.EVENT_POST.method ? '全部事件' : '全部属性'
}

/** 获取物模型选项 */
function getThingModelOptions(row: any) {
  if (!row.productId || !shouldShowIdentifierSelect(row)) {
    return []
  }
  const thingModels: any[] = thingModelCache.value.get(row.productId) || []
  let filteredModels: any[] = []
  if (row.method === IotDeviceMessageMethodEnum.EVENT_POST.method) {
    filteredModels = thingModels.filter((item: any) => item.type === IoTThingModelTypeEnum.EVENT)
  } else if (row.method === IotDeviceMessageMethodEnum.PROPERTY_POST.method) {
    filteredModels = thingModels.filter((item: any) => item.type === IoTThingModelTypeEnum.PROPERTY)
  }
  return filteredModels.map((item: any) => ({
    label: `${item.name} (${item.identifier})`,
    value: item.identifier
  }))
}

/** 加载产品列表 */
async function loadProductList() {
  try {
    productList.value = await getSimpleProductList()
  } catch (error) {
    console.error('加载产品列表失败:', error)
  }
}

/** 加载设备列表 */
async function loadDeviceList() {
  try {
    deviceList.value = await getSimpleDeviceList()
  } catch (error) {
    console.error('加载设备列表失败:', error)
  }
}

/** 加载产品的物模型 */
async function loadThingModel(productId: number) {
  // 已缓存，无需重复加载
  if (thingModelCache.value.has(productId)) {
    return
  }
  try {
    const thingModels = await getThingModelList({ productId })
    thingModelCache.value.set(productId, thingModels)
  } catch (error) {
    console.error('加载物模型失败:', error)
  }
}

/** 处理产品变化 */
async function handleProductChange(row: any, _index: number) {
  row.deviceId = 0
  row.method = undefined
  row.identifier = undefined
  row.identifierLoading = false
}

/** 处理消息方法变化 */
async function handleMethodChange(row: any, _index: number) {
  // 清空标识符
  row.identifier = undefined
  // 需要标识符时加载物模型
  if (shouldShowIdentifierSelect(row) && row.productId) {
    row.identifierLoading = true
    try {
      await loadThingModel(row.productId)
    } finally {
      row.identifierLoading = false
    }
  }
}

/** 添加数据源 */
function handleAdd() {
  const row = {
    productId: undefined,
    deviceId: undefined,
    method: undefined,
    identifier: undefined,
    identifierLoading: false
  }
  formData.value.push(row)
}

/** 移除数据源 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

/** 校验表单 */
async function validate() {
  if (formData.value.length === 0) {
    message.error('请至少添加一条数据源配置')
    return false
  }
  return (await formRef.value?.validate(() => undefined)) ?? false
}

/** 获取表单值 */
function getData() {
  return formData.value
}

/** 设置表单值 */
function setData(data: any[]) {
  // 确保每个项都有必要的字段
  formData.value = (data || []).map((item) => ({
    ...item,
    identifierLoading: false
  }))
  // 为已有数据预加载物模型
  data?.forEach(async (item) => {
    if (item.productId && shouldShowIdentifierSelect(item)) {
      await loadThingModel(item.productId)
    }
  })
}

/** 初始化 */
onMounted(async () => {
  await Promise.all([loadProductList(), loadDeviceList()])
})

defineExpose({ validate, getData, setData })
</script>

<template>
  <ElForm
    ref="formRef"
    :model="formData"
    :rules="formRules"
    label-width="0px"
    :inline-message="true"
  >
    <ElTable :data="formData" class="-mt-10px">
      <ElTableColumn label="产品" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.productId`" :rules="formRules.productId" class="mb-0px!">
            <ElSelect
              v-model="row.productId"
              placeholder="请选择产品"
              @change="handleProductChange(row, $index)"
              clearable
              filterable
              style="width: 100%"
            >
              <ElOption
                v-for="product in productList"
                :key="product.id"
                :label="product.name"
                :value="product.id"
              />
            </ElSelect>
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="设备" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.deviceId`" :rules="formRules.deviceId" class="mb-0px!">
            <ElSelect
              v-model="row.deviceId"
              placeholder="请选择设备"
              clearable
              filterable
              style="width: 100%"
            >
              <ElOption label="全部设备" :value="0" />
              <ElOption
                v-for="device in getFilteredDevices(row.productId)"
                :key="device.id"
                :label="device.deviceName"
                :value="device.id"
              />
            </ElSelect>
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="消息" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.method`" :rules="formRules.method" class="mb-0px!">
            <ElSelect
              v-model="row.method"
              placeholder="请选择消息"
              @change="handleMethodChange(row, $index)"
              clearable
              filterable
              style="width: 100%"
            >
              <ElOption
                v-for="method in upstreamMethods"
                :key="method.method"
                :label="method.name"
                :value="method.method"
              />
            </ElSelect>
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="标识符" min-width="200">
        <template #default="{ row, $index }">
          <ElFormItem :prop="`${$index}.identifier`" class="mb-0px!">
            <ElSelect
              v-if="shouldShowIdentifierSelect(row)"
              v-model="row.identifier"
              :placeholder="getIdentifierPlaceholder(row)"
              clearable
              filterable
              style="width: 100%"
              v-loading="row.identifierLoading"
            >
              <ElOption
                v-for="item in getThingModelOptions(row)"
                :key="item.value"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="60">
        <template #default="{ $index }">
          <ElButton @click="handleRemove($index)" link type="danger">—</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <ElRow justify="center" class="mt-3">
      <ElButton @click="handleAdd" type="primary" plain round>+ 添加数据源</ElButton>
    </ElRow>
  </ElForm>
</template>
