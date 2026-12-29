import type {
  ComponentStyle,
  DiyComponent
} from '@/views/mall/promotion/diy/components/diy-editor/util'

/** 用户订单属性 */
export interface UserOrderProperty {
  style: ComponentStyle // 组件样式
}

export const component = {
  id: 'UserOrder',
  name: '用户订单',
  icon: 'ep:list',
  property: {
    style: {
      bgType: 'color',
      bgColor: '',
      marginLeft: 8,
      marginRight: 8,
      marginBottom: 8
    } as ComponentStyle
  }
} as DiyComponent<UserOrderProperty> // 用户订单组件配置
