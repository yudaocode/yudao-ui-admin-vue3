<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { UserWalletProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 用户资产属性面板
defineOptions({ name: 'UserWalletProperty' })

const props = defineProps<{ modelValue: UserWalletProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: UserWalletProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style" />
</template>
