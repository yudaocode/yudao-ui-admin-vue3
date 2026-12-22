import type { NavigationBarProperty } from './components/mobile/navigation-bar/config'
import type { PageConfigProperty } from './components/mobile/page-config/config'
import type { TabBarProperty } from './components/mobile/tab-bar/config'

/** 页面装修组件 */
export interface DiyComponent<T> {
  uid?: number // 用于区分同一种组件的不同实例
  id: string // 组件唯一标识
  name: string // 组件名称
  icon: string // 组件图标
  /*
   组件位置：
   top: 固定于手机顶部，例如 顶部的导航栏
   bottom: 固定于手机底部，例如 底部的菜单导航栏
   center: 位于手机中心，每个组件占一行，顺序向下排列
   空：同 center
   fixed: 由组件自己决定位置，如弹窗位于手机中心、浮动按钮一般位于手机右下角
  */
  position?: 'top' | 'bottom' | 'center' | '' | 'fixed'
  property: T // 组件属性
}

/** 页面装修组件库 */
export interface DiyComponentLibrary {
  name: string // 组件库名称
  extended: boolean // 是否展开
  components: string[] // 组件列表
}

/** 组件样式 */
export interface ComponentStyle {
  bgType: 'color' | 'img' // 背景类型
  bgColor: string // 背景颜色
  bgImg: string // 背景图片
  margin: number // 外边距
  marginTop: number // 上外边距
  marginRight: number // 右外边距
  marginBottom: number // 下外边距
  marginLeft: number // 左外边距
  padding: number // 内边距
  paddingTop: number // 上内边距
  paddingRight: number // 右内边距
  paddingBottom: number // 下内边距
  paddingLeft: number // 左内边距
  borderRadius: number // 边框圆角
  borderTopLeftRadius: number // 左上圆角
  borderTopRightRadius: number // 右上圆角
  borderBottomRightRadius: number // 右下圆角
  borderBottomLeftRadius: number // 左下圆角
}

/** 页面配置 */
export interface PageConfig {
  page: PageConfigProperty // 页面属性
  navigationBar: NavigationBarProperty // 顶部导航栏属性
  tabBar?: TabBarProperty // 底部导航菜单属性
  components: PageComponent[] // 页面组件列表
}

export type PageComponent = Pick<DiyComponent<any>, 'id' | 'property'> // 页面组件，只保留组件 ID，组件属性

export const PAGE_LIBS = [
  {
    name: '基础组件',
    extended: true,
    components: [
      'SearchBar',
      'NoticeBar',
      'MenuSwiper',
      'MenuGrid',
      'MenuList',
      'Popover',
      'FloatingActionButton'
    ]
  },
  {
    name: '图文组件',
    extended: true,
    components: [
      'ImageBar',
      'Carousel',
      'TitleBar',
      'VideoPlayer',
      'Divider',
      'MagicCube',
      'HotZone'
    ]
  },
  { name: '商品组件', extended: true, components: ['ProductCard', 'ProductList'] },
  {
    name: '用户组件',
    extended: true,
    components: ['UserCard', 'UserOrder', 'UserWallet', 'UserCoupon']
  },
  {
    name: '营销组件',
    extended: true,
    components: [
      'PromotionCombination',
      'PromotionSeckill',
      'PromotionPoint',
      'CouponCard',
      'PromotionArticle'
    ]
  }
] as DiyComponentLibrary[] // 页面组件库
