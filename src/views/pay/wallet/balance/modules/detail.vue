<script lang="ts" setup>
import WalletTransactionList from './transaction-list.vue'

const dialogVisible = ref(false)
const walletId = ref(0)

/** 打开弹窗 */
function open(id: number) {
  dialogVisible.value = true
  walletId.value = id
}

defineExpose({ open })
</script>

<template>
  <Dialog title="钱包余额明细" v-model="dialogVisible" width="800">
    <WalletTransactionList :wallet-id="walletId" />
    <template #footer>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
