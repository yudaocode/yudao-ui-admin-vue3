<!-- 跟进记录：关联商机列表 -->
<script lang="ts" setup>
import { yuanFormatter } from '@/utils'

type FollowUpBusiness = {
  id: number // 商机编号
  name: string // 商机名称
  totalPrice?: number // 商机金额
  customerName?: string // 客户名称
  statusTypeName?: string // 商机组
  statusName?: string // 商机阶段
}

const props = defineProps<{
  businesses: FollowUpBusiness[] // 关联的商机
}>()

const formData = ref<FollowUpBusiness[]>([])

/** 移除商机 */
function handleRemove(index: number) {
  formData.value.splice(index, 1)
}

watch(
  () => props.businesses,
  async (val) => {
    formData.value = val
  },
  { immediate: true }
)
</script>

<template>
  <ElTable :data="formData" :show-overflow-tooltip="true" :stripe="true" height="120">
    <ElTableColumn label="商机名称" fixed="left" align="center" prop="name" />
    <ElTableColumn label="商机金额" align="center" prop="totalPrice" :formatter="yuanFormatter" />
    <ElTableColumn label="客户名称" align="center" prop="customerName" />
    <ElTableColumn label="商机组" align="center" prop="statusTypeName" />
    <ElTableColumn label="商机阶段" align="center" prop="statusName" />
    <ElTableColumn align="center" fixed="right" label="操作" width="80">
      <template #default="{ $index }">
        <ElButton link type="danger" @click="handleRemove($index)"> 移除</ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
