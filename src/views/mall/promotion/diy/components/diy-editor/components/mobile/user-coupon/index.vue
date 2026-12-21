<!-- 用户卡券 -->
<script setup lang="ts">
import { UserCouponProperty } from './config'

defineOptions({ name: 'UserCoupon' })
// 定义属性
defineProps<{ property: UserCouponProperty }>()
</script>

<template>
  <ElImage src="https://shopro.sheepjs.com/admin/static/images/shop/decorate/couponCardStyle.png" />
</template>
