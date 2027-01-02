<!-- 统计图：展示与导出图片 -->
<script lang="ts" setup>
import type { EChartsOption } from 'echarts'

import { Echart } from '@/components/echart'
import echarts from '@/plugins/echarts'
import { dataUrlToBlob, downloadFileFromBlobPart } from '@/utils/download'
import { renderChartImage } from '@/views/survey/utils'

defineOptions({ name: 'SurveyDataStatChart' })
const props = withDefaults(
  defineProps<{
    fileName: string // 导出的文件名，不含扩展名
    height?: number // 高度，单位像素
    option: EChartsOption
  }>(),
  { height: 300 }
)

/** 导出图片，按浅色主题重新绘制，不受当前明暗与图例选中影响 */
function handleExport() {
  const image = renderChartImage(echarts, props.option, 960, props.height)
  downloadFileFromBlobPart({
    fileName: `${props.fileName.replace(/[\\/:*?"<>|]/g, '_').slice(0, 80)}.png`,
    source: dataUrlToBlob(image)
  })
}
</script>

<template>
  <div class="group relative">
    <Echart :options="option" :height="height" />
    <ElButton
      link
      title="导出图片"
      aria-label="导出图片"
      class="absolute right-0 top-0 z-1 opacity-0 transition-opacity focus-visible:opacity-100 group-hover:opacity-100"
      @click="handleExport"
    >
      <Icon icon="ep:download" :size="16" />
    </ElButton>
  </div>
</template>
