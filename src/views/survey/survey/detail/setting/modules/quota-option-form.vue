<!-- 设置选项与矩阵格的名额 -->
<script lang="ts" setup>
import type { SurveyOptionQuotaCreateListReqVO } from '@/api/survey/survey/option-quota'
import type { SurveyQuestion } from '@/api/survey/types'

import {
  createSurveyOptionQuotaList,
  getSurveyOptionQuotaList
} from '@/api/survey/survey/option-quota'
import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum, SurveyQuotaFullStrategyEnum } from '@/utils/constants'
import {
  buildSlotItemKey,
  getQuestionTypeMeta,
  isDynamicOption
} from '@/views/survey/components/schema'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyQuotaOptionForm' })
const emit = defineEmits<{ success: [] }>()

const MAX_ITEMS = 500 // 单次新增上限

const message = useMessage()
const { questions, readonly, setting } = useSettingContext()

const dialogVisible = ref(false)
const formLoading = ref(false)
const questionKey = ref<string>()
const fullStrategy = ref<number>(SurveyQuotaFullStrategyEnum.DISABLE_OPTION)
const batchLimit = ref<number>()
const limits = ref<Record<string, number | undefined>>({}) // 名额项标识 → 名额，留空表示不限
const existing = ref<Record<string, number>>({}) // 名额项标识 → 已设置的名额
const quotaQuestions = computed(() =>
  questions.value.filter(
    ({ question }) =>
      question.type !== SurveyQuestionTypeEnum.BOOKING &&
      getQuestionTypeMeta(question.type)?.quotable &&
      !isDynamicOption(question)
  )
)
const question = computed(
  () => questions.value.find((item) => item.key === questionKey.value)?.question
)
const itemKeys = computed(() => (question.value ? getItemKeys(question.value) : []))
const isMatrix = computed(() => !!question.value?.rows?.length)
const filledItemKeys = computed(() =>
  itemKeys.value.filter(
    (itemKey) => typeof limits.value[itemKey] === 'number' && existing.value[itemKey] === undefined
  )
)

/** 获取题目的名额项标识：选择题为选项，矩阵题为行列交叉格 */
function getItemKeys(data: SurveyQuestion): string[] {
  if (data.rows?.length) {
    return data.rows.flatMap((row) =>
      (data.cols ?? []).map((col) => buildSlotItemKey(row.key, col.key))
    )
  }
  return (data.options ?? []).map((option) => option.key)
}

/** 打开表单 */
function open() {
  questionKey.value = undefined
  fullStrategy.value = SurveyQuotaFullStrategyEnum.DISABLE_OPTION
  batchLimit.value = undefined
  limits.value = {}
  existing.value = {}
  dialogVisible.value = true
}

/** 选择题目后加载已设置的名额 */
async function handleQuestionChange() {
  limits.value = {}
  existing.value = {}
  if (!questionKey.value) {
    return
  }
  formLoading.value = true
  try {
    const list = await getSurveyOptionQuotaList(setting.value.surveyId, questionKey.value)
    existing.value = Object.fromEntries(list.map((item) => [item.itemKey, item.limitCount]))
  } finally {
    formLoading.value = false
  }
}

/** 填充未设置的名额 */
function handleFill() {
  if (batchLimit.value === undefined) {
    return
  }
  for (const itemKey of itemKeys.value) {
    if (existing.value[itemKey] === undefined) {
      limits.value[itemKey] = batchLimit.value
    }
  }
}

/** 提交表单 */
async function submitForm() {
  // 填写期间权限可能变化
  if (readonly.value) {
    message.warning('没有编辑权限，不能新增名额')
    return
  }
  if (!questionKey.value || filledItemKeys.value.length === 0) {
    message.warning('请至少填写一个名额')
    return
  }
  if (filledItemKeys.value.length > MAX_ITEMS) {
    message.warning(`单次最多设置 ${MAX_ITEMS} 个名额，请分批保存`)
    return
  }
  const items: SurveyOptionQuotaCreateListReqVO['items'] = filledItemKeys.value.map((itemKey) => ({
    questionKey: questionKey.value as string,
    itemKey,
    limitCount: limits.value[itemKey] as number,
    fullStrategy: fullStrategy.value
  }))
  formLoading.value = true
  try {
    // 提交请求
    await createSurveyOptionQuotaList({ surveyId: setting.value.surveyId, items })
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="设置名额" width="760">
    <ElForm v-loading="formLoading" label-width="90px">
      <ElFormItem label="题目" required>
        <ElSelect
          v-model="questionKey"
          filterable
          placeholder="请选择题目"
          no-data-text="问卷中没有支持名额的选择题或矩阵题，使用系统字典或外部接口选项的题目不支持"
          class="!w-full"
          @change="handleQuestionChange"
        >
          <ElOption
            v-for="item in quotaQuestions"
            :key="item.key"
            :label="item.label"
            :value="item.key"
          />
        </ElSelect>
      </ElFormItem>
      <template v-if="question">
        <ElFormItem label="满额后">
          <ElRadioGroup v-model="fullStrategy">
            <ElRadio :value="SurveyQuotaFullStrategyEnum.DISABLE_OPTION">该项不可再选</ElRadio>
            <ElRadio :value="SurveyQuotaFullStrategyEnum.STOP_COLLECT">整份问卷停止收集</ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="批量填写">
          <ElInputNumber
            v-model="batchLimit"
            :min="0"
            :max="999999"
            :precision="0"
            controls-position="right"
            class="!w-150px"
          />
          <ElButton class="ml-10px" :disabled="batchLimit === undefined" @click="handleFill">
            填入全部
          </ElButton>
          <span class="ml-10px text-12px text-[var(--el-text-color-secondary)]">
            留空表示不限，0 表示关闭该项
          </span>
        </ElFormItem>
        <ElFormItem label="名额">
          <!-- 矩阵：行列网格 -->
          <ElTable v-if="isMatrix" :data="question.rows" max-height="360" border>
            <ElTableColumn label="行" width="150" fixed="left" show-overflow-tooltip>
              <template #default="{ row }">{{ toPlainText(row.label) }}</template>
            </ElTableColumn>
            <ElTableColumn
              v-for="col in question.cols"
              :key="col.key"
              :label="toPlainText(col.label)"
              min-width="130"
            >
              <template #default="{ row }">
                <span v-if="existing[buildSlotItemKey(row.key, col.key)] !== undefined">
                  已设置 {{ existing[buildSlotItemKey(row.key, col.key)] }}
                </span>
                <ElInputNumber
                  v-else
                  v-model="limits[buildSlotItemKey(row.key, col.key)]"
                  :min="0"
                  :max="999999"
                  :precision="0"
                  :controls="false"
                  placeholder="不限"
                  class="!w-full"
                />
              </template>
            </ElTableColumn>
          </ElTable>
          <!-- 选项 -->
          <ElTable v-else :data="question.options" max-height="360">
            <ElTableColumn label="选项" min-width="240" show-overflow-tooltip>
              <template #default="{ row }">{{ toPlainText(row.label) }}</template>
            </ElTableColumn>
            <ElTableColumn label="名额" width="200">
              <template #default="{ row }">
                <span v-if="existing[row.key] !== undefined">已设置 {{ existing[row.key] }}</span>
                <ElInputNumber
                  v-else
                  v-model="limits[row.key]"
                  :min="0"
                  :max="999999"
                  :precision="0"
                  controls-position="right"
                  placeholder="不限"
                  class="!w-150px"
                />
              </template>
            </ElTableColumn>
          </ElTable>
          <div class="mt-6px text-12px text-[var(--el-text-color-secondary)]">
            已设置的名额请在列表中修改。新增名额会先计入已有的有效答卷
          </div>
        </ElFormItem>
      </template>
    </ElForm>
    <template #footer>
      <ElButton
        type="primary"
        :disabled="formLoading || filledItemKeys.length === 0"
        @click="submitForm"
      >
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
