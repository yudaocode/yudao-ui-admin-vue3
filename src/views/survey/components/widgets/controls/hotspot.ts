import type { CSSProperties } from 'vue'

import type { SurveyOption } from '@/api/survey/types'

/** 获取热区在底图上的定位；坐标为百分比，随底图等比缩放。面积小的热区在上层，避免被大的热区完全遮住 */
export function getHotspotStyle({ h, w, x, y }: SurveyOption): CSSProperties {
  const width = w ?? 0
  const height = h ?? 0
  return {
    left: `${x ?? 0}%`,
    top: `${y ?? 0}%`,
    width: `${width}%`,
    height: `${height}%`,
    zIndex: 101 - Math.round((width * height) / 100)
  }
}
