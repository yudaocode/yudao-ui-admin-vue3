<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { UserCouponProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 用户卡券属性面板
defineOptions({ name: 'UserCouponProperty' })

const props = defineProps<{ modelValue: UserCouponProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: UserCouponProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style" />
</template>
