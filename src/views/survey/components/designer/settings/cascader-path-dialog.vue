<!-- 级联选项批量导入：每行一条路径，合并为多级选项 -->
<script lang="ts" setup>
import type { SurveyOption } from '@/api/survey/types'

import { SURVEY_MAX_CASCADER_DEPTH } from '@/views/survey/components/schema'

import { parseCascaderPaths } from '../utils'

defineOptions({ name: 'SurveyDesignerCascaderPathDialog' })

const emit = defineEmits<{ confirm: [options: SurveyOption[]] }>()

const MODES = [
  { label: '追加合并', value: true },
  { label: '覆盖现有选项', value: false }
]
const MAX_ERROR_COUNT = 5 // 最多展示的错误数
const PLACEHOLDER = '华东/上海/浦东\n华东/上海/徐汇\n华东/江苏/南京'

const dialogVisible = ref(false)
const previous = shallowRef<SurveyOption[]>() // 打开时的选项
const append = ref(true)
const text = ref('')

const result = computed(() =>
  parseCascaderPaths(text.value, previous.value, append.value, SURVEY_MAX_CASCADER_DEPTH)
)
const errors = computed(() => {
  const list = result.value.errors
  return list.length > MAX_ERROR_COUNT
    ? [...list.slice(0, MAX_ERROR_COUNT), `还有 ${list.length - MAX_ERROR_COUNT} 行有错误`]
    : list
})

/** 打开弹窗 */
function open(options?: SurveyOption[]) {
  previous.value = options
  append.value = true
  text.value = ''
  dialogVisible.value = true
}

/** 确定 */
function handleConfirm() {
  emit('confirm', result.value.options)
  dialogVisible.value = false
}

/** 供父组件打开批量导入弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="批量导入路径" width="560">
    <ElRadioGroup v-model="append" aria-label="导入方式" class="mb-8px">
      <ElRadio v-for="item in MODES" :key="item.label" :value="item.value">
        {{ item.label }}
      </ElRadio>
    </ElRadioGroup>
    <div class="mb-8px text-12px leading-20px text-[var(--el-text-color-secondary)]">
      每行一条路径，用 / 分隔各级，最多 {{ SURVEY_MAX_CASCADER_DEPTH }}
      级。相同的上级自动合并，同名选项保留原有的逻辑设置。
    </div>
    <ElInput v-model="text" type="textarea" :rows="12" :placeholder="PLACEHOLDER" />
    <div
      v-if="result.count > 0 && errors.length === 0"
      class="mt-8px text-12px leading-20px text-[var(--el-text-color-secondary)]"
    >
      共 {{ result.count }} 条路径，导入后有 {{ result.options.length }} 个一级选项
    </div>
    <ElAlert
      v-for="item in errors"
      :key="item"
      :title="item"
      type="error"
      :closable="false"
      class="!mt-8px"
    />
    <template #footer>
      <ElButton
        type="primary"
        :disabled="result.count === 0 || errors.length > 0"
        @click="handleConfirm"
      >
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
