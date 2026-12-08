<template>
  <ProductDetailsHeader :loading="loading" :product="product" @refresh="() => getProductData(id)" />
  <el-col>
    <el-tabs v-model="activeTab">
      <el-tab-pane label="产品信息" name="info">
        <ProductDetailsInfo v-if="activeTab === 'info'" :product="product" />
      </el-tab-pane>
      <el-tab-pane label="物模型（功能定义）" lazy name="thingModel">
        <IoTProductThingModel ref="thingModelRef" />
      </el-tab-pane>
      <el-tab-pane label="数据解析" lazy name="script">
        <ProductDetailsScript :product="product" @refresh="refreshProductData" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
<script lang="ts" setup>
import { parseId } from '@/utils/id'

import type { IotProductRespVO } from '@/api/iot/product/product'
import { getProduct } from '@/api/iot/product/product'
import { getDeviceCount } from '@/api/iot/device/device'
import ProductDetailsHeader from './modules/header.vue'
import ProductDetailsInfo from './modules/info.vue'
import ProductDetailsScript from './modules/script.vue'
import IoTProductThingModel from '@/views/iot/thingmodel/index.vue'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { useRouter } from 'vue-router'
import { IOT_PROVIDE_KEY } from '@/views/iot/utils/constants'

defineOptions({ name: 'IoTProductDetail' })

const { delView } = useTagsViewStore() // 视图操作
const { currentRoute } = useRouter()

const route = useRoute()
const message = useMessage()
const id = parseId(route.params.id) as number // 编号
const loading = ref(true) // 加载中
const product = ref<IotProductRespVO>({} as IotProductRespVO) // 详情
const activeTab = ref('info') // 默认为 info 标签页

provide(IOT_PROVIDE_KEY.PRODUCT, product) // 提供产品信息给产品信息详情页的所有子组件

/** 获取详情 */
const getProductData = async (id: number) => {
  loading.value = true
  try {
    product.value = await getProduct(id)
  } finally {
    loading.value = false
  }
}

/** 刷新详情（保留已查询的设备数量），用于数据解析脚本保存、启停后 */
const refreshProductData = async () => {
  const deviceCount = product.value.deviceCount
  await getProductData(id)
  product.value.deviceCount = deviceCount
}

/** 查询设备数量 */
const loadDeviceCount = async (productId: number) => {
  try {
    return await getDeviceCount(productId)
  } catch (error) {
    console.error('Error fetching device count:', error, 'productId:', productId)
    return 0
  }
}

/** 初始化 */
onMounted(async () => {
  if (!id) {
    message.warning('参数错误，产品不能为空！')
    delView(unref(currentRoute))
    return
  }
  await getProductData(id)
  // 处理 tab 参数
  const { tab } = route.query
  if (tab) {
    activeTab.value = tab as string
  }
  // 查询设备数量
  if (product.value.id) {
    product.value.deviceCount = await loadDeviceCount(product.value.id)
  }
})
</script>
