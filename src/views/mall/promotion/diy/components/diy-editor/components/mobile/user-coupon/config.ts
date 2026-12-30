import type {
  ComponentStyle,
  DiyComponent
} from '@/views/mall/promotion/diy/components/diy-editor/util'

/** 用户卡券属性 */
export interface UserCouponProperty {
  style: ComponentStyle // 组件样式
}

export const component = {
  id: 'UserCoupon',
  name: '用户卡券',
  icon: 'ep:ticket',
  property: {
    style: {
      bgType: 'color',
      bgColor: '',
      marginLeft: 8,
      marginRight: 8,
      marginBottom: 8
    } as ComponentStyle
  }
} as DiyComponent<UserCouponProperty> // 用户卡券组件配置
