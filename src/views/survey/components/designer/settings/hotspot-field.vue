<!-- 图片热点设置：上传底图，并打开弹窗编辑热区 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { ImageUpload } from '@/components/upload'
import { toPlainText } from '@/utils'
import { getProp, toText } from '@/views/survey/components/schema'

import { patchObject } from '../utils'
import HotspotDialog from './hotspot-dialog.vue'

defineOptions({ name: 'SurveyDesignerHotspotField' })

const props = defineProps<{
  question: SurveyQuestion // 图片热点
  apply: (question: SurveyQuestion) => Promise<boolean> // 提交修改，返回是否已应用
}>()

const dialogRef = ref<InstanceType<typeof HotspotDialog>>()

const image = computed(() => toText(getProp(props.question, 'image')))
const areas = computed(() => props.question.options ?? [])

/** 更换底图，已有的热区按百分比保留在原位置 */
function handleImage(value: string | string[]) {
  const questionProps = patchObject(props.question.props ?? {}, { image: value as string })
  props.apply(patchObject(props.question, { props: questionProps }))
}
</script>

<template>
  <div>
    <ElFormItem label="底图">
      <ImageUpload
        :model-value="image"
        height="120px"
        width="200px"
        directory="survey-design"
        @update:model-value="handleImage"
      />
    </ElFormItem>
    <ElFormItem label="热区">
      <div v-if="areas.length > 0" class="mb-8px w-full flex flex-wrap gap-6px">
        <ElTag v-for="(area, index) in areas" :key="area.key" type="info" class="max-w-full">
          {{ index + 1 }}. {{ toPlainText(area.label) || '未命名' }}
        </ElTag>
      </div>
      <ElButton class="w-full" :disabled="!image" @click="dialogRef?.open()">
        {{ image ? '编辑热区' : '上传底图后可编辑热区' }}
      </ElButton>
    </ElFormItem>
    <HotspotDialog ref="dialogRef" :question="question" :apply="apply" />
  </div>
</template>
