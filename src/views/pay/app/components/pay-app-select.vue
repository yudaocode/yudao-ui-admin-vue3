<template>
  <el-select v-model="appId" placeholder="请选择应用信息" clearable class="!w-240px">
    <el-option v-for="item in appOptions" :key="item.id" :label="item.name" :value="item.id" />
  </el-select>
</template>
<script lang="ts" setup>
import type { PayAppRespVO } from '@/api/pay/app'
import { getAppList } from '@/api/pay/app'

/** 支付应用选择框 */
defineOptions({ name: 'PayAppSelect' })

const props = defineProps<{
  modelValue?: number | null // 选中的支付应用编号
}>()
const emit = defineEmits(['update:modelValue'])

const appId = computed({
  get() {
    return props.modelValue
  },
  set(value: any) {
    emit('update:modelValue', value)
  }
})

const appOptions = ref<PayAppRespVO[]>([]) // 支付应用列表

/** 加载支付应用列表：由父页在自身列表加载成功后调用，失败时向调用方抛出 */
const loadAppList = async () => {
  appOptions.value = await getAppList()
}

defineExpose({ loadAppList }) // 提供 loadAppList 方法，由父页决定加载时机
</script>
