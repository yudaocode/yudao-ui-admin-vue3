<!-- 高频词词云 -->
<script lang="ts" setup>
import type { SurveyStatWordItem } from '@/api/survey/statistics'

import { Echart } from '@/components/echart'
import { SurveyColorSwatch } from '@/views/survey/components/widgets'
import { buildWordCloudOption } from '@/views/survey/utils'

defineOptions({ name: 'SurveyDataStatWords' })
const props = defineProps<{
  words: SurveyStatWordItem[] // 高频词，按次数倒序
  color?: boolean // 是否为色值，展示对应的小色块
}>()

const TOP_WORD_COUNT = 10 // 词云下方展示的高频词个数

const option = computed(() => buildWordCloudOption(props.words))
</script>

<template>
  <div>
    <Echart :options="option" :height="260" />
    <div class="mt-8px flex flex-wrap gap-8px">
      <ElTag v-for="item in words.slice(0, TOP_WORD_COUNT)" :key="item.word" type="info">
        <SurveyColorSwatch v-if="color" :color="item.word" class="mr-4px" />
        {{ item.word }} ({{ item.count }}次)
      </ElTag>
    </div>
  </div>
</template>
