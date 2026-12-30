<!-- 用户订单 -->
<script setup lang="ts">
import type { UserOrderProperty } from './config'

defineOptions({ name: 'UserOrder' })
// 定义属性
defineProps<{ property: UserOrderProperty }>()
</script>

<template>
  <ElImage src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/orderCardStyle.png" />
</template>
