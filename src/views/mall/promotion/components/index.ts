import type { PropertyAndValues } from '@/views/mall/product/spu/components'

import SpuSelect from './spu-select.vue'
import SpuAndSkuList from './spu-and-sku-list.vue'

type SpuProperty<T> = {
  spuId: number
  spuDetail: T
  propertyList: PropertyAndValues[]
}

/** SpuAndSkuList 的引用类型：泛型组件不能用 InstanceType，P 为父组件写入 SKU 扩展属性的活动配置类型 */
interface SpuAndSkuListExpose<P> {
  getSkuConfigs: (extendedAttribute: string) => P[] // 校验并获取活动配置
}

/**
 * 提供商品活动商品选择通用组件
 */
export type { SpuAndSkuListExpose, SpuProperty }
export { SpuSelect, SpuAndSkuList }
