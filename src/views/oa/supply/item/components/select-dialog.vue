<script setup lang="ts">
import type { OaSupplyItemRespVO } from '@/api/oa/supply/item'
import { getSupplyItemSelectPage } from '@/api/oa/supply/item'
import { DICT_TYPE } from '@/utils/constants'

defineOptions({ name: 'OaSupplyItemSelectDialog' })

const dialogVisible = ref(false) // 弹窗是否展示
const loading = ref(false) // 列表加载中
const list = ref<OaSupplyItemRespVO[]>([]) // 物品列表
const total = ref(0) // 列表总数
const queryParams = reactive({ pageNo: 1, pageSize: 10, name: '' }) // 查询条件
const emit = defineEmits<{ select: [item: OaSupplyItemRespVO] }>() // 选择结果

/** 打开弹窗 */
function open() {
  dialogVisible.value = true
  queryParams.name = ''
  handleQuery()
}

/** 查询可选物品 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSupplyItemSelectPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 选择物品 */
function handleSelect(item: OaSupplyItemRespVO) {
  emit('select', item)
  dialogVisible.value = false
}

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="选择办公用品" width="850px">
    <!-- 搜索工作栏 -->
    <ElForm :inline="true" :model="queryParams" class="-mb-15px">
      <ElFormItem label="物品名称">
        <ElInput
          v-model="queryParams.name"
          clearable
          placeholder="请输入物品名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
      </ElFormItem>
    </ElForm>
    <!-- 可选物品 -->
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="物品名称" prop="name" min-width="150" />
      <ElTableColumn label="规格型号" prop="model" min-width="110" />
      <ElTableColumn label="计量单位" prop="unit" width="90" />
      <ElTableColumn label="管理类型" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SUPPLY_MANAGE_TYPE" :value="row.manageType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="库存数量" prop="stockQuantity" width="95" />
      <ElTableColumn label="操作" width="80">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleSelect(row)">选择</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      class="!float-none justify-end"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </Dialog>
</template>
