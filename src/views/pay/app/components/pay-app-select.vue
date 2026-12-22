<!-- 支付应用选择框 -->
<script lang="ts" setup>
import type { PayAppSimpleRespVO } from '@/api/pay/app'

import { getSimpleAppList } from '@/api/pay/app'

defineOptions({ name: 'PayAppSelect' })

const props = defineProps<{
  modelValue?: number | null // 选中的支付应用编号
}>()
const emit = defineEmits<{ 'update:modelValue': [value: number | undefined] }>()

const appId = computed({
  get() {
    return props.modelValue
  },
  set(value: number | undefined) {
    emit('update:modelValue', value)
  }
})
const appOptions = ref<PayAppSimpleRespVO[]>([])

/** 加载支付应用列表：由父页在自身列表加载成功后调用，失败时向调用方抛出 */
async function loadAppList() {
  appOptions.value = await getSimpleAppList()
}

/** 格式化选中值 */
function format(value?: number | null) {
  const id = arguments.length > 0 ? value : props.modelValue
  return appOptions.value.find((item) => item.id === id)?.name ?? ''
}

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, loadAppList })
</script>

<template>
  <ElSelect v-model="appId" placeholder="请选择支付应用" clearable class="!w-240px">
    <ElOption v-for="item in appOptions" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
