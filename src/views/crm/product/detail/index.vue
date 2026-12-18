<!-- 产品详情页 -->
<script lang="ts" setup>
import type { CrmOperateLogRespVO } from '@/api/crm/operate-log'
import type { CrmProductRespVO } from '@/api/crm/product'

import { getOperateLogPage } from '@/api/crm/operate-log'
import { BizTypeEnum } from '@/utils/constants'
import { getProduct } from '@/api/crm/product'
import { OperateLog } from '@/components/operate-log'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'

import ProductDetailsHeader from './modules/header.vue'
import ProductDetailsInfo from './modules/info.vue'

defineOptions({ name: 'CrmProductDetail' })

const route = useRoute()
const message = useMessage()
const { delView } = useTagsViewStore()
const { currentRoute } = useRouter()

const id = parseId(route.params.id) as number
const loading = ref(true)
const detailData = ref<CrmProductRespVO>({} as CrmProductRespVO)
const logList = ref<CrmOperateLogRespVO[]>([])

/** 加载产品详情 */
async function getDetail(id: number) {
  loading.value = true
  try {
    detailData.value = await getProduct(id)
    await getOperateLog(id)
  } finally {
    loading.value = false
  }
}

/** 加载产品操作日志 */
async function getOperateLog(productId: number) {
  if (!productId) {
    return
  }
  const data = await getOperateLogPage({
    bizType: BizTypeEnum.CRM_PRODUCT,
    bizId: productId
  })
  logList.value = data.list
}

/** 初始化 */
onMounted(async () => {
  if (!id) {
    message.warning('参数错误，产品不能为空！')
    delView(unref(currentRoute))
    return
  }
  await getDetail(id)
})
</script>

<template>
  <ProductDetailsHeader :loading="loading" :product="detailData" @refresh="getDetail(id)" />
  <el-col>
    <el-tabs>
      <el-tab-pane label="详细资料">
        <ProductDetailsInfo :product="detailData" />
      </el-tab-pane>
      <el-tab-pane label="操作日志">
        <OperateLog :loading="loading" :log-list="logList" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
