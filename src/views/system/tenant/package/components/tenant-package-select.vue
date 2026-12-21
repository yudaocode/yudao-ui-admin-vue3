<script lang="ts" setup>
import type { TenantPackageSimpleRespVO } from '@/api/system/tenant/package'

import { getSimpleTenantPackageList } from '@/api/system/tenant/package'

defineOptions({ name: 'SystemTenantPackageSelect', inheritAttrs: false })

const props = withDefaults(
  defineProps<{
    modelValue?: number
    placeholder?: string
  }>(),
  {
    placeholder: '请选择租户套餐'
  }
)
const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const packageList = ref<TenantPackageSimpleRespVO[]>([])
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 初始化 */
onMounted(async () => {
  packageList.value = await getSimpleTenantPackageList()
})
</script>

<template>
  <el-select v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <el-option v-for="item in packageList" :key="item.id" :label="item.name" :value="item.id" />
  </el-select>
</template>
