<!-- 影响确认：题目、选项被引用时，列出影响并选择清除引用或取消 -->
<script lang="ts" setup>
import type { SurveyLogicRule } from '@/api/survey/types'

import type { SurveyReference } from '../utils'

import { describeReference, getReferenceId } from '../utils'

defineOptions({ name: 'SurveyDesignerImpactDialog' })

const props = defineProps<{
  logicRules: SurveyLogicRule[] // 当前逻辑，用于显示规则序号
  labels: Map<string, string> // 题目 Key → 简称
}>()

const emit = defineEmits<{ locate: [questionKey: string] }>()

const dialogVisible = ref(false)
const action = ref('')
const references = shallowRef<SurveyReference[]>([])
let resolveResult: ((confirmed: boolean) => void) | undefined

const items = computed(() =>
  references.value.map((reference) => ({
    id: getReferenceId(reference),
    ...describeReference(reference, props.logicRules, props.labels)
  }))
)
const formula = computed(() => references.value.find((reference) => reference.kind === 'formula')) // 公式不能自动改写，否则计算结果会悄悄变化

/** 打开弹窗，等待用户选择 */
function open(name: string, value: SurveyReference[]): Promise<boolean> {
  resolveResult?.(false)
  action.value = name
  references.value = value
  dialogVisible.value = true
  return new Promise((resolve) => (resolveResult = resolve))
}

/** 结束选择 */
function handleFinish(confirmed: boolean) {
  resolveResult?.(confirmed)
  resolveResult = undefined
  dialogVisible.value = false
}

/** 取消本次操作，前往修改公式 */
function handleLocate() {
  const ownerKey = formula.value?.ownerKey
  handleFinish(false)
  if (ownerKey) {
    emit('locate', ownerKey)
  }
}

/** 点击遮罩、右上角关闭按钮时按取消处理 */
watch(dialogVisible, (visible) => {
  if (!visible) {
    handleFinish(false)
  }
})

/** 组件卸载时按取消处理，避免调用方一直等待 */
onBeforeUnmount(() => handleFinish(false))

/** 供父组件打开影响确认弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="`${action}会影响以下内容`" width="600">
    <ElScrollbar max-height="320px">
      <div
        v-for="item in items"
        :key="item.id"
        class="border-b border-[var(--el-border-color-lighter)] py-8px text-13px leading-20px"
      >
        <div class="break-words">{{ item.text }}</div>
        <div class="text-[var(--el-text-color-secondary)]">清除后：{{ item.effect }}</div>
      </div>
    </ElScrollbar>
    <ElAlert
      v-if="formula"
      title="公式不能自动修改，请先调整公式再继续"
      type="warning"
      :closable="false"
      class="!mt-12px"
    />
    <template #footer>
      <ElButton v-if="formula" type="primary" @click="handleLocate">去修改公式</ElButton>
      <ElButton v-else type="primary" @click="handleFinish(true)">
        清除引用并{{ action }}
      </ElButton>
      <ElButton @click="handleFinish(false)">取 消</ElButton>
    </template>
  </Dialog>
</template>
