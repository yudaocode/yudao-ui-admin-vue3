// 轮播图的渲染常量：渲染组件 widget-slider.vue 和组件配置 designer/tools/configure/texts/widget-slider.ts 共用

export const SLIDER_IMAGE_COUNT = 6 // 图片槽位个数（image1 ~ imageN）

const BASE = (import.meta.env.BASE_URL || '/').replace(/\/?$/, '/') // 本地默认图片（public/ajreport/slider/ 下，随前端发布，不走外链）
export const SLIDER_DEFAULT_IMAGES = [
  `${BASE}ajreport/slider/default-1.svg`,
  `${BASE}ajreport/slider/default-2.svg`
]

export const SLIDER_DEFAULT_INTERVAL = 2500 // 默认轮播时间（毫秒，同 superslide 的 interTime 默认值）
