<!-- 仓库下拉：选项由组件维护，加载时机由调用方通过 load 控制 -->
<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'

import { getWarehouseSimpleList } from '@/api/erp/stock/warehouse'

defineOptions({ name: 'ErpWarehouseSelect' })

const modelValue = defineModel<number>()

const warehouseList = ref<ErpWarehouseRespVO[]>([])

/** 加载仓库精简列表 */
async function load() {
  warehouseList.value = await getWarehouseSimpleList()
}

defineExpose({ load })
</script>

<template>
  <el-select v-model="modelValue" clearable filterable placeholder="请选择仓库">
    <el-option v-for="item in warehouseList" :key="item.id" :label="item.name" :value="item.id" />
  </el-select>
</template>
