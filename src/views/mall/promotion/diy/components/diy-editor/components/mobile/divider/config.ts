import type { DiyComponent } from '@/views/mall/promotion/diy/components/diy-editor/util'

/** 分割线属性 */
export interface DividerProperty {
  height: number // 高度
  lineWidth: number // 线宽
  paddingType: 'none' | 'horizontal' // 边距类型
  lineColor: string // 颜色
  borderType: 'solid' | 'dashed' | 'dotted' | 'none' // 类型
}

export const component = {
  id: 'Divider',
  name: '分割线',
  icon: 'tdesign:component-divider-vertical',
  property: {
    height: 30,
    lineWidth: 1,
    paddingType: 'none',
    lineColor: '#dcdfe6',
    borderType: 'solid'
  }
} as DiyComponent<DividerProperty> // 分割线组件配置
