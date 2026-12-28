<script setup lang="ts">
import type {
  CrmStatisticsProductReqVO,
  CrmStatisticsProductSalesRespVO
} from '@/api/crm/statistics/product'

import { getProductSalesList } from '@/api/crm/statistics/product'
import { formatYuan } from '@/utils'

/** 产品销售统计行类型枚举 */
enum ProductSalesRowTypeEnum {
  DETAIL = 'detail', // 明细行
  PRODUCT_SUMMARY = 'productSummary', // 产品汇总行
  CATEGORY_SUMMARY = 'categorySummary' // 产品分类汇总行
}

type ProductSalesRow = Partial<CrmStatisticsProductSalesRespVO> & {
  rowType: ProductSalesRowTypeEnum
  index?: number
  categoryRowspan?: number
  productRowspan?: number
  summaryLabel?: string
}

const SUMMARY_LABEL_COLUMN_INDEX = 0 // 表格列下标：列顺序变更时，需要同步调整合并列和可点击列
const CATEGORY_COLUMN_INDEX = 1
const PRODUCT_COLUMN_INDEX = 2
const CONTRACT_NO_COLUMN_INDEX = 3
const CUSTOMER_COLUMN_INDEX = 6
const SUMMARY_VALUE_COLUMN_INDEX = 8
const LINK_COLUMN_INDEXES = [PRODUCT_COLUMN_INDEX, CONTRACT_NO_COLUMN_INDEX, CUSTOMER_COLUMN_INDEX]

defineOptions({ name: 'CrmStatisticsProductSalesList' })

const props = defineProps<{ queryParams: CrmStatisticsProductReqVO }>()

const { push } = useRouter()

const loading = ref(false)
const list = ref<ProductSalesRow[]>([])

/** 转换为数值 */
function getNumber(value?: number) {
  return Number(value || 0)
}

/** 获得分类分组 Key */
function getCategoryKey(item: CrmStatisticsProductSalesRespVO) {
  return item.categoryId || `category-${item.categoryName}`
}

/** 获得产品分组 Key */
function getProductKey(item: CrmStatisticsProductSalesRespVO) {
  return item.productId
}

/** 构建产品小计行 */
function buildProductSummaryRow(rows: CrmStatisticsProductSalesRespVO[]): ProductSalesRow {
  return {
    rowType: ProductSalesRowTypeEnum.PRODUCT_SUMMARY,
    summaryLabel: `${rows[0]?.productName || '产品'} 小计`,
    productCount: rows.reduce((sum, item) => sum + getNumber(item.productCount), 0),
    productTotalPrice: rows.reduce((sum, item) => sum + getNumber(item.productTotalPrice), 0)
  }
}

/** 构建分类小计行 */
function buildCategorySummaryRow(rows: CrmStatisticsProductSalesRespVO[]): ProductSalesRow {
  return {
    rowType: ProductSalesRowTypeEnum.CATEGORY_SUMMARY,
    summaryLabel: `${rows[0]?.categoryName || '未分类'} 小计`,
    productCount: rows.reduce((sum, item) => sum + getNumber(item.productCount), 0),
    productTotalPrice: rows.reduce((sum, item) => sum + getNumber(item.productTotalPrice), 0)
  }
}

/** 按产品分组 */
function buildProductGroups(rows: CrmStatisticsProductSalesRespVO[]) {
  const result: CrmStatisticsProductSalesRespVO[][] = []
  let index = 0
  while (index < rows.length) {
    const productKey = getProductKey(rows[index])
    const productRows: CrmStatisticsProductSalesRespVO[] = []
    while (index < rows.length && getProductKey(rows[index]) === productKey) {
      productRows.push(rows[index])
      index++
    }
    result.push(productRows)
  }
  return result
}

/** 构建列表展示数据 */
function buildList(data: CrmStatisticsProductSalesRespVO[]): ProductSalesRow[] {
  const result: ProductSalesRow[] = []
  let index = 0
  let rowIndex = 1
  while (index < data.length) {
    const categoryStartIndex = result.length
    const categoryKey = getCategoryKey(data[index])
    const categoryRows: CrmStatisticsProductSalesRespVO[] = []

    while (index < data.length && getCategoryKey(data[index]) === categoryKey) {
      categoryRows.push(data[index])
      index++
    }

    const productGroups = buildProductGroups(categoryRows)
    const productSummaryRows: ProductSalesRow[] = []
    productGroups.forEach((productRows) => {
      const productStartIndex = result.length
      productRows.forEach((row) => {
        result.push({
          ...row,
          rowType: ProductSalesRowTypeEnum.DETAIL,
          index: rowIndex++
        })
      })
      result[productStartIndex].productRowspan = productRows.length
      if (productGroups.length > 1 && productRows.length > 1) {
        productSummaryRows.push(buildProductSummaryRow(productRows))
      }
    })

    if (result.length > categoryStartIndex) {
      result[categoryStartIndex].categoryRowspan = categoryRows.length
    }
    result.push(...productSummaryRows)
    result.push(buildCategorySummaryRow(categoryRows))
  }
  return result
}

/** 加载产品销售情况统计 */
async function loadData() {
  loading.value = true
  try {
    list.value = buildList(await getProductSalesList(props.queryParams))
  } finally {
    loading.value = false
  }
}

/** 查看合同详情 */
function handleContractDetail(id?: number) {
  if (!id) {
    return
  }
  push({ name: 'CrmContractDetail', params: { id } })
}

/** 查看客户详情 */
function handleCustomerDetail(id?: number) {
  if (!id) {
    return
  }
  push({ name: 'CrmCustomerDetail', params: { id } })
}

/** 查看产品详情 */
function handleProductDetail(id?: number) {
  if (!id) {
    return
  }
  push({ name: 'CrmProductDetail', params: { id } })
}

/** 合并产品分类、产品名称单元格 */
function spanMethod({ row, columnIndex }: { row: ProductSalesRow; columnIndex: number }) {
  if (
    row.rowType === ProductSalesRowTypeEnum.PRODUCT_SUMMARY ||
    row.rowType === ProductSalesRowTypeEnum.CATEGORY_SUMMARY
  ) {
    if (columnIndex === SUMMARY_LABEL_COLUMN_INDEX) {
      return {
        rowspan: 1,
        colspan: SUMMARY_VALUE_COLUMN_INDEX
      }
    }
    if (columnIndex > SUMMARY_LABEL_COLUMN_INDEX && columnIndex < SUMMARY_VALUE_COLUMN_INDEX) {
      return {
        rowspan: 0,
        colspan: 0
      }
    }
  }
  if (columnIndex === CATEGORY_COLUMN_INDEX) {
    if (row.rowType !== ProductSalesRowTypeEnum.DETAIL) {
      return {
        rowspan: 0,
        colspan: 0
      }
    }
    return row.categoryRowspan
      ? { rowspan: row.categoryRowspan, colspan: 1 }
      : { rowspan: 0, colspan: 0 }
  }
  if (columnIndex === PRODUCT_COLUMN_INDEX) {
    if (row.rowType !== ProductSalesRowTypeEnum.DETAIL) {
      return
    }
    return row.productRowspan
      ? { rowspan: row.productRowspan, colspan: 1 }
      : { rowspan: 0, colspan: 0 }
  }
}

/** 设置小计行样式 */
function getRowClassName({ row }: { row: ProductSalesRow }) {
  if (row.rowType === ProductSalesRowTypeEnum.PRODUCT_SUMMARY) {
    return 'product-summary-row'
  }
  if (row.rowType === ProductSalesRowTypeEnum.CATEGORY_SUMMARY) {
    return 'category-summary-row'
  }
  return ''
}

/** 设置可点击单元格样式 */
function getCellClassName({ row, columnIndex }: { row: ProductSalesRow; columnIndex: number }) {
  return row.rowType === ProductSalesRowTypeEnum.DETAIL && LINK_COLUMN_INDEXES.includes(columnIndex)
    ? 'is-link-cell'
    : ''
}

/** 初始化 */
onMounted(loadData)

defineExpose({ loadData })
</script>

<template>
  <!-- 统计列表 -->
  <ElCard shadow="never">
    <ElTable
      v-loading="loading"
      :cell-class-name="getCellClassName"
      :data="list"
      :row-class-name="getRowClassName"
      :show-overflow-tooltip="true"
      :span-method="spanMethod"
    >
      <ElTableColumn label="序号" align="center" width="80">
        <template #default="{ row }">
          <span v-if="row.rowType === ProductSalesRowTypeEnum.DETAIL">{{ row.index }}</span>
          <span v-else>{{ row.summaryLabel }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="产品分类" align="center" prop="categoryName" min-width="140" />
      <ElTableColumn label="产品名称" align="center" prop="productName" min-width="180">
        <template #default="{ row }">
          <ElLink
            v-if="row.rowType === ProductSalesRowTypeEnum.DETAIL"
            underline="never"
            type="primary"
            @click="handleProductDetail(row.productId)"
          >
            {{ row.productName }}
          </ElLink>
          <span v-else>{{ row.summaryLabel }}</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="合同编号" align="center" prop="contractNo" min-width="160">
        <template #default="{ row }">
          <ElLink
            v-if="row.rowType === ProductSalesRowTypeEnum.DETAIL"
            underline="never"
            type="primary"
            @click="handleContractDetail(row.contractId)"
          >
            {{ row.contractNo }}
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn label="合同名称" align="center" prop="contractName" min-width="180" />
      <ElTableColumn label="负责人" align="center" prop="ownerUserName" min-width="120" />
      <ElTableColumn label="客户名称" align="center" prop="customerName" min-width="180">
        <template #default="{ row }">
          <ElLink
            v-if="row.rowType === ProductSalesRowTypeEnum.DETAIL && row.customerId"
            underline="never"
            type="primary"
            @click="handleCustomerDetail(row.customerId)"
          >
            {{ row.customerName }}
          </ElLink>
          <span v-else-if="row.rowType === ProductSalesRowTypeEnum.DETAIL">
            {{ row.customerName }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="销售单价（元）" align="right" prop="productPrice" min-width="140">
        <template #default="{ row }">
          <span v-if="row.rowType === ProductSalesRowTypeEnum.DETAIL">
            {{ formatYuan(row.productPrice) }}
          </span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="数量" align="right" prop="productCount" min-width="120" />
      <ElTableColumn
        label="订单产品小计（元）"
        align="right"
        prop="productTotalPrice"
        min-width="160"
      >
        <template #default="{ row }">
          {{ formatYuan(row.productTotalPrice) }}
        </template>
      </ElTableColumn>
    </ElTable>
  </ElCard>
</template>

<style scoped>
:deep(.product-summary-row > td) {
  font-weight: 600;
  background-color: #fff9f2 !important;
}

:deep(.category-summary-row > td) {
  font-weight: 600;
  background-color: #fff3e8 !important;
}

:deep(.is-link-cell) {
  color: var(--el-color-primary);
  cursor: pointer;
}
</style>
