<script lang="ts" setup>
import type {
  PayWalletTransactionPageReqVO,
  PayWalletTransactionRespVO
} from '@/api/pay/wallet/transaction'

import { getWalletTransactionPage } from '@/api/pay/wallet/transaction'
import { formatFenToYuan } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'UserBalanceList' })

const props = defineProps<{ walletId?: number }>()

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
    queryParams.walletId = props.walletId as any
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
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="编号" prop="id" />
      <ElTableColumn align="center" label="关联业务标题" prop="title" />
      <ElTableColumn align="center" label="交易金额" prop="price">
        <template #default="{ row }"> {{ formatFenToYuan(row.price) }} 元</template>
      </ElTableColumn>
      <ElTableColumn align="center" label="钱包余额" prop="balance">
        <template #default="{ row }"> {{ formatFenToYuan(row.balance) }} 元</template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="交易时间"
        prop="createTime"
        width="180px"
      />
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
