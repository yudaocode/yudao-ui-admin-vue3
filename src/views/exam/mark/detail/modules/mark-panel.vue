<!-- 阅卷：保存后自动跳到下一道待阅题 -->
<script lang="ts" setup>
import type { InputNumberInstance } from 'element-plus'

import type { ExamAnswerDetailRespVO } from '@/api/exam/mark'

import { finishAnswer, getMarkAnswerDetail, scoreQuestion } from '@/api/exam/mark'
import { ExamQuestionMarkStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { ExamQuestionView } from '@/views/exam/question/components'

defineOptions({ name: 'ExamAnswerMarkPanel' })

const props = defineProps<{
  answerId: number // 答卷编号
}>()

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const saving = ref(false)
const detail = ref<ExamAnswerDetailRespVO>()
const onlyManual = ref(true) // 是否只看人工题
const currentId = ref(0) // 当前试题
const score = ref<number>()
const remark = ref('')
const scoreRef = ref<InputNumberInstance>()

const questions = computed(() =>
  (detail.value?.questions ?? []).filter(
    (item) => !onlyManual.value || item.markStatus !== ExamQuestionMarkStatusEnum.AUTO
  )
)
const question = computed(() => questions.value.find((item) => item.id === currentId.value))
const editable = computed(() => !!detail.value?.editable && checkPermi(['exam:mark:score'])) // 待阅卷且有打分权限时，才可以批改
const pendingQuestions = computed(() =>
  (detail.value?.questions ?? []).filter(
    (item) => item.markStatus === ExamQuestionMarkStatusEnum.PENDING
  )
)
const scorable = computed(
  () =>
    editable.value &&
    !!question.value &&
    question.value.markStatus !== ExamQuestionMarkStatusEnum.AUTO
) // 当前试题是否可以打分

/** 加载答卷 */
async function loadDetail() {
  loading.value = true
  try {
    detail.value = await getMarkAnswerDetail(props.answerId)
    handleSelect(currentId.value || (pendingQuestions.value[0] ?? questions.value[0])?.id)
  } finally {
    loading.value = false
  }
}

/** 切换试题 */
async function handleSelect(id?: number) {
  if (!id) {
    return
  }
  currentId.value = id
  const isManual = question.value?.markStatus === ExamQuestionMarkStatusEnum.MANUAL
  score.value = isManual ? question.value?.finalScore : undefined
  remark.value = question.value?.markRemark ?? ''
  await nextTick()
  if (scorable.value) {
    scoreRef.value?.focus()
  }
}

/** 保存当前试题的分数；失败时重新加载，获取最新的打分 */
async function handleSave() {
  if (!scorable.value || saving.value) {
    return false
  }
  if (score.value === undefined || score.value === null) {
    message.warning('请先输入得分')
    return false
  }
  // 固定提交的内容，避免保存期间切换试题后写错
  const current = question.value!
  const submittedScore = score.value
  const submittedRemark = remark.value
  saving.value = true
  try {
    await scoreQuestion({
      answerId: props.answerId,
      id: current.id,
      score: submittedScore,
      remark: submittedRemark
    })
    Object.assign(current, {
      finalScore: submittedScore,
      markRemark: submittedRemark,
      markStatus: ExamQuestionMarkStatusEnum.MANUAL,
      scoreRemark: '人工评分'
    })
    return true
  } catch {
    await loadDetail()
    return false
  } finally {
    saving.value = false
  }
}

/** 保存并跳到下一道待阅题 */
async function handleSaveNext() {
  if (!(await handleSave())) {
    return
  }
  const index = questions.value.findIndex((item) => item.id === currentId.value)
  const next =
    pendingQuestions.value.find(
      (item) => questions.value.findIndex((row) => row.id === item.id) > index
    ) ?? pendingQuestions.value[0]
  if (next) {
    await handleSelect(next.id)
  } else {
    message.success('全部试题已打分，可以完成阅卷')
  }
}

/** 完成阅卷，并返回工作台 */
async function handleFinish() {
  if (!editable.value || saving.value) {
    return
  }
  // 待打分题只要输入有效分数（含 0 分），或已打分题分数/评语变更时，先保存
  const isPending = question.value?.markStatus === ExamQuestionMarkStatusEnum.PENDING
  const changed =
    isPending ||
    score.value !== question.value?.finalScore ||
    remark.value !== (question.value?.markRemark ?? '')
  if (scorable.value && score.value !== undefined && score.value !== null && changed) {
    if (!(await handleSave())) {
      return
    }
  }
  if (pendingQuestions.value.length > 0) {
    message.warning(`还有 ${pendingQuestions.value.length} 道试题没有打分`)
    await handleSelect(pendingQuestions.value[0].id)
    return
  }
  saving.value = true
  try {
    await finishAnswer(props.answerId)
    message.success('操作成功')
    await router.push({ name: 'ExamMarkWorkbench' })
  } finally {
    saving.value = false
  }
}

/** 初始化 */
onMounted(loadDetail)
</script>

<template>
  <div v-loading="loading">
    <ContentWrap>
      <div class="flex flex-wrap items-center gap-12px">
        <span class="text-18px font-bold">{{ detail?.examName }}</span>
        <ElTag v-if="detail?.anonymous" type="info">匿名考生</ElTag>
        <span v-else>{{ detail?.nickname }} {{ detail?.deptName }}</span>
        <span class="text-[var(--el-text-color-secondary)]">
          答卷 {{ detail?.id }}，交卷于 {{ formatDateTime(detail?.submitTime) }}
        </span>
        <div class="ml-auto flex items-center gap-12px">
          <ElCheckbox v-model="onlyManual">只看人工题</ElCheckbox>
          <ElButton v-if="editable" :loading="saving" type="primary" @click="handleFinish">
            完成阅卷
          </ElButton>
        </div>
      </div>
    </ContentWrap>
    <ElRow :gutter="16">
      <ElCol :span="6" :xs="24">
        <ContentWrap :title="`答题卡（待阅 ${pendingQuestions.length} 题）`">
          <div class="flex flex-wrap gap-8px">
            <ElButton
              v-for="item in questions"
              :key="item.id"
              :plain="item.id !== currentId"
              :type="item.markStatus === ExamQuestionMarkStatusEnum.PENDING ? 'warning' : 'success'"
              class="!ml-0 w-44px"
              @click="handleSelect(item.id)"
            >
              {{ item.sort }}
            </ElButton>
          </div>
        </ContentWrap>
      </ElCol>
      <ElCol :span="18" :xs="24">
        <ContentWrap v-if="question">
          <ExamQuestionView
            :key="question.id"
            :analysis="question.analysis"
            :standard-answer="question.standardAnswer"
            :score-rule="question.scoreRule"
            :index="question.sort"
            :options="question.options"
            :score="question.fullScore"
            :stem="question.stem"
            :media-config="question.mediaConfig"
            :type="question.type"
            :user-answer="question.userAnswer ?? []"
          />
          <div v-if="question.scoreRemark" class="mt-10px">
            <span class="text-[var(--el-text-color-secondary)]">判分说明：</span>
            {{ question.scoreRemark }}
          </div>
          <ElDivider />
          <ElForm v-if="scorable" label-width="60px" @submit.prevent>
            <ElFormItem label="得分">
              <ElInputNumber
                ref="scoreRef"
                v-model="score"
                :max="question.fullScore"
                :min="0"
                :precision="2"
                :step="0.5"
                controls-position="right"
              />
              <span class="mx-10px">/ {{ question.fullScore }} 分</span>
              <ElButton @click="score = question.fullScore">满分</ElButton>
              <ElButton @click="score = Math.round((question.fullScore / 2) * 100) / 100"
                >半分</ElButton
              >
              <ElButton @click="score = 0">零分</ElButton>
            </ElFormItem>
            <ElFormItem label="评语">
              <ElInput
                v-model="remark"
                maxlength="255"
                placeholder="请输入评语"
                show-word-limit
                type="textarea"
              />
            </ElFormItem>
            <ElFormItem>
              <ElButton :loading="saving" type="primary" @click="handleSaveNext">
                保存并下一题
              </ElButton>
            </ElFormItem>
          </ElForm>
          <div v-else>
            得分：<b>{{ question.finalScore }}</b> / {{ question.fullScore }} 分
            <div v-if="question.markRemark" class="mt-6px">评语：{{ question.markRemark }}</div>
          </div>
        </ContentWrap>
      </ElCol>
    </ElRow>
  </div>
</template>
