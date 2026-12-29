<!-- 计分题新增和编辑表单，确定后写回测评设置，由面板统一保存 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { SurveyEvaluationDimension, SurveyEvaluationItem } from '@/api/survey/types'
import type { SurveyQuestionOption } from '@/views/survey/utils'

import { cloneDeep } from '@/utils'
import { SurveyEvaluationModeEnum } from '@/utils/constants'
import { getNumberRule, SURVEY_SINGLE_CHOICE_TYPES } from '@/views/survey/components/schema'

import { EVALUATION_MODES, getEvaluationModes, getScoreTargets } from './evaluation-item'

defineOptions({ name: 'SurveyEvaluationItemForm' })
const props = defineProps<{
  dimensions: SurveyEvaluationDimension[]
  items: SurveyEvaluationItem[]
  questions: SurveyQuestionOption[] // 支持计分的题目
}>()
const emit = defineEmits<{ submit: [data: SurveyEvaluationItem] }>()

const MAX_SCORE = 999.99

const dialogVisible = ref(false)
const editing = ref(false)
const formData = ref<SurveyEvaluationItem>(getDefaultData())
const formRules: FormRules = {
  questionKey: [{ required: true, message: '题目不能为空', trigger: 'change' }],
  correctKeys: [{ required: true, type: 'array', message: '正确答案不能为空', trigger: 'change' }],
  fullScore: [{ required: true, message: '满分不能为空', trigger: 'blur' }]
}
const formRef = ref<FormInstance>()
const question = computed(
  () => props.questions.find((item) => item.key === formData.value.questionKey)?.question
)
const modes = computed(() => {
  const values = question.value ? getEvaluationModes(question.value) : []
  return EVALUATION_MODES.filter((item) => values.includes(item.value))
})
const targets = computed(() => (question.value ? getScoreTargets(question.value) : []))
const single = computed(
  () => !!question.value && SURVEY_SINGLE_CHOICE_TYPES.includes(question.value.type)
)
const unbounded = computed(
  () =>
    formData.value.mode === SurveyEvaluationModeEnum.NUMBER_VALUE &&
    !!question.value &&
    getNumberRule(question.value).max === null
) // 数值没有上限时，需要填写理论最高分

/** 表单默认值 */
function getDefaultData(): SurveyEvaluationItem {
  return {
    questionKey: '',
    mode: SurveyEvaluationModeEnum.OPTION_SUM,
    scores: {},
    correctKeys: []
  }
}

/** 打开表单 */
function open(row?: SurveyEvaluationItem) {
  resetForm()
  editing.value = !!row
  formData.value = { ...getDefaultData(), ...cloneDeep(row) }
  formData.value.scores ??= {}
  formData.value.correctKeys ??= []
  dialogVisible.value = true
}

/** 选择题目：带出该题支持的计分方式 */
function handleQuestionChange() {
  const { dimensionKey, questionKey } = formData.value
  formData.value = {
    ...getDefaultData(),
    questionKey,
    dimensionKey,
    mode: modes.value[0]?.value ?? SurveyEvaluationModeEnum.OPTION_SUM
  }
}

/** 确定，只保留当前计分方式用到的字段 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  const { correctKeys, dimensionKey, factor, fullScore, mode, questionKey, scores } = formData.value
  const data: SurveyEvaluationItem = { questionKey, mode }
  if (dimensionKey) {
    data.dimensionKey = dimensionKey
  }
  if (mode === SurveyEvaluationModeEnum.ALL_CORRECT) {
    data.correctKeys = correctKeys
    data.fullScore = fullScore
  } else if (targets.value.length > 0) {
    data.scores = Object.fromEntries(targets.value.map(({ key }) => [key, scores?.[key] ?? 0]))
  } else {
    data.factor = factor ?? 1
    if (unbounded.value) {
      data.fullScore = fullScore
    }
  }
  emit('submit', data)
  dialogVisible.value = false
}

/** 重置表单 */
function resetForm() {
  formData.value = getDefaultData()
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="editing ? '编辑计分题' : '添加计分题'" width="620">
    <ElForm ref="formRef" :model="formData" :rules="formRules" label-width="100px">
      <ElFormItem label="题目" prop="questionKey">
        <ElSelect
          v-model="formData.questionKey"
          filterable
          :disabled="editing"
          placeholder="请选择题目"
          class="!w-full"
          @change="handleQuestionChange"
        >
          <ElOption
            v-for="item in questions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
            :disabled="items.some((row) => row.questionKey === item.key)"
          />
        </ElSelect>
      </ElFormItem>
      <template v-if="question">
        <ElFormItem label="计分方式" prop="mode">
          <ElRadioGroup v-model="formData.mode">
            <ElRadio v-for="item in modes" :key="item.value" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
          <div class="w-full text-12px text-[var(--el-text-color-secondary)]">
            {{ modes.find((item) => item.value === formData.mode)?.tip }}
          </div>
        </ElFormItem>
        <ElFormItem label="所属维度" prop="dimensionKey">
          <ElSelect
            v-model="formData.dimensionKey"
            clearable
            placeholder="仅计入总分"
            no-data-text="还没有维度"
            class="!w-260px"
          >
            <ElOption
              v-for="item in dimensions"
              :key="item.key"
              :label="item.name || '未命名维度'"
              :value="item.key"
            />
          </ElSelect>
        </ElFormItem>
        <!-- 全对得分 -->
        <template v-if="formData.mode === SurveyEvaluationModeEnum.ALL_CORRECT">
          <ElFormItem label="正确答案" prop="correctKeys">
            <ElCheckboxGroup v-model="formData.correctKeys" :max="single ? 1 : undefined">
              <ElCheckbox v-for="item in targets" :key="item.key" :value="item.key">
                {{ item.label }}
              </ElCheckbox>
            </ElCheckboxGroup>
          </ElFormItem>
          <ElFormItem label="满分" prop="fullScore">
            <ElInputNumber
              v-model="formData.fullScore"
              :min="-MAX_SCORE"
              :max="MAX_SCORE"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
          </ElFormItem>
        </template>
        <!-- 逐项配分 -->
        <ElFormItem v-else-if="targets.length > 0 && formData.scores" label="分值">
          <ElScrollbar max-height="300px" class="w-full">
            <div
              v-for="item in targets"
              :key="item.key"
              class="mb-8px flex items-center gap-12px pr-10px"
            >
              <span class="min-w-0 flex-1 truncate" :title="item.label">{{ item.label }}</span>
              <ElInputNumber
                v-model="formData.scores[item.key]"
                :min="-MAX_SCORE"
                :max="MAX_SCORE"
                :precision="2"
                controls-position="right"
                placeholder="0"
                class="!w-150px"
              />
            </div>
          </ElScrollbar>
        </ElFormItem>
        <!-- 数值换算 -->
        <template v-else>
          <ElFormItem label="系数" prop="factor">
            <ElInputNumber
              v-model="formData.factor"
              :min="-MAX_SCORE"
              :max="MAX_SCORE"
              :precision="2"
              controls-position="right"
              placeholder="1"
              class="!w-full"
            />
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              可为负数，用于反向计分
            </div>
          </ElFormItem>
          <ElFormItem v-if="unbounded" label="理论最高分" prop="fullScore">
            <ElInputNumber
              v-model="formData.fullScore"
              :precision="2"
              controls-position="right"
              class="!w-full"
            />
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              该题没有设置最大值，需要指定用于计算得分率
            </div>
          </ElFormItem>
        </template>
      </template>
    </ElForm>
    <template #footer>
      <ElButton type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
