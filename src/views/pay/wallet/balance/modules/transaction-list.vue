<script lang="ts" setup>
import type {
  PayWalletTransactionPageReqVO,
  PayWalletTransactionRespVO
} from '@/api/pay/wallet/transaction'

import { getWallet } from '@/api/pay/wallet/balance'
import { getWalletTransactionPage } from '@/api/pay/wallet/transaction'
import { formatFenToYuan } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'WalletTransactionList' })
const props = defineProps<{
  walletId?: number
  userId?: number
}>()

const loading = ref(true)
const total = ref(0)
const list = ref<PayWalletTransactionRespVO[]>([])
const queryParams = reactive<PayWalletTransactionPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  walletId: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    // 按用户查询时，先查出用户的钱包编号
    if (props.userId) {
      const wallet = await getWallet({ userId: props.userId })
      queryParams.walletId = wallet.id
    } else {
      queryParams.walletId = props.walletId
    }
    const data = await getWalletTransactionPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column align="center" label="编号" prop="id" />
      <el-table-column align="center" label="钱包编号" prop="walletId" />
      <el-table-column align="center" label="关联业务标题" prop="title" />
      <el-table-column align="center" label="交易金额" prop="price">
        <template #default="{ row }"> {{ formatFenToYuan(row.price) }} 元</template>
      </el-table-column>
      <el-table-column align="center" label="钱包余额" prop="balance">
        <template #default="{ row }"> {{ formatFenToYuan(row.balance) }} 元</template>
      </el-table-column>
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="交易时间"
        prop="createTime"
        width="180px"
      />
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
