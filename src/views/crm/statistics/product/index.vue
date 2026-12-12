<!-- 产品分析页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { CrmProductRespVO } from '@/api/crm/product'
import type { CrmStatisticsProductReqVO } from '@/api/crm/statistics/product'
import type { UserSimpleRespVO } from '@/api/system/user'

import { getSimpleProductList } from '@/api/crm/product'
import { getProductCategoryList } from '@/api/crm/product/category'
import { getSimpleDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { useUserStore } from '@/store/modules/user'
import { formatDateTime, beginOfDay, defaultShortcuts, endOfDay } from '@/utils/date'
import { defaultProps, handleTree } from '@/utils/tree'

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
const deptList = ref<Tree[]>([])
const userList = ref<UserSimpleRespVO[]>([])
const productCategoryList = ref<any[]>([]) // 产品分类树
const productList = ref<CrmProductRespVO[]>([])

const userListByDeptId = computed(() =>
  queryParams.deptId
    ? userList.value.filter((user: UserSimpleRespVO) => user.deptId === queryParams.deptId)
    : []
)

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

/** 切换页签时刷新当前页签 */
watch(activeTab, () => {
  handleQuery()
})

/** 初始化 */
onMounted(async () => {
  deptList.value = handleTree(await getSimpleDeptList())
  userList.value = await getSimpleUserList()
  productCategoryList.value = handleTree(await getProductCategoryList({}), 'id', 'parentId')
  productList.value = await getSimpleProductList()
})
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="时间范围" prop="times">
        <el-date-picker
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
      </el-form-item>
      <el-form-item label="归属部门" prop="deptId">
        <el-tree-select
          v-model="queryParams.deptId"
          :data="deptList"
          :props="defaultProps"
          check-strictly
          class="!w-240px"
          node-key="id"
          placeholder="请选择归属部门"
          @change="((queryParams.userId = undefined), handleQuery())"
        />
      </el-form-item>
      <el-form-item label="员工" prop="userId">
        <el-select
          v-model="queryParams.userId"
          class="!w-240px"
          clearable
          placeholder="员工"
          @change="handleQuery"
        >
          <el-option
            v-for="user in userListByDeptId"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="产品分类" prop="categoryId">
        <el-tree-select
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
      </el-form-item>
      <el-form-item label="产品" prop="productId">
        <el-select
          v-model="queryParams.productId"
          class="!w-240px"
          clearable
          filterable
          placeholder="请选择产品"
          @change="handleQuery"
        >
          <el-option
            v-for="product in productList"
            :key="product.id"
            :label="product.name"
            :value="product.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          查询
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 产品分析 -->
  <el-col>
    <el-tabs v-model="activeTab">
      <el-tab-pane label="产品销售情况统计" lazy name="productSalesList">
        <ProductSalesList ref="productSalesListRef" :query-params="queryParams" />
      </el-tab-pane>
      <el-tab-pane label="产品分类销售分析" lazy name="productCategorySummary">
        <ProductCategorySummary ref="productCategorySummaryRef" :query-params="queryParams" />
      </el-tab-pane>
    </el-tabs>
  </el-col>
</template>
