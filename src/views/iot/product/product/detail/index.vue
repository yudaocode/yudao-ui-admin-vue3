<!-- 产品详情页 -->
<script lang="ts" setup>
import type { IotProductRespVO } from '@/api/iot/product/product'

import { useRouter } from 'vue-router'

import { getDeviceCount } from '@/api/iot/device/device'
import { getProduct } from '@/api/iot/product/product'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import IoTProductThingModel from '@/views/iot/thing-model/index.vue'
import { IOT_PROVIDE_KEY } from '@/views/iot/utils'

import ProductDetailsHeader from './modules/header.vue'
import ProductDetailsInfo from './modules/info.vue'
import ProductDetailsScript from './modules/script.vue'

defineOptions({ name: 'IoTProductDetail' })

const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()
const route = useRoute()
const message = useMessage()

const id = parseId(route.params.id) as number
const loading = ref(true)
const detailData = ref<IotProductRespVO & { deviceCount?: number }>() // 设备数量单独查询后填充
const activeTab = ref('info') // 当前标签页，默认 info

/** 提供产品信息给产品详情页的所有子组件 */
provide(IOT_PROVIDE_KEY.PRODUCT, detailData)

/** 加载产品详情 */
async function getDetail(id: number) {
  loading.value = true
  try {
    const data = await getProduct(id)
    if (!data) {
      detailData.value = undefined
      message.warning('产品不存在')
      delView(unref(currentRoute))
      return
    }
    detailData.value = data
  } finally {
    loading.value = false
  }
}

/** 刷新产品详情，保留已查询的设备数量 */
async function refreshProductData() {
  const deviceCount = detailData.value?.deviceCount
  await getDetail(id)
  if (detailData.value?.id) {
    detailData.value.deviceCount = deviceCount
  }
}

/** 查询设备数量 */
async function loadDeviceCount(productId: number) {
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
  await getDetail(id)
  // 处理 tab 参数
  const { tab } = route.query
  if (tab) {
    activeTab.value = tab as string
  }
  // 查询设备数量
  if (detailData.value?.id) {
    detailData.value.deviceCount = await loadDeviceCount(detailData.value.id)
  }
})
</script>

<template>
  <ProductDetailsHeader
    v-if="detailData?.id"
    :loading="loading"
    :product="detailData"
    @refresh="refreshProductData"
  />
  <ElCol>
    <ElTabs v-model="activeTab">
      <ElTabPane label="产品信息" name="info">
        <ProductDetailsInfo v-if="activeTab === 'info' && detailData" :product="detailData" />
      </ElTabPane>
      <ElTabPane label="物模型（功能定义）" lazy name="thingModel">
        <IoTProductThingModel v-if="detailData" ref="thingModelRef" />
      </ElTabPane>
      <ElTabPane label="数据解析" lazy name="script">
        <ProductDetailsScript
          v-if="detailData?.id"
          :product="detailData"
          @refresh="refreshProductData"
        />
      </ElTabPane>
    </ElTabs>
  </ElCol>
</template>
