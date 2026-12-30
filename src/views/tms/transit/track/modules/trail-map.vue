<!-- 车次轨迹示意：按经纬度等比例绘制节点连线 -->
<script lang="ts" setup>
import type { TmsTrackTrailRespVO } from '@/api/tms/transit/track'

defineOptions({ name: 'TmsTrackTrailMap' })
const props = defineProps<{ trail: TmsTrackTrailRespVO }>()

const WIDTH = 860 // 画布宽度
const HEIGHT = 220 // 画布高度
const PADDING = 32 // 画布内边距

const points = computed(() => {
  const list = props.trail.points
  const longitudes = list.map((point) => point.longitude)
  const latitudes = list.map((point) => point.latitude)
  const minLongitude = Math.min(...longitudes)
  const maxLatitude = Math.max(...latitudes)
  const spanLongitude = Math.max(...longitudes) - minLongitude || 1
  const spanLatitude = maxLatitude - Math.min(...latitudes) || 1
  const scale = Math.min(
    (WIDTH - PADDING * 2) / spanLongitude,
    (HEIGHT - PADDING * 2) / spanLatitude
  )
  return list.map((point) => ({
    ...point,
    x: PADDING + (point.longitude - minLongitude) * scale,
    y: PADDING + (maxLatitude - point.latitude) * scale
  }))
})
const polyline = computed(() => points.value.map((point) => `${point.x},${point.y}`).join(' '))
</script>

<template>
  <div class="border rounded-4px border-solid p-12px">
    <div class="mb-8px text-12px text-gray-500">
      节点连线轨迹（{{ trail.points.length }} 个定位点）
    </div>
    <svg v-if="points.length" :viewBox="`0 0 ${WIDTH} ${HEIGHT}`" class="w-1/1">
      <polyline
        :points="polyline"
        stroke-dasharray="6 4"
        fill="none"
        stroke="var(--el-color-primary)"
        stroke-width="2"
      />
      <g v-for="(point, index) in points" :key="index">
        <circle :cx="point.x" :cy="point.y" fill="var(--el-color-primary)" r="5" />
        <text :x="point.x + 8" :y="point.y - 8" fill="currentColor" font-size="12">
          {{ index + 1 }}. {{ point.address }}
        </text>
      </g>
    </svg>
    <ElEmpty v-else :image-size="60" description="节点没有记录坐标" />
  </div>
</template>
