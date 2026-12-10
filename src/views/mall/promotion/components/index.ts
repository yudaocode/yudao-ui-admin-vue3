import SpuSelect from './spu-select.vue'
import SpuAndSkuList from './spu-and-sku-list.vue'
import type { PropertyAndValues } from '@/views/mall/product/spu/components'

type SpuProperty<T> = {
  spuId: number
  spuDetail: T
  propertyList: PropertyAndValues[]
}

/**
 * 提供商品活动商品选择通用组件
 */
export type { SpuProperty }
export { SpuSelect, SpuAndSkuList }
