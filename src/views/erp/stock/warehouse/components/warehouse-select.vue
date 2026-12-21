<!-- 仓库下拉：选项由组件维护，加载时机由调用方通过 load 控制 -->
<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'

defineOptions({ name: 'ErpWarehouseSelect' })

const modelValue = defineModel<number>()

const warehouseList = ref<ErpWarehouseRespVO[]>([])

/** 加载仓库精简列表 */
async function load() {
  warehouseList.value = await getSimpleWarehouseList()
}

defineExpose({ load })
</script>

<template>
  <ElSelect v-model="modelValue" clearable filterable placeholder="请选择仓库">
    <ElOption v-for="item in warehouseList" :key="item.id" :label="item.name" :value="item.id" />
  </ElSelect>
</template>
