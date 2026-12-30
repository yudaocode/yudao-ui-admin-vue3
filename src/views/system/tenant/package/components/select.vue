<script lang="ts" setup>
import type { TenantPackageSimpleRespVO } from '@/api/system/tenant/package'

import { getSimpleTenantPackageList } from '@/api/system/tenant/package'
import { buildStatusOptions } from '@/utils/format'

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
const options = computed(() => buildStatusOptions(packageList.value)) // 停用项置底并禁用
const selectValue = computed({
  get: () => props.modelValue,
  set: (value) => emit('update:modelValue', value)
})

/** 格式化选中值 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return packageList.value.find((item) => item.id === id)?.name ?? ''
}

/** 初始化 */
onMounted(async () => {
  packageList.value = await getSimpleTenantPackageList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <ElSelect v-bind="$attrs" v-model="selectValue" :placeholder="placeholder" class="w-1/1">
    <ElOption
      v-for="item in options"
      :key="item.id"
      :label="item.name"
      :value="item.id"
      :disabled="item.disabled"
    />
  </ElSelect>
</template>
