<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { UserOrderProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 用户订单属性面板
defineOptions({ name: 'UserOrderProperty' })

const props = defineProps<{ modelValue: UserOrderProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: UserOrderProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style" />
</template>
