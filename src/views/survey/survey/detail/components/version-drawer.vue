<!-- 问卷版本历史 -->
<script lang="ts" setup>
import type { SurveyRespVO, SurveyVersionRespVO } from '@/api/survey/survey'

import {
  getSurvey,
  getSurveyVersion,
  getSurveyVersionList,
  restoreSurveyVersionDraft
} from '@/api/survey/survey'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { parseSchema } from '@/views/survey/components/schema'
import { canWriteSurvey } from '@/views/survey/utils'

import SurveyPreviewDialog from './preview-dialog.vue'

defineOptions({ name: 'SurveyVersionDrawer' })
const emit = defineEmits<{ restored: [] }>()

const message = useMessage()

const drawerVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const surveyId = ref<number>()
const survey = ref<SurveyRespVO>()
const list = ref<SurveyVersionRespVO[]>([])
const restorable = computed(
  () => canWriteSurvey(survey.value?.permissionLevel) && checkPermi(['survey:survey:update'])
)
const previewRef = ref<InstanceType<typeof SurveyPreviewDialog>>()

/** 刷新版本列表 */
async function handleRefresh() {
  if (!surveyId.value) {
    return
  }
  loading.value = true
  failed.value = false
  try {
    const [surveyData, versionList] = await Promise.all([
      getSurvey(surveyId.value),
      getSurveyVersionList(surveyId.value)
    ])
    survey.value = surveyData
    list.value = versionList
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 打开抽屉 */
async function open(id: number) {
  surveyId.value = id
  survey.value = undefined
  list.value = []
  drawerVisible.value = true
  await handleRefresh()
}

/** 预览版本 */
async function handlePreview(row: SurveyVersionRespVO) {
  if (!surveyId.value) {
    return
  }
  loading.value = true
  try {
    const data = await getSurveyVersion(surveyId.value, row.version)
    if (!data) {
      message.warning('该版本不存在')
      return
    }
    await previewRef.value?.open({
      title: data.title,
      description: data.description,
      anonymous: data.anonymous,
      schema: parseSchema(data.content)
    })
  } finally {
    loading.value = false
  }
}

/** 恢复版本为草稿 */
async function handleRestore(row: SurveyVersionRespVO) {
  if (!surveyId.value) {
    return
  }
  try {
    await message.confirm(
      `当前草稿的标题、说明和内容会被 V${row.version} 覆盖，投放设置和匿名设置不变。确定恢复吗？`
    )
  } catch {
    return
  }
  loading.value = true
  try {
    await restoreSurveyVersionDraft(surveyId.value, row.version)
    message.success('已恢复为草稿，发布后对填写者生效')
    drawerVisible.value = false
    emit('restored')
  } finally {
    loading.value = false
  }
}

/** 供父组件打开版本历史抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="版本历史" size="560px">
    <div v-loading="loading" class="min-h-200px">
      <ElResult v-if="failed" icon="error" title="加载失败">
        <template #extra><ElButton @click="handleRefresh">重试</ElButton></template>
      </ElResult>
      <ElEmpty v-else-if="!loading && list.length === 0" description="尚未发布，没有历史版本" />
      <ElTimeline v-else class="!pl-4px">
        <ElTimelineItem
          v-for="item in list"
          :key="item.id"
          :timestamp="formatDateTime(item.createTime)"
          :type="item.current ? 'primary' : undefined"
          placement="top"
        >
          <div class="flex items-start justify-between gap-12px">
            <div class="min-w-0">
              <div class="flex items-center gap-8px">
                <span class="font-600">V{{ item.version }}</span>
                <ElTag v-if="item.current" size="small">线上版本</ElTag>
                <ElTag v-if="item.anonymous" size="small" type="info">匿名</ElTag>
              </div>
              <div class="mt-4px truncate text-14px" :title="item.title">{{ item.title }}</div>
              <div class="mt-2px text-12px text-[var(--el-text-color-secondary)]">
                {{ item.creatorName }} 发布
              </div>
            </div>
            <div class="flex-none">
              <ElButton link type="primary" @click="handlePreview(item)">预览</ElButton>
              <ElButton v-if="restorable" link type="primary" @click="handleRestore(item)">
                恢复为草稿
              </ElButton>
            </div>
          </div>
        </ElTimelineItem>
      </ElTimeline>
    </div>
  </ElDrawer>
  <SurveyPreviewDialog ref="previewRef" />
</template>
