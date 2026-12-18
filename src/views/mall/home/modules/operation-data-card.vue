<!-- 运营数据卡片 -->
<script lang="ts" setup>
import { getSpuCount } from '@/api/mall/product/spu'
import { getWalletRechargePrice } from '@/api/mall/statistics/pay'
import { getOrderCount } from '@/api/mall/statistics/trade'
import { CardTitle } from '@/components/card'
import { fenToYuan } from '@/utils'

/** 运营数据项 */
type OperationDataItem = {
  name: string
  value: number
  routerName: string
  prefix?: string
  decimals?: number
}

defineOptions({ name: 'OperationDataCard' })

const router = useRouter()

const data = reactive<Record<string, OperationDataItem>>({
  orderUndelivered: { name: '待发货订单', value: 9, routerName: 'TradeOrder' },
  orderAfterSaleApply: { name: '退款中订单', value: 4, routerName: 'TradeAfterSale' },
  orderWaitePickUp: { name: '待核销订单', value: 0, routerName: 'TradeOrder' },
  productAlertStock: { name: '库存预警', value: 0, routerName: 'ProductSpu' },
  productForSale: { name: '上架商品', value: 0, routerName: 'ProductSpu' },
  productInWarehouse: { name: '仓库商品', value: 0, routerName: 'ProductSpu' },
  withdrawAuditing: { name: '提现待审核', value: 0, routerName: 'TradeBrokerageWithdraw' },
  rechargePrice: {
    name: '账户充值',
    value: 0.0,
    prefix: '￥',
    decimals: 2,
    routerName: 'PayWalletRecharge'
  }
})

/** 加载订单数据 */
async function getOrderData() {
  const orderCount = await getOrderCount()
  if (orderCount.undelivered != null) {
    data.orderUndelivered.value = orderCount.undelivered
  }
  if (orderCount.afterSaleApply != null) {
    data.orderAfterSaleApply.value = orderCount.afterSaleApply
  }
  if (orderCount.pickUp != null) {
    data.orderWaitePickUp.value = orderCount.pickUp
  }
  if (orderCount.auditingWithdraw != null) {
    data.withdrawAuditing.value = orderCount.auditingWithdraw
  }
}

/** 加载商品数据 */
async function getProductData() {
  const productCount = await getSpuCount()
  data.productForSale.value = productCount['0']
  data.productInWarehouse.value = productCount['1']
  data.productAlertStock.value = productCount['3']
}

/** 加载钱包充值数据 */
async function getWalletRechargeData() {
  const paySummary = await getWalletRechargePrice()
  data.rechargePrice.value = fenToYuan(paySummary.rechargePrice || 0)
}

/**
 * 跳转到对应页面
 *
 * @param routerName 路由页面组件的名称
 */
function handleClick(routerName: string) {
  router.push({ name: routerName })
}

/** 激活时刷新运营数据 */
onActivated(() => {
  getOrderData()
  getProductData()
  getWalletRechargeData()
})

/** 初始化 */
onMounted(() => {
  getOrderData()
  getProductData()
  getWalletRechargeData()
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <CardTitle title="运营数据" />
    </template>
    <div class="flex flex-row flex-wrap items-center gap-8 p-4">
      <div
        v-for="item in data"
        :key="item.name"
        class="h-20 w-20% flex flex-col cursor-pointer items-center justify-center gap-2"
        @click="handleClick(item.routerName)"
      >
        <CountTo
          :decimals="item.decimals"
          :end-val="item.value"
          :prefix="item.prefix"
          class="text-3xl"
        />
        <span class="text-center">{{ item.name }}</span>
      </div>
    </div>
  </el-card>
</template>
