<script setup lang="ts">
import { useVModel } from '@vueuse/core'

import { UserCardProperty } from './config'
import ComponentContainerProperty from '../../component-container-property.vue'

// 用户卡片属性面板
defineOptions({ name: 'UserCardProperty' })

const props = defineProps<{ modelValue: UserCardProperty }>()
const emit = defineEmits<{ 'update:modelValue': [value: UserCardProperty] }>()
const formData = useVModel(props, 'modelValue', emit)
</script>

<template>
  <ComponentContainerProperty v-model="formData.style" />
</template>
