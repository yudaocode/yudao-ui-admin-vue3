<script lang="ts" setup>
import WalletTransactionList from './transaction-list.vue'

const dialogVisible = ref(false)
const walletId = ref(0)

/** 打开弹窗 */
function open(id: number) {
  dialogVisible.value = true
  walletId.value = id
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="钱包余额明细" v-model="dialogVisible" width="800">
    <WalletTransactionList :wallet-id="walletId" />
    <template #footer>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
