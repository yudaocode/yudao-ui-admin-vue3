<!-- 问卷详情：设计、设置、投放与数据 -->
<script lang="ts" setup>
// TODO @yunai：这块的代码风格，和别的不太一样，可能要思考下；
import type { RouteLocationNormalized } from 'vue-router'

import type { SurveyRespVO, SurveyPublishCheckRespVO } from '@/api/survey/survey'

import { useEventListener } from '@vueuse/core'

import { getSurvey, getSurveyDraft, pauseSurvey, resumeSurvey } from '@/api/survey/survey'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { DICT_TYPE, SurveyStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { DRAFT_REVOKED_KEY, SurveyDesigner } from '@/views/survey/components/designer'
import { parseSchema } from '@/views/survey/components/schema'
import { canWriteSurvey } from '@/views/survey/utils'

import { SurveyPreviewDialog, SurveyPublishDialog, SurveyVersionDrawer } from './components'
import SurveyDetailData from './data/index.vue'
import SurveyDesignReadonly from './modules/design-readonly.vue'
import SurveyDetailPublish from './publish/index.vue'
import SurveyDetailSetting from './setting/index.vue'

defineOptions({ name: 'SurveyDetail' })

const TABS = ['design', 'setting', 'publish', 'data'] as const // 合法的页签
const DEFAULT_VIEWS: Record<string, string> = { setting: 'collect', publish: 'link' } // 页签默认展示的设置项

const message = useMessage()
const route = useRoute()
const router = useRouter()
const tagsViewStore = useTagsViewStore()

const loading = ref(false)
const actionLoading = ref(false)
const failed = ref(false)
const surveyId = ref<number>()
const survey = ref<SurveyRespVO>()
const query = ref<Record<string, string | undefined>>({}) // 详情页内的定位参数
const designerKey = ref(0) // 草稿在设计器外被修改后，重建设计器
const panelKey = ref(0) // 放弃修改后重建设置、投放面板
const designerRef = ref<InstanceType<typeof SurveyDesigner>>()
const settingPanelRef = ref<InstanceType<typeof SurveyDetailSetting>>()
const previewRef = ref<InstanceType<typeof SurveyPreviewDialog>>()
const publishRef = ref<InstanceType<typeof SurveyPublishDialog>>()
const versionRef = ref<InstanceType<typeof SurveyVersionDrawer>>()

const writable = computed(() => canWriteSurvey(survey.value?.permissionLevel))
const editable = computed(() => writable.value && checkPermi(['survey:survey:update']))
const activeTab = computed(() => TABS.find((item) => item === query.value.tab) ?? 'design')
const tabAllowed = computed(() => {
  switch (activeTab.value) {
    case 'publish':
      return writable.value
    case 'data':
      return checkPermi(['survey:answer:query'])
    default:
      return true
  }
})
const designerDirty = computed(() => designerRef.value?.isDirty() ?? false)
const canPublish = computed(() => writable.value && checkPermi(['survey:survey:publish']))

/** 加载问卷信息 */
async function loadSurvey() {
  const id = surveyId.value
  if (!id) {
    return
  }
  const data = await getSurvey(id)
  // 加载期间已进入其他问卷，不再更新
  if (surveyId.value !== id) {
    return
  }
  survey.value = data
  if (route.name === 'SurveyDetail') {
    handleCleanTags()
  }
}

/** 同一问卷切换页签会产生多个标签页，只保留当前地址的标签 */
function handleCleanTags() {
  const { fullPath, path, query: currentQuery } = route
  const id = parseId(currentQuery.id)
  tagsViewStore.visitedViews
    .filter(
      (item) => item.path === path && item.fullPath !== fullPath && parseId(item.query?.id) === id
    )
    .forEach((item) => tagsViewStore.delVisitedView(item))
  const current = tagsViewStore.visitedViews.find((item) => item.fullPath === fullPath)
  if (!current?.meta) {
    return
  }
  current.meta.titleSuffix = undefined
  // 各问卷的 path 相同，setTitle 按 path 只能改到第一个标签，这里直接改当前标签
  if (survey.value) {
    current.meta.title = survey.value.title
    current.meta.titleSource = undefined
  }
}

/** 进入问卷 */
async function handleLoad() {
  const id = surveyId.value
  loading.value = true
  failed.value = false
  survey.value = undefined
  try {
    await loadSurvey()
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

/** 切换页签或设置项，由路由守卫决定能否离开当前内容 */
function handleNavigate(value: Record<string, string>) {
  return router.replace({ query: { id: surveyId.value, ...value } })
}

/** 在设计器中定位题目、逻辑或问卷标题 */
async function handleLocateDesign() {
  const { questionKey, ruleId, tab, target } = query.value
  if (tab !== 'design' || (!questionKey && !ruleId && !target)) {
    return
  }
  await nextTick()
  designerRef.value?.locate({ questionKey, ruleId, target })
}

/** 保存设计 */
async function handleSaveDesign(): Promise<boolean> {
  if (!designerRef.value?.isDirty()) {
    return true
  }
  actionLoading.value = true
  try {
    await designerRef.value.save()
  } finally {
    actionLoading.value = false
  }
  return !designerRef.value.isDirty()
}

/** 设置面板是否有未保存的修改 */
function isPanelDirty() {
  return !!settingPanelRef.value?.isDirty()
}

/** 离开当前内容：设计自动保存，未能保存的修改需要确认放弃 */
async function confirmLeave(): Promise<boolean> {
  let designSaved = !designerDirty.value
  let designTip = '问卷设计保存失败，离开会丢失修改，确定离开吗？'
  if (designerRef.value?.isConflicted()) {
    // 冲突期间不能保存，直接确认是否放弃修改
    designTip = '问卷草稿有冲突，离开会丢失未保存的修改，确定离开吗？'
  } else {
    try {
      designSaved = await handleSaveDesign()
    } catch {
      // 保存时发现冲突，用户选择留在当前页
      if (designerRef.value?.isConflicted()) {
        return false
      }
      // 编辑权限被取消后已切换为只读，修改保留在本地备份中，可以直接离开；冲突后已载入最新草稿时同样没有未保存的修改
      designSaved = !editable.value || !designerDirty.value
    }
  }
  if (designSaved && !isPanelDirty()) {
    return true
  }
  try {
    await message.confirm(
      designSaved ? '当前设置还没有保存，离开会丢失修改，确定离开吗？' : designTip
    )
  } catch {
    return false
  }
  if (!designSaved) {
    designerRef.value?.discard()
    designerKey.value++
  }
  panelKey.value++
  return true
}

/** 获取地址对应的页签与设置项，未指定时取默认值 */
function getLocation({ query: { tab, view } }: RouteLocationNormalized) {
  const currentTab = String(tab || 'design')
  return {
    tab: currentTab,
    view: view || DEFAULT_VIEWS[currentTab]
  }
}

/** 是否只是同一位置的重复导航 */
function isSameLocation(to: RouteLocationNormalized, from: RouteLocationNormalized) {
  const target = getLocation(to)
  const current = getLocation(from)
  return (
    parseId(to.query.id) === parseId(from.query.id) &&
    target.tab === current.tab &&
    target.view === current.view
  )
}

/** 打开预览 */
async function handlePreview() {
  if (!surveyId.value || !(await handleSaveDesign())) {
    return
  }
  actionLoading.value = true
  try {
    const draft = await getSurveyDraft(surveyId.value)
    previewRef.value?.open({
      title: draft.title,
      description: draft.description,
      anonymous: draft.anonymous,
      schema: parseSchema(draft.content),
      surveyId: draft.id
    })
  } finally {
    actionLoading.value = false
  }
}

/** 校验设置面板已保存；发布不包含未保存的修改，恢复版本会重建面板 */
function validatePanelSaved(): boolean {
  if (isPanelDirty()) {
    message.warning('当前设置还没有保存，请先保存或放弃修改')
    return false
  }
  return true
}

/** 校验草稿没有冲突；有冲突时提示处理，避免按过期的内容发布或恢复版本 */
async function validateNoConflict(): Promise<boolean> {
  if (!designerRef.value?.isConflicted()) {
    return true
  }
  await designerRef.value.handleConflict()
  return false
}

/** 打开版本历史，先保存设计，避免恢复版本时丢失修改 */
async function handleVersion() {
  if (!validatePanelSaved() || !surveyId.value || !(await validateNoConflict())) {
    return
  }
  if (!(await handleSaveDesign())) {
    return
  }
  versionRef.value?.open(surveyId.value, designerRef.value?.getDraftRevision())
}

/** 体检与发布，先保存设计 */
async function handlePublish() {
  if (!canPublish.value || !validatePanelSaved() || !surveyId.value) {
    return
  }
  if (!(await validateNoConflict()) || !(await handleSaveDesign())) {
    return
  }
  publishRef.value?.open(surveyId.value, designerRef.value?.getDraftRevision())
}

/** 发布或恢复版本时发现草稿冲突；没有编辑权限时不打开设计器，只刷新问卷 */
async function handleDraftConflict() {
  if (designerRef.value) {
    await designerRef.value.handleConflict()
    return
  }
  message.warning('问卷草稿已被他人修改，请查看最新内容后重试')
  await loadSurvey()
}

/** 冲突后已载入最新草稿，同步刷新问卷与面板 */
async function handleDesignReloaded() {
  if (!isPanelDirty()) {
    panelKey.value++
  }
  await loadSurvey()
}

/** 暂停或继续收集 */
async function handleStatus() {
  if (!survey.value) {
    return
  }
  const { id, status } = survey.value
  const collecting = status === SurveyStatusEnum.COLLECTING
  try {
    await message.confirm(
      collecting ? '暂停后填写者不能继续提交，确定暂停收集吗？' : '确定继续收集吗？'
    )
  } catch {
    return
  }
  actionLoading.value = true
  try {
    await (collecting ? pauseSurvey(id) : resumeSurvey(id))
    message.success('操作成功')
    await loadSurvey()
  } finally {
    actionLoading.value = false
  }
}

/** 定位体检项 */
async function handleLocate(
  _id: number,
  value: Record<string, string>,
  _item: SurveyPublishCheckRespVO
) {
  await handleNavigate(value)
  await handleLocateDesign()
}

/** 恢复版本后，按新草稿重建设计器与面板 */
async function handleRestored() {
  designerKey.value++
  panelKey.value++
  await loadSurvey()
}

/** 草稿已保存：同步标题，已发布的问卷即有未发布的修改 */
function handleDesignSaved(title: string) {
  if (!survey.value) {
    return
  }
  survey.value.title = title
  if (survey.value.version) {
    survey.value.hasUnpublishedChange = true
  }
  if (route.name === 'SurveyDetail') {
    handleCleanTags()
  }
}

/** 设置已保存 */
async function handleSettingSaved(draftChanged: boolean) {
  if (draftChanged) {
    designerKey.value++
  }
  await loadSurvey()
}

/** 关闭或刷新浏览器前提示 */
function handleBeforeUnload(event: BeforeUnloadEvent) {
  if (designerDirty.value || isPanelDirty()) {
    event.preventDefault()
  }
}

/** 离开页面时路由先于卸载变化，只响应本页面的路由 */
watch(
  () => [route.name, route.query] as const,
  async ([name, value]) => {
    if (name !== 'SurveyDetail') {
      return
    }
    query.value = { ...value } as Record<string, string | undefined>
    const newId = parseId(value.id)
    if (newId !== surveyId.value) {
      surveyId.value = newId
      await handleLoad()
      // 加载期间已进入其他问卷，不再定位
      if (surveyId.value !== newId) {
        return
      }
    } else {
      await nextTick()
      handleCleanTags()
    }
    await handleLocateDesign()
  },
  { immediate: true }
)

/** 设计器常驻页面，设置与投放的修改会影响检查结果，返回设计时重新检查 */
watch(activeTab, (tab) => {
  if (tab === 'design') {
    designerRef.value?.check()
  }
})

onBeforeRouteUpdate((to, from) => isSameLocation(to, from) || confirmLeave())
onBeforeRouteLeave(confirmLeave)

// 编辑权限被取消后重新加载，按最新权限切换为只读
provide(DRAFT_REVOKED_KEY, handleLoad)

useEventListener(window, 'beforeunload', handleBeforeUnload)
</script>

<template>
  <div
    v-loading="loading"
    class="h-[calc(100vh-var(--top-tool-height)-var(--tags-view-height)-var(--app-content-padding)-var(--app-content-padding))] min-h-480px flex flex-col overflow-hidden border border-[var(--el-border-color-lighter)] rounded-4px bg-[var(--el-bg-color)]"
  >
    <ElResult v-if="failed || (!surveyId && !loading)" icon="error" title="问卷加载失败">
      <template #sub-title>问卷可能已删除，或您没有查看权限</template>
      <template #extra>
        <ElButton v-if="surveyId" @click="handleLoad">重试</ElButton>
        <ElButton type="primary" @click="router.push({ name: 'SurveySurvey' })">
          返回问卷列表
        </ElButton>
      </template>
    </ElResult>
    <template v-else-if="survey && surveyId">
      <!-- 头部 -->
      <header
        class="relative h-52px flex flex-none items-center gap-12px border-b border-[var(--el-border-color-lighter)] px-16px"
      >
        <div class="min-w-0 flex flex-1 items-center gap-8px">
          <ElButton
            link
            title="返回问卷列表"
            aria-label="返回问卷列表"
            @click="router.push({ name: 'SurveySurvey' })"
          >
            <Icon icon="ep:arrow-left" :size="18" />
          </ElButton>
          <span class="truncate text-15px font-600" :title="survey.title">{{ survey.title }}</span>
          <DictTag :type="DICT_TYPE.SURVEY_STATUS" :value="survey.status" />
          <ElTag v-if="survey.version" type="info">V{{ survey.version }}</ElTag>
          <ElTag v-if="survey.version && survey.hasUnpublishedChange" type="warning">
            有未发布的修改
          </ElTag>
        </div>
        <!-- 页签 -->
        <nav class="h-full flex flex-none gap-4px">
          <!-- 点击设计页签后焦点留在按钮上，快捷键转交设计器 -->
          <button
            type="button"
            class="h-full cursor-pointer border-0 border-b-2 border-solid bg-transparent px-18px text-14px hover:text-[var(--el-color-primary)]"
            :class="
              activeTab === 'design'
                ? 'border-[var(--el-color-primary)] text-[var(--el-color-primary)] font-600'
                : 'border-transparent text-[var(--el-text-color-regular)]'
            "
            @click="handleNavigate({ tab: 'design' })"
            @keydown="designerRef?.handleShortcut($event)"
          >
            设计
          </button>
          <button
            type="button"
            class="h-full cursor-pointer border-0 border-b-2 border-solid bg-transparent px-18px text-14px hover:text-[var(--el-color-primary)]"
            :class="
              activeTab === 'setting'
                ? 'border-[var(--el-color-primary)] text-[var(--el-color-primary)] font-600'
                : 'border-transparent text-[var(--el-text-color-regular)]'
            "
            @click="handleNavigate({ tab: 'setting' })"
          >
            设置
          </button>
          <button
            v-if="writable"
            type="button"
            class="h-full cursor-pointer border-0 border-b-2 border-solid bg-transparent px-18px text-14px hover:text-[var(--el-color-primary)]"
            :class="
              activeTab === 'publish'
                ? 'border-[var(--el-color-primary)] text-[var(--el-color-primary)] font-600'
                : 'border-transparent text-[var(--el-text-color-regular)]'
            "
            @click="handleNavigate({ tab: 'publish' })"
          >
            投放
          </button>
          <button
            v-if="checkPermi(['survey:answer:query'])"
            type="button"
            class="h-full cursor-pointer border-0 border-b-2 border-solid bg-transparent px-18px text-14px hover:text-[var(--el-color-primary)]"
            :class="
              activeTab === 'data'
                ? 'border-[var(--el-color-primary)] text-[var(--el-color-primary)] font-600'
                : 'border-transparent text-[var(--el-text-color-regular)]'
            "
            @click="handleNavigate({ tab: 'data' })"
          >
            数据
          </button>
        </nav>
        <!-- 操作 -->
        <div class="min-w-0 flex flex-1 items-center justify-end gap-8px">
          <template v-if="editable && activeTab === 'design'">
            <span class="truncate text-12px text-[var(--el-text-color-secondary)]">
              {{ designerDirty ? '有未保存的修改' : '已保存' }}
            </span>
            <ElButton :disabled="!designerDirty || actionLoading" @click="handleSaveDesign">
              保存
            </ElButton>
          </template>
          <ElButton :loading="actionLoading" @click="handlePreview">预览</ElButton>
          <ElButton
            v-if="writable"
            :disabled="!survey.version || actionLoading"
            :title="survey.version ? '' : '尚未发布，没有历史版本'"
            class="!ml-0"
            @click="handleVersion"
          >
            版本
          </ElButton>
          <ElButton
            v-if="canPublish && survey.status !== SurveyStatusEnum.DRAFT"
            :disabled="actionLoading"
            class="!ml-0"
            @click="handleStatus"
          >
            {{ survey.status === SurveyStatusEnum.COLLECTING ? '暂停' : '继续收集' }}
          </ElButton>
          <ElButton
            v-if="canPublish"
            type="primary"
            :disabled="actionLoading"
            class="!ml-0"
            @click="handlePublish"
          >
            发布
          </ElButton>
        </div>
      </header>

      <!-- 内容 -->
      <main class="min-h-0 flex-1">
        <!-- 设计器保留在页面内，切换页签不丢失撤销记录 -->
        <SurveyDesigner
          v-if="editable"
          v-show="activeTab === 'design'"
          ref="designerRef"
          :key="`${surveyId}-${designerKey}`"
          :survey-id="surveyId"
          :anonymous="!!survey.anonymous"
          @reloaded="handleDesignReloaded"
          @saved="handleDesignSaved"
        />
        <SurveyDesignReadonly
          v-else-if="activeTab === 'design'"
          :key="`readonly-${surveyId}-${survey.updateTime}`"
          :survey-id="surveyId"
        />
        <ElResult
          v-if="!tabAllowed"
          icon="warning"
          title="没有访问权限"
          sub-title="请联系问卷负责人开通相应的协作权限"
        />
        <SurveyDetailSetting
          v-else-if="activeTab === 'setting'"
          ref="settingPanelRef"
          :key="`setting-${surveyId}-${panelKey}`"
          :survey="survey"
          :view="query.view"
          :question-key="query.questionKey"
          @select="(view) => handleNavigate({ tab: 'setting', view })"
          @saved="handleSettingSaved"
        />
        <SurveyDetailPublish
          v-else-if="activeTab === 'publish'"
          :key="`publish-${surveyId}-${panelKey}`"
          :survey="survey"
          :view="query.view"
          :can-publish="canPublish"
          @select="(view) => handleNavigate({ tab: 'publish', view })"
          @saved="loadSurvey"
          @publish="handlePublish"
        />
        <template v-else-if="activeTab === 'data'">
          <ElEmpty v-if="!survey.version" description="问卷发布后可以查看数据" />
          <SurveyDetailData
            v-else
            :key="surveyId"
            :survey-id="surveyId"
            :survey="survey"
            :view="query.view"
            @select="(view) => handleNavigate({ tab: 'data', view })"
          />
        </template>
      </main>
    </template>

    <!-- 预览弹窗 -->
    <SurveyPreviewDialog ref="previewRef" />
    <!-- 发布弹窗 -->
    <SurveyPublishDialog
      ref="publishRef"
      @conflict="handleDraftConflict"
      @success="loadSurvey"
      @locate="handleLocate"
    />
    <!-- 版本抽屉 -->
    <SurveyVersionDrawer
      ref="versionRef"
      @conflict="handleDraftConflict"
      @restored="handleRestored"
    />
  </div>
</template>
