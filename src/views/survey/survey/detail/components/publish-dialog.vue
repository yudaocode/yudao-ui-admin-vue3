<!-- 问卷发布：体检通过后发布 -->
<script lang="ts" setup>
import type { SurveyPublishCheckRespVO, SurveyRespVO } from '@/api/survey/survey'

import { getSurvey, publishCheckSurvey, publishSurvey } from '@/api/survey/survey'
import { SilentRequestError } from '@/config/axios/service'
import { SurveyCheckTargetEnum, SurveyStatusEnum } from '@/utils/constants'
import { isDraftConflict } from '@/views/survey/utils'

defineOptions({ name: 'SurveyPublishDialog' })
const emit = defineEmits<{
  conflict: [] // 草稿已被他人修改
  locate: [id: number, query: Record<string, string>, item: SurveyPublishCheckRespVO]
  success: [id: number]
}>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const surveyId = ref<number>()
const draftRevision = ref<number>() // 设计器中的草稿修订号，没有打开设计器时为空
const survey = ref<SurveyRespVO>()
const items = ref<SurveyPublishCheckRespVO[]>() // 需要先修改的问题，体检完成前为空
const title = computed(() => (survey.value?.version ? '发布新版本' : '发布问卷'))
const noUnpublishedChange = computed(
  () => !!survey.value?.version && !survey.value.hasUnpublishedChange
) // 当前草稿已发布，不能重复发布
const publishable = computed(() => items.value?.length === 0 && !noUnpublishedChange.value)

/** 仅保留有值的参数 */
function toQuery(params: Record<string, string | undefined>): Record<string, string> {
  return Object.fromEntries(
    Object.entries(params).filter((entry): entry is [string, string] => !!entry[1])
  )
}

/**
 * 获取检查项在详情页内的位置
 *
 * @returns 详情页的查询参数；没有对应位置的检查项返回 undefined
 */
function getCheckItemQuery(item: SurveyPublishCheckRespVO): Record<string, string> | undefined {
  const { questionKey, ruleId } = item
  switch (item.target) {
    case SurveyCheckTargetEnum.BOOKING:
      return toQuery({ tab: 'setting', view: 'quota', questionKey })
    case SurveyCheckTargetEnum.EVALUATION:
      return toQuery({ tab: 'setting', view: 'evaluation', questionKey })
    case SurveyCheckTargetEnum.LOGIC:
    case SurveyCheckTargetEnum.QUESTION:
      return toQuery({ tab: 'design', questionKey, ruleId })
    case SurveyCheckTargetEnum.QUERY:
      return toQuery({ tab: 'setting', view: 'query' })
    case SurveyCheckTargetEnum.SETTING:
      return toQuery({ tab: 'setting', view: 'collect' })
    case SurveyCheckTargetEnum.RESPONDENT:
      return toQuery({ tab: 'publish', view: 'respondent' })
    case SurveyCheckTargetEnum.SURVEY:
      return toQuery({ tab: 'design', target: SurveyCheckTargetEnum.SURVEY })
    default:
      return undefined
  }
}

/** 重新体检 */
async function handleCheck() {
  const id = surveyId.value
  if (!id) {
    return
  }
  loading.value = true
  failed.value = false
  items.value = undefined
  try {
    const data = await getSurvey(id)
    const checkItems = await publishCheckSurvey(id)
    // 体检期间已打开其它问卷，不再更新
    if (surveyId.value !== id) {
      return
    }
    survey.value = data
    items.value = checkItems
  } catch {
    if (surveyId.value === id) {
      failed.value = true
    }
  } finally {
    if (surveyId.value === id) {
      loading.value = false
    }
  }
}

/** 打开弹窗 */
async function open(id: number, revision?: number) {
  surveyId.value = id
  draftRevision.value = revision
  survey.value = undefined
  dialogVisible.value = true
  await handleCheck()
}

/** 定位检查项 */
function handleLocate(item: SurveyPublishCheckRespVO) {
  const query = getCheckItemQuery(item)
  if (!surveyId.value || !query) {
    return
  }
  dialogVisible.value = false
  emit('locate', surveyId.value, query, item)
}

/** 发布 */
async function handlePublish() {
  if (!survey.value || !publishable.value) {
    return
  }
  const { id, status } = survey.value
  const revision = draftRevision.value ?? survey.value.draftRevision ?? undefined
  loading.value = true
  try {
    // 提交请求
    const version = await publishSurvey(id, revision)
    message.success(
      status === SurveyStatusEnum.PAUSED
        ? `已发布 V${version}，问卷仍为暂停状态`
        : `已发布 V${version}`
    )
    if (surveyId.value === id) {
      dialogVisible.value = false
    }
    emit('success', id)
  } catch (error) {
    if (isDraftConflict(error)) {
      // 已打开其它问卷时，不再处理
      if (surveyId.value === id) {
        dialogVisible.value = false
        emit('conflict')
      }
      return
    }
    if (error instanceof SilentRequestError) {
      message.notifyError(error.message)
    }
    // 设置可能已被他人修改，按最新内容重新体检
    if (surveyId.value === id) {
      await handleCheck()
    }
  } finally {
    if (surveyId.value === id) {
      loading.value = false
    }
  }
}

/** 供父组件打开发布弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :title="title" width="720">
    <div v-loading="loading" class="min-h-200px" element-loading-text="正在处理">
      <ElResult v-if="failed" icon="error" title="体检失败">
        <template #extra><ElButton @click="handleCheck">重试</ElButton></template>
      </ElResult>
      <template v-else-if="items">
        <ElAlert
          v-if="items.length > 0"
          type="error"
          show-icon
          :closable="false"
          :title="`有 ${items.length} 个问题需要先修改`"
        />
        <ElAlert
          v-else-if="noUnpublishedChange"
          type="info"
          show-icon
          :closable="false"
          title="当前草稿已发布，没有未发布的修改"
        />
        <ElAlert v-else type="success" show-icon :closable="false" title="体检通过，可以发布" />

        <!-- 检查项 -->
        <ElScrollbar v-if="items.length > 0" max-height="360px" class="mt-12px">
          <div
            v-for="(item, index) in items"
            :key="`${item.code}-${index}`"
            class="flex items-center gap-10px border-b border-[var(--el-border-color-lighter)] py-8px text-14px"
          >
            <span class="min-w-0 flex-1 break-words">{{ item.message }}</span>
            <ElButton
              v-if="getCheckItemQuery(item)"
              link
              type="primary"
              @click="handleLocate(item)"
            >
              去修改
            </ElButton>
          </div>
        </ElScrollbar>
      </template>
    </div>
    <template #footer>
      <ElButton :disabled="loading" @click="handleCheck">重新体检</ElButton>
      <ElButton
        v-hasPermi="['survey:survey:publish']"
        type="primary"
        :disabled="loading || !publishable"
        @click="handlePublish"
      >
        发布
      </ElButton>
    </template>
  </Dialog>
</template>
