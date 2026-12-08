import request from '@/config/axios'

/** CRM 产品分析 Request VO */
export interface CrmStatisticsProductReqVO {
  deptId?: number // 部门 id
  userId?: number // 负责人用户 id
  userIds?: number[] // 负责人用户 id 集合
  times?: string[] // 时间范围
  categoryId?: number // 产品分类编号
  categoryIds?: number[] // 产品分类编号集合
  productId?: number // 产品编号
}

/** CRM 产品销售情况 Response VO */
export interface CrmStatisticsProductSalesRespVO {
  categoryId: number // 产品分类编号
  categoryName: string // 产品分类名称
  productId: number // 产品编号
  productName: string // 产品名称
  contractId: number // 合同编号
  contractNo: string // 合同编码
  contractName: string // 合同名称
  ownerUserId: number // 负责人编号
  ownerUserName: string // 负责人姓名
  customerId: number // 客户编号
  customerName: string // 客户名称
  productPrice: number // 产品单价
  productCount: number // 销售数量
  productTotalPrice: number // 销售金额
}

/** CRM 产品分类销售分析 Response VO */
export interface CrmStatisticsProductCategoryRespVO {
  categoryId: number // 产品分类编号
  categoryName: string // 产品分类名称
  contractCount: number // 合同数量
  productCount: number // 销售数量
  productTotalPrice: number // 销售金额
}

/** 获得产品销售情况统计 */
export const getProductSalesList = async (params: CrmStatisticsProductReqVO) => {
  return await request.get<CrmStatisticsProductSalesRespVO[]>({
    url: '/crm/statistics-product/get-product-sales-list',
    params
  })
}

/** 获得产品分类销售分析 */
export const getProductCategorySummary = async (params: CrmStatisticsProductReqVO) => {
  return await request.get<CrmStatisticsProductCategoryRespVO[]>({
    url: '/crm/statistics-product/get-product-category-summary',
    params
  })
}
