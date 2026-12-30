import type { DiyComponent } from '@/views/mall/promotion/diy/components/diy-editor/util'

/** 弹窗广告属性 */
export interface PopoverProperty {
  list: PopoverItemProperty[]
}

export interface PopoverItemProperty {
  imgUrl: string // 图片地址
  url: string // 跳转连接
  showType: 'once' | 'always' // 显示类型：仅显示一次、每次启动都会显示
}

export const component = {
  id: 'Popover',
  name: '弹窗广告',
  icon: 'carbon:popup',
  position: 'fixed',
  property: {
    list: [{ showType: 'once' }]
  }
} as DiyComponent<PopoverProperty> // 弹窗广告组件配置
