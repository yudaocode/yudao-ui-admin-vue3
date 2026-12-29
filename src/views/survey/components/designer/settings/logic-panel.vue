<!-- 逻辑面板：以自然语言列出规则，支持增删改与调整顺序 -->
<script lang="ts" setup>
import type { SurveyLogicRule } from '@/api/survey/types'
import type { SurveyCheckItem } from '@/views/survey/components/schema'

import VueDraggable from 'vuedraggable'

import { useAreas } from '../composables/use-areas'
import { useDesigner } from '../composables/use-designer'
import { describeRule, getRuleQuestionKeys, hasAddressCondition, LOGIC_ACTIONS } from '../utils'
import LogicRuleDialog from './logic-rule-dialog.vue'

defineOptions({ name: 'SurveyDesignerLogicPanel' })

const {
  checkItems,
  labels,
  logicRules,
  moveRules,
  questionMap,
  removeRule,
  ruleRequest,
  selectedQuestion
} = useDesigner()
const { areaNames, loadAreas } = useAreas()

const dialogRef = ref<InstanceType<typeof LogicRuleDialog>>()
const listRef = ref<HTMLElement>()
const onlySelected = ref(false) // 是否只看选中题目的规则

const filtering = computed(() => onlySelected.value && !!selectedQuestion.value) // 取消选中题目后，恢复展示全部规则
const rules = computed(() => {
  const question = selectedQuestion.value
  return onlySelected.value && question
    ? logicRules.value.filter((rule) => getRuleQuestionKeys(rule).includes(question.key))
    : logicRules.value
})
const problemMap = computed(() => {
  const map = new Map<string, SurveyCheckItem[]>()
  for (const item of checkItems.value) {
    if (item.ruleId) {
      map.set(item.ruleId, [...(map.get(item.ruleId) ?? []), item])
    }
  }
  return map
}) // 规则编号 → 问题
const hasAddress = computed(() => hasAddressCondition(logicRules.value, questionMap.value))

/** 获取动作名称 */
function getActionLabel(rule: SurveyLogicRule) {
  return LOGIC_ACTIONS.find((item) => item.value === rule.action)?.label
}

/** 有省市区条件时，加载地区名称用于描述 */
watch(hasAddress, (value) => value && loadAreas(), { immediate: true })

/** 定位规则 */
watch(
  ruleRequest,
  async (request) => {
    if (!request) {
      return
    }
    onlySelected.value = false
    await nextTick()
    const elements = Array.from(listRef.value?.querySelectorAll<HTMLElement>('[data-rule]') ?? [])
    const element = elements.find((item) => item.dataset.rule === request.id)
    element?.scrollIntoView({ block: 'nearest' })
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <div class="mb-12px flex items-center justify-between">
      <ElButton type="primary" plain @click="dialogRef?.open()">
        <Icon icon="ep:plus" class="mr-4px" />添加逻辑
      </ElButton>
      <ElCheckbox v-if="selectedQuestion" v-model="onlySelected">只看选中题目</ElCheckbox>
    </div>
    <div ref="listRef">
      <VueDraggable
        :model-value="rules"
        item-key="id"
        handle=".logic-panel__handle"
        :disabled="filtering"
        :animation="150"
        @update:model-value="moveRules"
      >
        <template #item="{ element, index }: { element: SurveyLogicRule; index: number }">
          <div
            class="mb-8px border rounded-4px border-solid px-10px py-8px"
            :class="
              element.id === ruleRequest?.id
                ? 'border-[var(--el-color-primary)]'
                : 'border-[var(--el-border-color-lighter)]'
            "
            :data-rule="element.id"
          >
            <div class="mb-4px flex items-center gap-6px">
              <span
                v-if="!filtering"
                class="logic-panel__handle inline-flex cursor-grab text-[var(--el-text-color-placeholder)]"
                title="拖动调整顺序"
              >
                <Icon icon="ic:round-drag-indicator" :size="16" />
              </span>
              <span v-if="!filtering" class="tabular-nums">{{ index + 1 }}.</span>
              <ElTag size="small">{{ getActionLabel(element) }}</ElTag>
              <ElButton
                link
                title="修改"
                aria-label="修改"
                class="ml-auto"
                @click="dialogRef?.open(element)"
              >
                <Icon icon="ep:edit" />
              </ElButton>
              <ElButton
                link
                title="删除"
                aria-label="删除"
                class="!ml-0"
                @click="removeRule(element.id)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </div>
            <div class="break-words text-13px leading-20px">
              {{ describeRule(element, questionMap, labels, areaNames) }}
            </div>
            <div
              v-for="problem in problemMap.get(element.id)"
              :key="problem.code + problem.message"
              class="text-12px leading-20px"
              :class="
                problem.level === 'ERROR'
                  ? 'text-[var(--el-color-danger)]'
                  : 'text-[var(--el-color-warning)]'
              "
            >
              {{ problem.message }}
            </div>
          </div>
        </template>
      </VueDraggable>
    </div>
    <ElEmpty
      v-if="rules.length === 0"
      :image-size="80"
      :description="filtering ? '选中的题目没有逻辑' : '没有逻辑，所有题目依次显示'"
    />
    <LogicRuleDialog ref="dialogRef" />
  </div>
</template>
