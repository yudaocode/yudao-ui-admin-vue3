<!-- 逻辑规则编辑：显示、跳转、提前结束、甄别淘汰、选项关联与赋值 -->
<script lang="ts" setup>
import type { SurveyLogicCondition, SurveyLogicRule, SurveyQuestion } from '@/api/survey/types'

import { cloneDeep } from '@/utils'
import {
  SurveyLogicActionEnum,
  SurveyLogicMatchEnum,
  SurveyLogicModeEnum,
  SurveyLogicOperatorEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import {
  createSurveyKey,
  getQuestionOrderMap,
  getQuestionTypeMeta,
  isDynamicOption,
  isEmptyValue,
  isFixedMatrixType,
  isFlowAction,
  SURVEY_CARRY_OPTION_TARGET_TYPES,
  SURVEY_CARRY_ROW_TARGET_TYPES,
  SURVEY_CARRY_SOURCE_TYPES,
  SURVEY_DYNAMIC_OPTION_TYPES,
  SURVEY_SET_VALUE_TYPES
} from '@/views/survey/components/schema'

import { useDesigner } from '../composables/use-designer'
import { isAnswerOperator, LOGIC_ACTIONS } from '../utils'
import LogicCondition from './logic-condition.vue'
import LogicSetValue from './logic-set-value.vue'

defineOptions({ name: 'SurveyDesignerLogicRuleDialog' })

const MATCHES = [
  { label: '全部', value: SurveyLogicMatchEnum.ALL },
  { label: '任意一个', value: SurveyLogicMatchEnum.ANY }
]
const MODES = [
  { label: '源题中已选的项', value: SurveyLogicModeEnum.SELECTED },
  { label: '源题中未选的项', value: SurveyLogicModeEnum.UNSELECTED }
]
const KEEP_OPTIONS = [
  { label: '保留，始终显示', value: true },
  { label: '删除', value: false }
]

const { labels, logicRules, questionMap, questions, removeRule, saveRule, syncOptions } =
  useDesigner()

const dialogVisible = ref(false)
const title = computed(() => `${ruleId.value ? '编辑' : '新增'}逻辑`)
const ruleId = ref<string>() // 正在修改的规则，新增时为空
const targetLocked = ref(false) // 从题目属性打开时，目标题固定
const action = ref<string>(SurveyLogicActionEnum.SHOW)
const match = ref<string>(SurveyLogicMatchEnum.ALL)
const conditions = ref<{ id: string; value: SurveyLogicCondition }[]>([])
const targets = ref<string[]>([])
const anchor = ref<string>()
const sourceKey = ref<string>()
const targetKey = ref<string>()
const mode = ref<string>(SurveyLogicModeEnum.SELECTED)
const keepOthers = ref(true)
const setValue = ref<any>() // 赋值规则写入的值
const clearOnUnmatch = ref(false)
const errors = ref<string[]>([])

const actionDescription = computed(
  () => LOGIC_ACTIONS.find((item) => item.value === action.value)?.description ?? ''
)
const isSetValue = computed(() => action.value === SurveyLogicActionEnum.SET_VALUE)
const orderMap = computed(() => getQuestionOrderMap(questions.value))
const setValueQuestions = computed(() =>
  questions.value.filter(
    (question) =>
      SURVEY_SET_VALUE_TYPES.includes(question.type) &&
      (question.key === targetKey.value || getIndex(question.key) > lastConditionIndex.value)
  )
) // 赋值规则可选的目标题，只列出条件题之后的；已选的目标题保留，由校验提示
const setValueQuestion = computed(() =>
  isSetValue.value ? questionMap.value.get(targetKey.value ?? '') : undefined
)
const conditionQuestions = computed(() =>
  questions.value.filter((question) => getQuestionTypeMeta(question.type)?.logicable)
)
const lastConditionIndex = computed(() =>
  Math.max(-1, ...conditions.value.map(({ value }) => getIndex(value.questionKey)))
)
const conditionLimit = computed(() => {
  const isFlow = isFlowAction(action.value)
  let keys = targets.value
  if (isFlow) {
    keys = anchor.value ? [anchor.value] : []
  } else if (isSetValue.value) {
    keys = targetKey.value ? [targetKey.value] : []
  }
  const indexes = keys.map(getIndex).filter((index) => index >= 0)
  // 显示、赋值规则的条件在目标题之前；跳转、结束的条件可以是触发题本身
  return indexes.length > 0 ? Math.min(...indexes) + (isFlow ? 1 : 0) : questions.value.length
}) // 条件题的位置上限（不含）
const anchorIndex = computed(() =>
  anchor.value ? getIndex(anchor.value) : lastConditionIndex.value
)
const sourceQuestions = computed(() =>
  questions.value.filter(
    (question) =>
      SURVEY_CARRY_SOURCE_TYPES.includes(question.type) &&
      (!targetLocked.value || getIndex(question.key) < getIndex(targetKey.value))
  )
)
const carryTargets = computed(() =>
  questions.value.filter(
    (question) =>
      SURVEY_CARRY_OPTION_TARGET_TYPES.includes(question.type) ||
      SURVEY_CARRY_ROW_TARGET_TYPES.includes(question.type)
  )
)
const targetName = computed(() => {
  const target = questionMap.value.get(targetKey.value ?? '')
  return target && isFixedMatrixType(target.type) ? '矩阵行' : '选项'
})

const dynamicCarry = computed(() =>
  [sourceKey.value, targetKey.value].some((key) => {
    const question = questionMap.value.get(key ?? '')
    return !!question && isDynamicOption(question)
  })
) // 源题或目标题是动态选项，此时目标题整体改用源题的选项
const carryTip = computed(() =>
  dynamicCarry.value
    ? '源题或目标题使用系统字典或外部接口的选项，确定后目标题改用与源题相同的选项，原有选项不保留。'
    : `确定后把源题的选项同步为目标题的${targetName.value}，已同步的项保留目标题中的文案与设置。之后修改源题选项时，需要重新同步。`
)

/** 两题能否关联选项；源题是动态选项时，目标题必须支持相同的选项来源 */
function isCarrySupported(source?: SurveyQuestion, target?: SurveyQuestion): boolean {
  return (
    !source ||
    !target ||
    !isDynamicOption(source) ||
    SURVEY_DYNAMIC_OPTION_TYPES.includes(target.type)
  )
}

/** 获取题目位置，不存在时为 -1 */
function getIndex(key?: string): number {
  return orderMap.value.get(key ?? '') ?? -1
}

/** 打开弹窗 */
function open(rule: Partial<SurveyLogicRule> = {}, lockTarget = false) {
  resetForm(rule, lockTarget)
  dialogVisible.value = true
}

/** 按规则重置表单；新增条件类规则时，默认带一个空条件 */
function resetForm(rule: Partial<SurveyLogicRule>, lockTarget: boolean) {
  ruleId.value = rule.id
  targetLocked.value = lockTarget
  action.value = rule.action ?? SurveyLogicActionEnum.SHOW
  match.value = rule.match ?? SurveyLogicMatchEnum.ALL
  conditions.value = (rule.conditions ?? []).map(toConditionItem)
  targets.value = [...(rule.targets ?? [])]
  anchor.value = rule.anchor
  sourceKey.value = rule.sourceQuestionKey
  targetKey.value = rule.targetQuestionKey
  mode.value = rule.mode ?? SurveyLogicModeEnum.SELECTED
  keepOthers.value = true
  setValue.value = cloneDeep(rule.setValue)
  clearOnUnmatch.value = rule.clearOnUnmatch === true
  errors.value = []
  if (!rule.id && action.value !== SurveyLogicActionEnum.SHOW_OPTIONS) {
    handleAddCondition()
  }
}

/** 条件附加编号，用作列表标识 */
function toConditionItem(value: SurveyLogicCondition) {
  return {
    id: createSurveyKey('c_'),
    value
  }
}

/** 添加条件 */
function handleAddCondition() {
  conditions.value.push(toConditionItem({ questionKey: '', op: SurveyLogicOperatorEnum.ANSWERED }))
}

/** 切换动作；不同动作的目标题含义不同，清空重选 */
function handleActionChange() {
  targets.value = []
  anchor.value = undefined
  sourceKey.value = undefined
  targetKey.value = undefined
  setValue.value = undefined
  clearOnUnmatch.value = false
  errors.value = []
}

/** 切换赋值的目标题；不同题目的值不能沿用，判断题的开关默认为否 */
function handleSetValueTarget() {
  setValue.value =
    setValueQuestion.value?.type === SurveyQuestionTypeEnum.BOOLEAN ? false : undefined
}

/** 组装规则 */
function buildRule(): SurveyLogicRule {
  const rule: SurveyLogicRule = {
    id: ruleId.value ?? createSurveyKey('l_'),
    action: action.value,
    match: match.value,
    conditions: cloneDeep(conditions.value.map((item) => item.value))
  }
  if (action.value === SurveyLogicActionEnum.SHOW || action.value === SurveyLogicActionEnum.JUMP) {
    // 目标题按题目顺序保存，描述与题序一致
    rule.targets = [...targets.value].sort((a, b) => getIndex(a) - getIndex(b))
  }
  if (isFlowAction(action.value) && anchor.value) {
    rule.anchor = anchor.value
  }
  if (isSetValue.value) {
    rule.targetQuestionKey = targetKey.value
    rule.setValue = cloneDeep(setValue.value)
    rule.clearOnUnmatch = clearOnUnmatch.value
  }
  return rule
}

/** 校验条件的比较值是否完整 */
function isConditionComplete({ op, value }: SurveyLogicCondition): boolean {
  if (isAnswerOperator(op)) {
    return true
  }
  const values: unknown[] = Array.isArray(value) ? value : [value]
  const count = op === SurveyLogicOperatorEnum.BETWEEN ? 2 : 1
  return values.length >= count && !values.some(isEmptyValue)
}

/** 校验区间的起始值不大于结束值；日期与时间的格式固定，可以按文本比较 */
function isRangeOrdered({ op, value }: SurveyLogicCondition): boolean {
  return op !== SurveyLogicOperatorEnum.BETWEEN || value[0] <= value[1]
}

/** 校验规则；只允许向后显示、跳转，避免自引用与环路，其余问题由保存后的问卷检查提示 */
function validateRule(rule: SurveyLogicRule): string[] {
  const conditions = rule.conditions ?? []
  const targetKeys = rule.targets ?? []
  const messages: string[] = []
  // 1. 条件
  if (conditions.some(({ questionKey }) => getIndex(questionKey) < 0)) {
    messages.push('条件引用了不存在的题目')
  }
  if (!conditions.every(isConditionComplete)) {
    messages.push('条件缺少比较值')
  } else if (!conditions.every(isRangeOrdered)) {
    messages.push('区间的起始值不能大于结束值')
  }
  // 2. 触发题
  const isShow = rule.action === SurveyLogicActionEnum.SHOW
  const isFlow = isFlowAction(rule.action)
  if (isFlow && anchorIndex.value < 0) {
    messages.push('请选择触发题')
  } else if (isFlow && anchorIndex.value < lastConditionIndex.value) {
    messages.push('触发题不能早于条件题')
  }
  // 3. 目标题
  if (isShow || rule.action === SurveyLogicActionEnum.JUMP) {
    const targetIndex = targetKeys.length > 0 ? Math.min(...targetKeys.map(getIndex)) : -1
    if (targetIndex < 0) {
      messages.push(isShow ? '请选择要显示的题目' : '请选择要跳转到的题目')
    } else if (targetIndex <= (isShow ? lastConditionIndex.value : anchorIndex.value)) {
      messages.push(isShow ? '显示的题目必须在条件题之后' : '只能跳转到触发题之后的题目')
    }
  }
  // 4. 赋值
  if (isSetValue.value) {
    if (conditions.length === 0) {
      messages.push('请至少添加 1 个条件')
    }
    if (!setValueQuestion.value) {
      messages.push('请选择要赋值的题目')
    } else if (getIndex(targetKey.value) <= lastConditionIndex.value) {
      messages.push('赋值的题目必须在条件题之后')
    } else if (isEmptyValue(setValue.value?.keys ?? setValue.value)) {
      messages.push('请设置要写入的值')
    }
  }
  return messages
}

/** 保存选项关联，同步源题选项 */
async function submitCarry() {
  if (!sourceKey.value || !targetKey.value) {
    errors.value = ['请选择源题和目标题']
    return
  }
  const sourceIndex = getIndex(sourceKey.value)
  const targetIndex = getIndex(targetKey.value)
  if (sourceIndex < 0 || targetIndex < 0) {
    errors.value = ['源题或目标题已不存在，请重新选择']
    return
  }
  if (sourceIndex >= targetIndex) {
    errors.value = ['源题必须在目标题之前']
    return
  }
  if (
    !isCarrySupported(
      questionMap.value.get(sourceKey.value),
      questionMap.value.get(targetKey.value)
    )
  ) {
    errors.value = ['源题使用系统字典或外部接口的选项，目标题只能是单选、多选或下拉题']
    return
  }
  const synced = await syncOptions(
    {
      sourceKey: sourceKey.value,
      targetKey: targetKey.value,
      mode: mode.value,
      keepOthers: keepOthers.value
    },
    ruleId.value
  )
  if (synced) {
    dialogVisible.value = false
  }
}

/** 提交规则 */
async function handleSubmit() {
  errors.value = []
  if (action.value === SurveyLogicActionEnum.SHOW_OPTIONS) {
    await submitCarry()
    return
  }
  if (conditions.value.some(({ value }) => !value.questionKey)) {
    errors.value = ['请为每个条件选择题目，或删除多余的条件']
    return
  }
  const rule = buildRule()
  errors.value = validateRule(rule)
  if (errors.value.length > 0) {
    return
  }
  saveRule(rule)
  dialogVisible.value = false
}

/** 删除规则；取消确认时保留弹窗 */
async function handleDelete() {
  if (ruleId.value && !(await removeRule(ruleId.value))) {
    return
  }
  dialogVisible.value = false
}

/** 供父组件打开逻辑规则弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="820">
    <ElForm label-width="80px" @submit.prevent>
      <ElFormItem v-if="!targetLocked" label="动作">
        <template #label>
          <Tooltip title="动作" :message="actionDescription" />
        </template>
        <ElRadioGroup
          v-model="action"
          :disabled="!!ruleId && action === SurveyLogicActionEnum.SHOW_OPTIONS"
          @change="handleActionChange"
        >
          <ElRadioButton
            v-for="item in LOGIC_ACTIONS"
            :key="item.value"
            :value="item.value"
            :disabled="!!ruleId && item.value === SurveyLogicActionEnum.SHOW_OPTIONS"
          >
            {{ item.label }}
          </ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>

      <!-- 选项关联 -->
      <template v-if="action === SurveyLogicActionEnum.SHOW_OPTIONS">
        <ElFormItem label="源题">
          <ElSelect v-model="sourceKey" filterable placeholder="选择前面的选择题" class="!w-full">
            <ElOption
              v-for="item in sourceQuestions"
              :key="item.key"
              :label="labels.get(item.key)"
              :value="item.key"
              :disabled="
                !!targetKey &&
                (getIndex(item.key) >= getIndex(targetKey) ||
                  !isCarrySupported(item, questionMap.get(targetKey)))
              "
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="目标题">
          <ElSelect
            v-model="targetKey"
            filterable
            :disabled="targetLocked"
            placeholder="选择要显示选项的题目"
            class="!w-full"
          >
            <ElOption
              v-for="item in carryTargets"
              :key="item.key"
              :label="labels.get(item.key)"
              :value="item.key"
              :disabled="
                !!sourceKey &&
                (getIndex(item.key) <= getIndex(sourceKey) ||
                  !isCarrySupported(questionMap.get(sourceKey), item))
              "
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem label="显示">
          <ElRadioGroup v-model="mode">
            <ElRadio v-for="item in MODES" :key="item.value" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem v-if="!dynamicCarry" :label="`原有${targetName}`">
          <ElRadioGroup v-model="keepOthers">
            <ElRadio v-for="item in KEEP_OPTIONS" :key="item.label" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElAlert :title="carryTip" type="info" :closable="false" />
      </template>

      <!-- 条件 -->
      <template v-else>
        <ElFormItem label="条件">
          <div class="w-full">
            <div v-if="conditions.length > 1" class="mb-8px">
              满足
              <ElSelect v-model="match" aria-label="条件关系" class="!w-90px">
                <ElOption
                  v-for="item in MATCHES"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </ElSelect>
              条件时
            </div>
            <LogicCondition
              v-for="(item, index) in conditions"
              :key="item.id"
              :condition="item.value"
              :questions="conditionQuestions"
              :is-disabled="(key) => getIndex(key) >= conditionLimit"
              @change="(value) => (item.value = value)"
              @remove="conditions.splice(index, 1)"
            />
            <ElButton link type="primary" @click="handleAddCondition">
              <Icon icon="ep:plus" class="mr-2px" />添加条件
            </ElButton>
            <span
              v-if="conditions.length === 0"
              class="ml-8px text-12px text-[var(--el-text-color-secondary)]"
            >
              {{ isSetValue ? '请至少添加 1 个条件' : '没有条件时始终执行' }}
            </span>
          </div>
        </ElFormItem>
        <ElFormItem v-if="isFlowAction(action)" label="触发题">
          <ElSelect
            v-model="anchor"
            clearable
            filterable
            placeholder="答完最后一个条件题后触发"
            class="!w-full"
          >
            <ElOption
              v-for="item in questions"
              :key="item.key"
              :label="labels.get(item.key)"
              :value="item.key"
              :disabled="getIndex(item.key) < lastConditionIndex"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="action === SurveyLogicActionEnum.SHOW" label="显示题目">
          <ElSelect
            v-model="targets"
            multiple
            filterable
            placeholder="选择条件题之后的题目"
            class="!w-full"
          >
            <ElOption
              v-for="item in questions"
              :key="item.key"
              :label="labels.get(item.key)"
              :value="item.key"
              :disabled="getIndex(item.key) <= lastConditionIndex"
            />
          </ElSelect>
        </ElFormItem>
        <ElFormItem v-if="action === SurveyLogicActionEnum.JUMP" label="跳转到">
          <ElSelect
            :model-value="targets[0]"
            filterable
            placeholder="选择触发题之后的题目"
            class="!w-full"
            @change="(key: string) => (targets = [key])"
          >
            <ElOption
              v-for="item in questions"
              :key="item.key"
              :label="labels.get(item.key)"
              :value="item.key"
              :disabled="getIndex(item.key) <= anchorIndex"
            />
          </ElSelect>
        </ElFormItem>
        <template v-if="isSetValue">
          <ElFormItem label="目标题">
            <ElSelect
              v-model="targetKey"
              filterable
              placeholder="选择条件题之后的题目"
              no-data-text="条件题之后没有支持赋值的题目"
              class="!w-full"
              @change="handleSetValueTarget"
            >
              <ElOption
                v-for="item in setValueQuestions"
                :key="item.key"
                :label="labels.get(item.key)"
                :value="item.key"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem v-if="setValueQuestion" label="写入">
            <LogicSetValue
              :key="setValueQuestion.key"
              v-model="setValue"
              :question="setValueQuestion"
            />
          </ElFormItem>
          <ElFormItem label="恢复">
            <template #label>
              <Tooltip
                title="恢复"
                message="条件由满足变为不满足时清空目标题，包括填写人自己修改过的答案"
              />
            </template>
            <ElSwitch v-model="clearOnUnmatch" active-text="条件不满足时清空" />
          </ElFormItem>
        </template>
      </template>
      <ElAlert
        v-for="item in errors"
        :key="item"
        :title="item"
        type="error"
        :closable="false"
        class="!mt-8px"
      />
      <ElAlert
        v-if="isFlowAction(action) && logicRules.length > 1"
        title="同一触发题有多条跳转或结束逻辑时，按列表顺序执行第一条成立的。"
        type="info"
        :closable="false"
        class="!mt-8px"
      />
    </ElForm>
    <template #footer>
      <ElButton v-if="ruleId" type="danger" plain class="float-left" @click="handleDelete">
        删除
      </ElButton>
      <ElButton type="primary" @click="handleSubmit">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
