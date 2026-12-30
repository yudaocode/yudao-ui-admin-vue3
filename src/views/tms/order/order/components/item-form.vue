<!-- TMS 货物明细编辑表格：运输订单、货主自助下单共用 -->
<script lang="ts" setup>
import type { TmsOrderItemSaveReqVO } from '@/api/tms/order'

import { formatCount } from '@/utils/number'

defineOptions({ name: 'TmsOrderItemForm' })
withDefaults(
  defineProps<{
    prop?: string // 明细在表单中的字段名，用于校验
    simple?: boolean // 是否隐藏货值、物料编码
  }>(),
  { prop: 'items' }
)

const items = defineModel<TmsOrderItemSaveReqVO[]>({ required: true }) // 金额以元为单位

const summary = computed(() => {
  const count = items.value.reduce((sum, item) => sum + (item.count || 0), 0)
  const weight = items.value.reduce((sum, item) => sum + (item.weight || 0), 0)
  const volume = items.value.reduce((sum, item) => sum + (item.volume || 0), 0)
  return `${formatCount(count, 0)} 件 / ${formatCount(weight)} 吨 / ${formatCount(volume)} 方`
})

/** 添加货物行 */
function handleAdd() {
  items.value.push({ goodsName: '', count: 1, weight: 0, volume: 0 })
}

/** 移除货物行 */
function handleRemove(index: number) {
  items.value.splice(index, 1)
}
</script>

<template>
  <div class="w-1/1">
    <ElTable :data="items" border>
      <ElTableColumn align="center" label="序号" type="index" width="55" />
      <ElTableColumn label="货物名称" min-width="150">
        <template #default="{ row, $index }">
          <ElFormItem
            :prop="`${prop}.${$index}.goodsName`"
            :rules="[{ required: true, message: '货物名称不能为空', trigger: 'blur' }]"
            class="!mb-0"
            label-width="0"
          >
            <ElInput v-model="row.goodsName" maxlength="128" placeholder="请输入货物名称" />
          </ElFormItem>
        </template>
      </ElTableColumn>
      <ElTableColumn label="规格型号" width="120">
        <template #default="{ row }">
          <ElInput v-model="row.goodsStandard" maxlength="128" placeholder="规格" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="包装" width="90">
        <template #default="{ row }">
          <ElInput v-model="row.packageType" maxlength="32" placeholder="包装" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="件数" width="100">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.count"
            :controls="false"
            :min="0"
            :precision="0"
            class="!w-1/1"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="重量(吨)" width="110">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.weight"
            :controls="false"
            :min="0"
            :precision="3"
            class="!w-1/1"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="体积(方)" width="110">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.volume"
            :controls="false"
            :min="0"
            :precision="3"
            class="!w-1/1"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="!simple" label="货值(元)" width="115">
        <template #default="{ row }">
          <ElInputNumber
            v-model="row.amount"
            :controls="false"
            :min="0"
            :precision="2"
            class="!w-1/1"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn v-if="!simple" label="物料编码" width="120">
        <template #default="{ row }">
          <ElInput v-model="row.goodsCode" maxlength="64" placeholder="外部编码" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" fixed="right" label="操作" width="65">
        <template #default="{ $index }">
          <ElButton :disabled="items.length === 1" link type="danger" @click="handleRemove($index)">
            移除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <div class="mt-8px flex items-center justify-between">
      <ElButton plain type="primary" @click="handleAdd">
        <Icon class="mr-5px" icon="ep:plus" />
        添加货物行
      </ElButton>
      <span>自动汇总：{{ summary }}</span>
    </div>
  </div>
</template>
