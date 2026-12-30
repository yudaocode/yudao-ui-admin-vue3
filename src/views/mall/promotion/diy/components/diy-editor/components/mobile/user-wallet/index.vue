<!-- 用户资产 -->
<script setup lang="ts">
import type { UserWalletProperty } from './config'

defineOptions({ name: 'UserWallet' })
// 定义属性
defineProps<{ property: UserWalletProperty }>()
</script>

<template>
  <ElImage src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/walletCardStyle.png" />
</template>
