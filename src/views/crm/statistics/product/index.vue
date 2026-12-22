<!-- 产品分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmStatisticsProductReqVO } from '@/api/crm/statistics/product'

import { getProductCategoryList } from '@/api/crm/product/category'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'
import { ProductSelect } from '@/views/crm/product/components'

import { DeptUserSelect } from '../components'
import ProductCategorySummary from './modules/product-category-summary.vue'
import ProductSalesList from './modules/product-sales-list.vue'

defineOptions({ name: 'CrmStatisticsProduct' })

const queryParams = reactive<CrmStatisticsProductReqVO>({
  deptId: useUserStore().getUser.deptId,
  userId: undefined,
  categoryId: undefined,
  productId: undefined,
  times: [
    formatDateTime(beginOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24 * 30))),
    formatDateTime(endOfDay(new Date(new Date().getTime() - 3600 * 1000 * 24)))
  ]
})
const queryFormRef = ref<FormInstance>()
const productCategoryList = ref<any[]>([]) // 产品分类树

const activeTab = ref('productSalesList')
const productSalesListRef = ref<InstanceType<typeof ProductSalesList>>()
const productCategorySummaryRef = ref<InstanceType<typeof ProductCategorySummary>>()

/** 搜索：刷新当前页签的统计 */
function handleQuery() {
  switch (activeTab.value) {
    case 'productSalesList': // 产品销售情况统计
      productSalesListRef.value?.loadData?.()
      break
    case 'productCategorySummary': // 产品分类销售分析
      productCategorySummaryRef.value?.loadData?.()
      break
  }
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  productCategoryList.value = handleTree(await getProductCategoryList({}), 'id', 'parentId')
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="时间范围" prop="times">
        <ElDatePicker
          v-model="queryParams.times"
          :clearable="false"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          @change="handleQuery"
        />
      </ElFormItem>
      <DeptUserSelect
        v-model:dept-id="queryParams.deptId"
        v-model:user-id="queryParams.userId"
        @change="handleQuery"
      />
      <ElFormItem label="产品分类" prop="categoryId">
        <ElTreeSelect
          v-model="queryParams.categoryId"
          :data="productCategoryList"
          :props="defaultProps"
          check-strictly
          class="!w-240px"
          clearable
          node-key="id"
          placeholder="请选择产品分类"
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="产品" prop="productId">
        <ProductSelect
          v-model="queryParams.productId"
          class="!w-240px"
          clearable
          filterable
          @change="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          查询
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 产品分析 -->
  <ElCol>
    <ElTabs v-model="activeTab">
      <ElTabPane label="产品销售情况统计" lazy name="productSalesList">
        <ProductSalesList ref="productSalesListRef" :query-params="queryParams" />
      </ElTabPane>
      <ElTabPane label="产品分类销售分析" lazy name="productCategorySummary">
        <ProductCategorySummary ref="productCategorySummaryRef" :query-params="queryParams" />
      </ElTabPane>
    </ElTabs>
  </ElCol>
</template>
