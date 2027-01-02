<!-- 题目属性：标题、说明、必填、题型与该题型的全部设置 -->
<script lang="ts" setup>
import type { SurveyQuestion } from '@/api/survey/types'

import { useClipboard } from '@/hooks/web/useClipboard'
import { toPlainText } from '@/utils'
import {
  SurveyLogicActionEnum,
  SurveyLogicApplyToEnum,
  SurveyLogicModeEnum,
  SurveyQuestionTypeEnum
} from '@/utils/constants'
import { isUrlPrefillable } from '@/views/survey/components/form'
import {
  getQuestionTypeMeta,
  isAnswerable,
  isFixedMatrixType,
  SURVEY_CARRY_OPTION_TARGET_TYPES,
  SURVEY_CARRY_ROW_TARGET_TYPES,
  SURVEY_CARRY_SOURCE_TYPES,
  SURVEY_DYNAMIC_OPTION_TYPES,
  SURVEY_MEMBER_TYPES,
  SURVEY_OCR_TYPES,
  SURVEY_SCORE_CONFIG_TYPES
} from '@/views/survey/components/schema'

import PlainInput from '../common/plain-input.vue'
import { useAreas } from '../composables/use-areas'
import { useDesigner } from '../composables/use-designer'
import { useContentEditor, useRichText } from '../composables/use-rich-text'
import {
  describeRule,
  getCheckItemTip,
  getConvertibleTypes,
  getRuleQuestionKeys,
  getScoreConfigCount,
  hasAddressCondition,
  isRequiredSupported,
  isRichText
} from '../utils'
import AxisList from './axis-list.vue'
import BlankSentence from './blank-sentence.vue'
import CarouselImages from './carousel-images.vue'
import ChildList from './child-list.vue'
import FormulaEditor from './formula-editor.vue'
import HotspotField from './hotspot-field.vue'
import LogicRuleDialog from './logic-rule-dialog.vue'
import OcrConfig from './ocr-config.vue'
import OptionSource from './option-source.vue'
import PropFields from './prop-fields.vue'
import QuestionOptions from './question-options.vue'
import ScoreConfigDialog from './score-config-dialog.vue'

defineOptions({ name: 'SurveyDesignerQuestionPanel' })

const props = defineProps<{
  question: SurveyQuestion // 选中的题目
}>()

const TEXT_BUTTON_CLASS =
  'block w-full cursor-pointer border border-transparent rounded-4px border-solid bg-[var(--el-fill-color-light)] px-10px py-5px text-left text-13px text-[var(--el-text-color-regular)] leading-20px [overflow-wrap:anywhere] hover:border-[var(--el-color-primary)]' // 点击后编辑或定位的文本块

const {
  changeType,
  checkItems,
  editQuestion,
  labels,
  locateRule,
  logicRules,
  numbers,
  questionMap,
  questions,
  removeRule,
  updateQuestion
} = useDesigner()
const message = useMessage()
const { copy } = useClipboard()
const openRichText = useRichText()
const openContentEditor = useContentEditor()
const { areaNames, loadAreas } = useAreas()

const sentenceRef = ref<InstanceType<typeof BlankSentence>>()
const ruleDialogRef = ref<InstanceType<typeof LogicRuleDialog>>()
const scoreDialogRef = ref<InstanceType<typeof ScoreConfigDialog>>()

const key = computed(() => props.question.key)
const type = computed(() => props.question.type)
const meta = computed(() => getQuestionTypeMeta(type.value))
const convertibleTypes = computed(() => [type.value, ...getConvertibleTypes(type.value)])
const problems = computed(() => checkItems.value.filter((item) => item.questionKey === key.value))
const rules = computed(() =>
  logicRules.value.filter((rule) => getRuleQuestionKeys(rule).includes(key.value))
) // 与本题有关的逻辑
const hasAddress = computed(() => hasAddressCondition(rules.value, questionMap.value))
const carryRule = computed(() =>
  logicRules.value.find(
    (rule) =>
      rule.action === SurveyLogicActionEnum.SHOW_OPTIONS && rule.targetQuestionKey === key.value
  )
) // 决定本题选项的关联规则
const isCarryTarget = computed(
  () =>
    SURVEY_CARRY_OPTION_TARGET_TYPES.includes(type.value) ||
    SURVEY_CARRY_ROW_TARGET_TYPES.includes(type.value)
)
const hasCarrySource = computed(() => {
  const index = questions.value.findIndex((question) => question.key === key.value)
  return questions.value
    .slice(0, Math.max(0, index))
    .some((question) => SURVEY_CARRY_SOURCE_TYPES.includes(question.type))
})
const hasOptions = computed(
  () => !!props.question.options && type.value !== SurveyQuestionTypeEnum.CASCADER
)
const hasScoreConfig = computed(() => SURVEY_SCORE_CONFIG_TYPES.includes(type.value))
const scoreConfigText = computed(() => {
  const count = hasScoreConfig.value ? getScoreConfigCount(props.question) : 0
  return count > 0 ? `已配置 ${count} 个分值` : '设置释义与追问'
})

/** 复制题目 Key */
async function handleCopyKey() {
  if (await copy(key.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 编辑富文本 */
function handleRichText(field: 'description' | 'title', title: string) {
  openRichText({
    title,
    value: props.question[field],
    questionKey: key.value,
    onConfirm: (html) =>
      updateQuestion(key.value, { [field]: field === 'title' ? html : html || undefined })
  })
}

/** 修改横向填空的句子；取消确认时恢复原来的句子 */
async function handleSentence(question: SurveyQuestion) {
  if (!(await editQuestion(question))) {
    sentenceRef.value?.reset()
  }
}

/** 从前面的题目同步选项 */
function handleSync() {
  ruleDialogRef.value?.open(
    carryRule.value ?? {
      action: SurveyLogicActionEnum.SHOW_OPTIONS,
      targetQuestionKey: key.value,
      mode: SurveyLogicModeEnum.SELECTED,
      applyTo: isFixedMatrixType(type.value)
        ? SurveyLogicApplyToEnum.MATRIX_ROWS
        : SurveyLogicApplyToEnum.OPTIONS
    },
    true
  )
}

/** 有省市区条件时，加载地区名称用于描述 */
watch(hasAddress, (value) => value && loadAreas(), { immediate: true })
</script>

<template>
  <ElForm label-position="top" class="question-panel" @submit.prevent>
    <div class="mb-12px flex items-center gap-8px">
      <Icon v-if="meta" :icon="meta.icon" :size="16" />
      <span class="font-600">
        {{ numbers.has(question.key) ? `第 ${numbers.get(question.key)} 题` : meta?.name }}
      </span>
      <ElSelect
        v-if="convertibleTypes.length > 1"
        :model-value="question.type"
        aria-label="题型"
        class="ml-auto !w-130px"
        @change="(value: string) => changeType(question.key, value)"
      >
        <ElOption
          v-for="item in convertibleTypes"
          :key="item"
          :label="getQuestionTypeMeta(item)?.name"
          :value="item"
        />
      </ElSelect>
      <span v-else-if="numbers.has(question.key)" class="ml-auto">{{ meta?.name }}</span>
    </div>
    <ElAlert
      v-for="item in problems"
      :key="item.code + item.message"
      :title="item.message + getCheckItemTip(item)"
      :type="item.level === 'ERROR' ? 'error' : 'warning'"
      :closable="false"
      class="!mb-8px"
    />

    <ElAlert
      v-if="question.type === SurveyQuestionTypeEnum.PAGE_BREAK"
      title="分页符把问卷分为多页，仅在外观的分页方式为「按分页符」时生效。首尾或连续的分页符会自动跳过。"
      type="info"
      :closable="false"
    />
    <template v-else>
      <!-- 标题与说明 -->
      <ElFormItem>
        <template #label>
          <span class="flex items-center justify-between">
            标题
            <ElButton link type="primary" @click="handleRichText('title', '编辑标题')">
              排版与引用
            </ElButton>
          </span>
        </template>
        <button
          v-if="isRichText(question.title)"
          type="button"
          :class="TEXT_BUTTON_CLASS"
          @click="handleRichText('title', '编辑标题')"
        >
          {{ toPlainText(question.title) || '（图片标题）' }}
        </button>
        <PlainInput
          v-else
          :model-value="question.title"
          multiline
          placeholder="请输入标题"
          @update:model-value="(title) => updateQuestion(question.key, { title }, true)"
        />
      </ElFormItem>
      <ElFormItem v-if="question.type === SurveyQuestionTypeEnum.DESCRIPTION">
        <template #label>
          <span class="flex items-center justify-between">
            内容
            <ElButton link type="primary" @click="openContentEditor(question)">编辑</ElButton>
          </span>
        </template>
        <button type="button" :class="TEXT_BUTTON_CLASS" @click="openContentEditor(question)">
          {{ toPlainText(question.props?.content) || '点击编辑图文内容' }}
        </button>
      </ElFormItem>
      <ElFormItem v-else-if="question.type === SurveyQuestionTypeEnum.CAROUSEL" label="图片">
        <CarouselImages :key="question.key" :question="question" @change="editQuestion" />
      </ElFormItem>
      <template v-else>
        <ElFormItem>
          <template #label>
            <span class="flex items-center justify-between">
              说明
              <ElButton link type="primary" @click="handleRichText('description', '编辑说明')">
                编辑
              </ElButton>
            </span>
          </template>
          <button
            type="button"
            :class="TEXT_BUTTON_CLASS"
            @click="handleRichText('description', '编辑说明')"
          >
            {{ toPlainText(question.description) || '选填，显示在标题下方' }}
          </button>
        </ElFormItem>
        <ElFormItem v-if="isRequiredSupported(question.type)" label="必填">
          <ElSwitch
            :model-value="!!question.required"
            @change="(value) => updateQuestion(question.key, { required: !!value })"
          />
        </ElFormItem>
        <ElFormItem v-if="isAnswerable(question.type)" label="公开报表展示统计">
          <template #label>
            <Tooltip
              title="公开报表展示统计"
              message="关闭后，公开统计报表与提交后的投票结果不展示本题，后台仍可查看；发布后生效"
            />
          </template>
          <ElSwitch
            :model-value="question.statEnabled !== false"
            @change="
              (value) => updateQuestion(question.key, { statEnabled: value ? undefined : false })
            "
          />
        </ElFormItem>
      </template>

      <!-- 选项关联 -->
      <ElFormItem v-if="isCarryTarget && (carryRule || hasCarrySource)" label="选项关联">
        <div v-if="carryRule" class="w-full">
          <div class="text-13px leading-20px">
            {{ describeRule(carryRule, questionMap, labels, areaNames) }}
          </div>
          <ElButton link type="primary" @click="handleSync">重新同步</ElButton>
          <ElButton link type="danger" @click="removeRule(carryRule.id)">解除关联</ElButton>
        </div>
        <ElButton v-else @click="handleSync">从源题同步选项</ElButton>
      </ElFormItem>

      <!-- 选项、行列、填空项与子题 -->
      <ElFormItem v-if="question.rows" label="矩阵行">
        <AxisList :question="question" field="rows" @change="editQuestion" />
      </ElFormItem>
      <ElFormItem v-if="question.cols" label="矩阵列">
        <AxisList :question="question" field="cols" @change="editQuestion" />
      </ElFormItem>
      <ElFormItem
        v-if="
          question.type === SurveyQuestionTypeEnum.CASCADER ||
          SURVEY_DYNAMIC_OPTION_TYPES.includes(question.type)
        "
        label="选项"
      >
        <OptionSource :question="question" :apply="editQuestion" />
      </ElFormItem>
      <HotspotField
        v-else-if="question.type === SurveyQuestionTypeEnum.IMAGE_HOTSPOT"
        :key="question.key"
        :question="question"
        :apply="editQuestion"
      />
      <ElFormItem
        v-else-if="hasOptions"
        :label="question.type === SurveyQuestionTypeEnum.MATRIX_SELECT ? '下拉选项' : '选项'"
      >
        <QuestionOptions :question="question" @change="editQuestion" />
      </ElFormItem>
      <ElFormItem v-if="question.type === SurveyQuestionTypeEnum.HORZ_BLANK" label="句子">
        <template #label>
          <Tooltip title="句子" message="3 个下划线表示一个空位，按顺序对应下方填空项" />
        </template>
        <BlankSentence ref="sentenceRef" :question="question" @change="handleSentence" />
      </ElFormItem>
      <ElFormItem v-if="question.blanks" label="填空项">
        <AxisList :question="question" field="blanks" @change="editQuestion" />
      </ElFormItem>
      <ElFormItem v-if="question.type === SurveyQuestionTypeEnum.SUBFORM" label="子题">
        <ChildList :question="question" />
      </ElFormItem>
      <ElFormItem v-if="question.type === SurveyQuestionTypeEnum.FORMULA" label="公式">
        <FormulaEditor :key="question.key" :question="question" @change="editQuestion" />
      </ElFormItem>

      <!-- 题型属性 -->
      <PropFields :question="question" @change="editQuestion" />
      <OcrConfig
        v-if="SURVEY_OCR_TYPES.includes(question.type)"
        :question="question"
        @change="editQuestion"
      />
      <ElFormItem v-if="hasScoreConfig" label="分值释义与追问">
        <ElButton class="w-full" @click="scoreDialogRef?.open(question)">
          {{ scoreConfigText }}
        </ElButton>
      </ElFormItem>
      <ElAlert
        v-if="question.type === SurveyQuestionTypeEnum.BOOKING"
        title="预约日期、时段和名额在「设置 - 名额与预约」中维护。"
        type="info"
        :closable="false"
        class="!mb-16px"
      />

      <ElAlert
        v-if="SURVEY_MEMBER_TYPES.includes(question.type)"
        title="仅限内部员工问卷：访问方式须为内部员工登录填写，公开分享的问卷不能使用该题型。"
        type="info"
        :closable="false"
        class="!mb-16px"
      />

      <ElFormItem v-if="isUrlPrefillable(question.type)" label="题目 Key">
        <template #label>
          <Tooltip
            title="题目 Key"
            message="在填报链接后追加「题目 Key=值」，可以为本题预填默认值"
          />
        </template>
        <ElInput :model-value="question.key" readonly aria-label="题目 Key">
          <template #append>
            <ElButton @click="handleCopyKey">复制</ElButton>
          </template>
        </ElInput>
      </ElFormItem>

      <!-- 相关逻辑 -->
      <ElFormItem v-if="rules.length > 0" label="相关逻辑">
        <button
          v-for="rule in rules"
          :key="rule.id"
          type="button"
          class="mb-6px"
          :class="TEXT_BUTTON_CLASS"
          @click="locateRule(rule.id)"
        >
          {{ describeRule(rule, questionMap, labels, areaNames) }}
        </button>
      </ElFormItem>
    </template>
    <LogicRuleDialog ref="ruleDialogRef" />
    <ScoreConfigDialog ref="scoreDialogRef" @change="editQuestion" />
  </ElForm>
</template>

<style lang="scss" scoped>
.question-panel {
  :deep(.el-form-item) {
    margin-bottom: 14px;
  }

  :deep(.el-form-item__label) {
    display: block;
    width: 100%;
    padding-right: 0;
  }
}
</style>
