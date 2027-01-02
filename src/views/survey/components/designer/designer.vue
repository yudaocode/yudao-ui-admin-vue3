<!-- 问卷设计器：题型、画布与属性三栏，自动保存草稿 -->
<script lang="ts" setup>
import type { DesignerPanel } from './composables/use-designer'

import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyCheckTargetEnum, SurveyTemplateTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { SurveyTemplateFromSurveyForm } from '@/views/survey/template/components'

import Canvas from './canvas/canvas.vue'
import PageBar from './canvas/page-bar.vue'
import RichTextDialog from './common/rich-text-dialog.vue'
import { DESIGNER_KEY, useDesignerState } from './composables/use-designer'
import { useDraft } from './composables/use-draft'
import { RICH_TEXT_KEY } from './composables/use-rich-text'
import { useShortcuts } from './composables/use-shortcuts'
import AiDialog from './dialogs/ai-dialog.vue'
import DraftRecoveryDialog from './dialogs/draft-recovery-dialog.vue'
import ExcelImportDialog from './dialogs/excel-import-dialog.vue'
import I18nDialog from './dialogs/i18n-dialog.vue'
import ImpactDialog from './dialogs/impact-dialog.vue'
import TextImportDialog from './dialogs/text-import-dialog.vue'
import CheckPanel from './settings/check-panel.vue'
import LogicPanel from './settings/logic-panel.vue'
import QuestionPanel from './settings/question-panel.vue'
import StylePanel from './settings/style-panel.vue'
import QuestionGroup from './sidebar/question-group.vue'
import QuestionOutline from './sidebar/question-outline.vue'
import QuestionPalette from './sidebar/question-palette.vue'
import Toolbar from './toolbar.vue'

defineOptions({ name: 'SurveyDesigner' })

const props = defineProps<{
  surveyId: number // 问卷编号
  anonymous?: boolean // 是否匿名问卷，决定部分题型属性能否开启
}>()
const emit = defineEmits<{
  reloaded: [] // 冲突后已载入最新草稿
  saved: [title: string]
}>()

interface LocateTarget {
  questionKey?: string // 题目 Key
  ruleId?: string // 逻辑规则编号
  target?: string // 检查项的定位目标
}

const PANELS: { name: DesignerPanel; label: string }[] = [
  { name: 'question', label: '属性' },
  { name: 'logic', label: '逻辑' },
  { name: 'style', label: '外观' },
  { name: 'check', label: '检查' }
]

const message = useMessage()

const rootRef = shallowRef<HTMLElement>()
const impactRef = ref<InstanceType<typeof ImpactDialog>>()
const richTextRef = ref<InstanceType<typeof RichTextDialog>>()
const textImportRef = ref<InstanceType<typeof TextImportDialog>>()
const excelImportRef = ref<InstanceType<typeof ExcelImportDialog>>()
const aiRef = ref<InstanceType<typeof AiDialog>>()
const i18nRef = ref<InstanceType<typeof I18nDialog>>()
const templateRef = ref<InstanceType<typeof SurveyTemplateFromSurveyForm>>()
const groupRef = ref<InstanceType<typeof QuestionGroup>>()
const styleRef = ref<InstanceType<typeof StylePanel>>()

const designer = useDesignerState(
  props.surveyId,
  (action, references) => impactRef.value?.open(action, references) ?? Promise.resolve(false),
  () => props.anonymous
)
provide(DESIGNER_KEY, designer)
provide(RICH_TEXT_KEY, (request) => richTextRef.value?.open(request))

const { dirty, history, labels, logicRules, panel, questionMap, selectedKey, selectedQuestion } =
  designer
const { copy } = useClipboard()
const draft = useDraft(
  props.surveyId,
  designer,
  (title) => emit('saved', title),
  () => emit('reloaded')
)
const { conflictBackup, conflicted, loadFailed, loading, savedTime, status, titleError } = draft

const sidebar = ref<'group' | 'outline' | 'palette'>('palette')
const mobile = ref(false)
const savingTemplate = ref(false)
let templateType: number | undefined // 正在另存的模板类型，成功后刷新对应列表
let pendingLocate: LocateTarget | undefined // 加载完成后再定位

const { handleShortcut } = useShortcuts(rootRef, {
  undo: history.undo,
  redo: history.redo,
  save: handleSave,
  remove: () => selectedKey.value && designer.removeQuestions([selectedKey.value])
})

/** 加载草稿 */
async function handleLoad() {
  await draft.load()
  // 等待画布与面板渲染后再滚动定位
  await nextTick()
  if (pendingLocate && !loadFailed.value) {
    locate(pendingLocate)
  }
}

/** 从工具栏或快捷键保存；失败状态显示在工具栏 */
async function handleSave() {
  try {
    await draft.save()
  } catch {
    // 保存失败时仍为未保存，由调用方按 dirty 判断
  }
}

/** 冲突后重新加载最新草稿 */
async function handleReload() {
  if (dirty.value) {
    try {
      await message.confirm('重新加载后，当前未保存的修改会备份在这台电脑上，确定继续吗？')
    } catch {
      return
    }
  }
  await draft.reload()
}

/** 恢复冲突备份 */
async function handleRestoreConflictBackup() {
  try {
    await message.confirm(
      '恢复会用备份替换当前打开的内容，并覆盖其他人的修改，恢复后可以撤销。确定恢复吗？'
    )
  } catch {
    return
  }
  draft.restoreConflictBackup()
}

/** 复制冲突备份的 JSON */
async function handleCopyConflictBackup() {
  if (await copy(JSON.stringify(conflictBackup.value?.document, null, 2))) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请重试')
  }
}

/** 删除冲突备份 */
async function handleRemoveConflictBackup() {
  try {
    await message.confirm('删除后不能找回，确定删除这份备份吗？')
  } catch {
    return
  }
  draft.removeConflictBackup()
}

/** 存为模板、主题或题组；服务端从草稿复制，因此先保存 */
async function handleSaveTemplate(type: number) {
  if (savingTemplate.value) {
    return
  }
  savingTemplate.value = true
  try {
    await handleSave()
    if (dirty.value) {
      // 标题不合法或草稿冲突时，保存已经提示过原因
      if (!titleError.value && !conflicted.value) {
        message.warning('当前修改还没有保存，保存后才能存为模板')
      }
      return
    }
    templateType = type
    const name = type === SurveyTemplateTypeEnum.SURVEY ? designer.document.value.title : ''
    await templateRef.value?.open({ type, surveyId: props.surveyId, name })
  } finally {
    savingTemplate.value = false
  }
}

/** 模板保存成功后刷新列表 */
function handleTemplateSaved() {
  if (templateType === SurveyTemplateTypeEnum.QUESTION) {
    return groupRef.value?.reload()
  }
  if (templateType === SurveyTemplateTypeEnum.THEME) {
    return styleRef.value?.reload()
  }
}

/** 保存草稿；标题不合法时保持未保存状态 */
function save(): Promise<void> {
  return draft.save()
}

/** 是否有未保存的修改 */
function isDirty(): boolean {
  return dirty.value
}

/** 草稿是否有冲突 */
function isConflicted(): boolean {
  return conflicted.value
}

/** 获取编辑内容所基于的草稿修订号，草稿未加载时为空 */
function getDraftRevision(): number | undefined {
  return draft.draftRevision.value
}

/** 定位题目、逻辑规则或问卷标题 */
function locate(target: LocateTarget) {
  if (loading.value) {
    pendingLocate = target
    return
  }
  pendingLocate = undefined
  if (target.ruleId) {
    designer.locateRule(target.ruleId)
  } else if (target.questionKey && questionMap.value.has(target.questionKey)) {
    designer.select(target.questionKey, true)
  } else if (target.target === SurveyCheckTargetEnum.SURVEY) {
    designer.locateIntro()
  }
}

/** 初始化 */
onMounted(handleLoad)

/** 供父组件保存、放弃修改、判断未保存状态、处理草稿冲突、定位、重新检查与转交快捷键 */
defineExpose({
  save,
  discard: draft.discard,
  isDirty,
  isConflicted,
  handleConflict: draft.handleConflict,
  getDraftRevision,
  locate,
  check: designer.check,
  handleShortcut
})
</script>

<template>
  <div ref="rootRef" v-loading="loading" class="h-full flex flex-col overflow-hidden">
    <ElResult v-if="loadFailed" icon="error" title="问卷内容加载失败">
      <template #extra><ElButton type="primary" @click="handleLoad">重试</ElButton></template>
    </ElResult>
    <template v-else-if="!loading">
      <Toolbar
        v-model:mobile="mobile"
        :status="status"
        :saved-time="savedTime"
        :title-error="titleError"
        @save="handleSave"
        @text-import="textImportRef?.open()"
        @excel-import="excelImportRef?.open()"
        @ai="aiRef?.open()"
        @i18n="i18nRef?.open()"
        @save-template="handleSaveTemplate"
      />
      <!-- 草稿冲突 -->
      <ElAlert v-if="conflicted" type="warning" show-icon :closable="false" class="flex-none">
        <template #title>
          问卷草稿已被其他协作者或窗口修改，已暂停自动保存。重新加载后，未保存的修改会备份在这台电脑上。
          <ElButton link type="primary" @click="handleReload">重新加载最新草稿</ElButton>
        </template>
      </ElAlert>
      <!-- 冲突备份 -->
      <ElAlert v-else-if="conflictBackup" type="info" show-icon :closable="false" class="flex-none">
        <template #title>
          这台电脑上有 {{ formatDateTime(conflictBackup.time) }} 因草稿冲突没有保存的内容。
          <ElButton link type="primary" @click="handleRestoreConflictBackup">恢复本地备份</ElButton>
          <ElButton link type="primary" @click="handleCopyConflictBackup">复制备份 JSON</ElButton>
          <ElButton link type="danger" @click="handleRemoveConflictBackup">删除备份</ElButton>
        </template>
      </ElAlert>
      <div class="min-h-0 flex flex-1">
        <!-- 题型、大纲与题组 -->
        <aside
          class="designer-side w-248px flex flex-none flex-col border-r border-[var(--el-border-color-lighter)] bg-[var(--el-bg-color)]"
        >
          <ElTabs v-model="sidebar" stretch class="flex-none">
            <ElTabPane label="题型" name="palette" />
            <ElTabPane label="大纲" name="outline" />
            <ElTabPane label="题组" name="group" />
          </ElTabs>
          <div class="min-h-0 flex-1">
            <QuestionPalette v-show="sidebar === 'palette'" />
            <QuestionOutline v-if="sidebar === 'outline'" />
            <QuestionGroup
              v-else-if="sidebar === 'group'"
              ref="groupRef"
              @save="handleSaveTemplate(SurveyTemplateTypeEnum.QUESTION)"
            />
          </div>
        </aside>
        <main class="min-w-0 flex flex-1 flex-col">
          <PageBar />
          <Canvas class="min-h-0 flex-1" :mobile="mobile" />
        </main>
        <!-- 属性、逻辑、外观与检查 -->
        <aside
          class="designer-side w-340px flex flex-none flex-col border-l border-[var(--el-border-color-lighter)] bg-[var(--el-bg-color)]"
        >
          <ElTabs v-model="panel" stretch class="flex-none">
            <ElTabPane
              v-for="item in PANELS"
              :key="item.name"
              :label="item.label"
              :name="item.name"
            />
          </ElTabs>
          <ElScrollbar class="min-h-0 flex-1">
            <div class="p-16px">
              <template v-if="panel === 'question'">
                <QuestionPanel
                  v-if="selectedQuestion"
                  :key="selectedQuestion.key"
                  :question="selectedQuestion"
                />
                <ElEmpty v-else :image-size="80" description="选中题目后在这里设置" />
              </template>
              <LogicPanel v-else-if="panel === 'logic'" />
              <StylePanel
                v-else-if="panel === 'style'"
                ref="styleRef"
                @save-theme="handleSaveTemplate(SurveyTemplateTypeEnum.THEME)"
              />
              <CheckPanel v-else />
            </div>
          </ElScrollbar>
        </aside>
      </div>
    </template>

    <!-- 弹窗 -->
    <ImpactDialog
      ref="impactRef"
      :logic-rules="logicRules"
      :labels="labels"
      @locate="(key) => designer.select(key, true)"
    />
    <I18nDialog ref="i18nRef" />
    <RichTextDialog ref="richTextRef" />
    <DraftRecoveryDialog :draft="draft" />
    <TextImportDialog ref="textImportRef" />
    <ExcelImportDialog ref="excelImportRef" :survey-id="surveyId" />
    <AiDialog ref="aiRef" :survey-id="surveyId" />
    <SurveyTemplateFromSurveyForm ref="templateRef" @success="handleTemplateSaved" />
  </div>
</template>

<style lang="scss" scoped>
.designer-side {
  :deep(.el-tabs__header) {
    margin: 0;
  }

  :deep(.el-tabs__content) {
    display: none;
  }
}
</style>
