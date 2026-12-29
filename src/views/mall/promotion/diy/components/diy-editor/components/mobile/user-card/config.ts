import type {
  ComponentStyle,
  DiyComponent
} from '@/views/mall/promotion/diy/components/diy-editor/util'

/** 用户卡片属性 */
export interface UserCardProperty {
  style: ComponentStyle // 组件样式
}

export const component = {
  id: 'UserCard',
  name: '用户卡片',
  icon: 'mdi:user-card-details',
  property: {
    style: {
      bgType: 'color',
      bgColor: '',
      marginBottom: 8
    } as ComponentStyle
  }
} as DiyComponent<UserCardProperty> // 用户卡片组件配置
