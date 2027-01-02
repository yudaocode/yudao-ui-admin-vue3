<!-- Word 套打模板：上传、移除模板，下载示例模板，查看可用的占位符 -->
<script lang="ts" setup>
import {
  getSurveySetting,
  getSurveyWordPrintSample,
  updateSurveyCollectSetting,
  uploadSurveyWordTemplate
} from '@/api/survey/survey'
import { useClipboard } from '@/hooks/web/useClipboard'
import download from '@/utils/download'
import { checkFileType } from '@/utils/file'
import { checkPermi } from '@/utils/permission'
import { canWriteSurvey } from '@/views/survey/utils'

import { buildCollectForm } from '../../setting/modules/collect-form'
import { useDataContext } from '../use-data-context'

defineOptions({ name: 'SurveyDataAnswerWordTemplate' })

const MAX_SIZE_MB = 5 // 模板的大小上限，单位 MB
const SYSTEM_VARIABLES = [
  { key: 'surveyTitle', name: '问卷标题' },
  { key: 'answerId', name: '答卷编号', identity: true },
  { key: 'userName', name: '提交人', identity: true },
  { key: 'deptName', name: '部门', identity: true },
  { key: 'submitTime', name: '提交时间' },
  { key: 'duration', name: '用时' },
  { key: 'channelName', name: '渠道', identity: true },
  { key: 'totalScore', name: '测评总分' },
  { key: 'levelName', name: '测评等级' },
  { key: 'auditStatus', name: '审核状态' },
  { key: 'checkInCode', name: '核销码', identity: true },
  { key: 'checkInTime', name: '核销时间', identity: true }
] // 系统占位符，identity 表示匿名问卷不输出

const message = useMessage()
const { copy } = useClipboard()
const { anonymous, collectSetting, questions, survey, surveyId } = useDataContext()

const dialogVisible = ref(false)
const loading = ref(false) // 是否上传或移除中
const sampleLoading = ref(false)
const activeTab = ref('system')

const canManage = computed(
  () => canWriteSurvey(survey.value.permissionLevel) && checkPermi(['survey:survey:update'])
)
const hasTemplate = computed(() => !!collectSetting.value?.wordPrintTemplateUrl)
const placeholderTabs = computed(() => [
  {
    name: 'system',
    label: '系统变量',
    items: SYSTEM_VARIABLES.filter(({ identity }) => !identity || !anonymous.value)
  },
  {
    name: 'question',
    label: '题目',
    items: questions.value
      .filter(({ removed }) => !removed)
      .map(({ key, title }) => ({ key, name: title }))
  }
])

/** 打开弹窗 */
function open() {
  activeTab.value = 'system'
  dialogVisible.value = true
}

/** 更新页面中的模板信息 */
function updateTemplate(url: string, name: string) {
  if (collectSetting.value) {
    collectSetting.value = {
      ...collectSetting.value,
      wordPrintTemplateUrl: url,
      wordPrintTemplateName: name
    }
  }
}

/** 上传或替换模板；返回 false 阻止组件自带的上传 */
async function handleUpload(file: File): Promise<boolean> {
  if (!checkFileType(file, ['.docx'])) {
    message.warning('只能上传 .docx 格式的 Word 文件')
    return false
  }
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    message.warning(`模板不能超过 ${MAX_SIZE_MB} MB`)
    return false
  }
  loading.value = true
  try {
    const { name, url } = await uploadSurveyWordTemplate(surveyId.value, file)
    updateTemplate(url, name)
    message.success('上传成功')
  } catch {
    // 失败原因已由请求层提示
  } finally {
    loading.value = false
  }
  return false
}

/** 移除模板 */
async function handleRemove() {
  try {
    await message.confirm('移除后不能再使用该模板套打，确定移除吗？')
  } catch {
    return
  }
  loading.value = true
  try {
    // 收集设置整体保存，以最新设置为准，避免覆盖其他人的修改
    const { collect, maxAnswerCount, ...data } = buildCollectForm(
      await getSurveySetting(surveyId.value)
    )
    const { password: _password, ...collectData } = collect
    await updateSurveyCollectSetting({
      ...data,
      maxAnswerCount: maxAnswerCount ?? 0,
      surveyId: surveyId.value,
      collect: { ...collectData, wordPrintTemplateUrl: '', wordPrintTemplateName: '' }
    })
    updateTemplate('', '')
    message.success('移除成功')
  } finally {
    loading.value = false
  }
}

/** 下载示例模板 */
async function handleDownloadSample() {
  sampleLoading.value = true
  try {
    const data = await getSurveyWordPrintSample(surveyId.value)
    download.word(data, `${survey.value.title}_Word套打示例模板.docx`)
  } finally {
    sampleLoading.value = false
  }
}

/** 获取占位符 */
function getPlaceholder(key: string): string {
  return `{{${key}}}`
}

/** 复制占位符 */
async function handleCopy(key: string) {
  if (await copy(getPlaceholder(key))) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="Word 套打模板" width="640">
    <div
      v-loading="loading"
      class="flex items-center gap-12px rounded-4px bg-[var(--el-fill-color-lighter)] p-12px"
    >
      <Icon icon="ep:document" :size="20" class="flex-none" />
      <span
        class="min-w-0 flex-1 truncate"
        :class="{ 'text-[var(--el-text-color-secondary)]': !hasTemplate }"
        :title="collectSetting?.wordPrintTemplateName ?? ''"
      >
        {{ hasTemplate ? collectSetting?.wordPrintTemplateName : '还没有上传模板' }}
      </span>
      <template v-if="canManage">
        <ElUpload
          class="flex-none"
          accept=".docx"
          :show-file-list="false"
          :disabled="loading"
          :before-upload="handleUpload"
        >
          <ElButton type="primary" :disabled="loading">
            {{ hasTemplate ? '替换模板' : '上传模板' }}
          </ElButton>
        </ElUpload>
        <ElButton
          v-if="hasTemplate"
          class="flex-none !ml-0"
          type="danger"
          plain
          :disabled="loading"
          @click="handleRemove"
        >
          移除
        </ElButton>
      </template>
    </div>
    <div class="mt-8px flex items-center justify-between gap-12px">
      <span class="text-12px text-[var(--el-text-color-secondary)]">
        支持 .docx 格式，不超过 {{ MAX_SIZE_MB }} MB。在 Word 中写入占位符，套打时替换为答卷内容。
      </span>
      <ElButton link type="primary" :loading="sampleLoading" @click="handleDownloadSample">
        下载示例模板
      </ElButton>
    </div>

    <!-- 占位符 -->
    <ElTabs v-model="activeTab" class="mt-12px">
      <ElTabPane v-for="tab in placeholderTabs" :key="tab.name" :label="tab.label" :name="tab.name">
        <ElTable :data="tab.items" max-height="320" empty-text="暂无可用的占位符">
          <ElTableColumn label="名称" prop="name" min-width="240" show-overflow-tooltip />
          <ElTableColumn label="占位符（点击复制）" min-width="240">
            <template #default="{ row }">
              <ElButton link type="primary" @click="handleCopy(row.key)">
                {{ getPlaceholder(row.key) }}
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
      </ElTabPane>
    </ElTabs>
    <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
      未作答的题目替换为空白<template v-if="anonymous"
        >；匿名问卷不提供提交人、部门等身份信息</template
      >。
    </div>
    <template #footer>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
