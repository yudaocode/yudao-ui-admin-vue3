<!-- AI 工作流：设计页。单页：顶栏（名称、发布状态、保存状态、基本信息 / 运行记录 / 校验 / 调试 / 版本 / 发布 / 保存）+ 画布 -->
<script setup lang="ts">
import type {
  AiWorkflowResourceNames,
  AiWorkflowRespVO,
  AiWorkflowVersionRespVO
} from '@/api/ai/workflow'

import { onBeforeRouteLeave } from 'vue-router'

import { useEventListener } from '@vueuse/core'

import { useAppStore } from '@/store/modules/app'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { createWorkflow, getWorkflow, updateWorkflow } from '@/api/ai/workflow'
import {
  isVueFlowGraph,
  pickWorkflowResourceNames,
  validateWorkflowGraph
} from '@/views/ai/workflow/utils'

import BasicInfo from './modules/basic-info.vue'
import WorkflowDesign from './modules/workflow-design.vue'
import WorkflowPublishForm from './modules/workflow-publish-form.vue'
import { WorkflowVersionList } from '../components'

const AUTO_SAVE_DELAY_MS = 3000 // 停止修改多久后自动保存草稿
const GRAPH_UNREADABLE_MESSAGE = '工作流图无法读取，不能进入设计或保存' // 图无法读取时的提示
const NAME_MAX_LENGTH = 255 // 名称的长度上限
const COPY_NAME_SUFFIX = ' 副本' // 复制时名称的后缀

const router = useRouter()
const route = useRoute()
const appStore = useAppStore()
const { delView } = useTagsViewStore()
const message = useMessage()
const { t } = useI18n()

const basicInfoRef = ref<InstanceType<typeof BasicInfo>>()
const workflowDesignRef = ref<InstanceType<typeof WorkflowDesign>>()

const formData: any = ref({
  id: undefined,
  name: '',
  code: '',
  remark: '',
  graph: '', // 已保存的图字符串；保存时以画布当前的图为准
  status: CommonStatusEnum.ENABLE,
  version: undefined, // 线上版本号；为空表示还没有发布
  draftChanged: false // 草稿是否有未发布的修改
})
const workflowData = ref<any>({}) // 画布加载时使用的工作流图，提供给画布设计
provide('workflowData', workflowData)
const resourceNames = ref<AiWorkflowResourceNames>() // 画布加载时使用的图所引用资源的名称，只用于节点卡片摘要，不随保存提交
const designKey = ref(0) // 画布的 key：恢复版本后加 1，让画布按新的草稿重新加载
const loaded = ref(false) // 数据是否加载完成
const fullscreen = ref(false) // 是否全屏：设计页铺满整个窗口

const isUpdate = computed(() => !!formData.value.id) // 是否已保存过（有编号）：发布、版本、运行记录、自动保存都需要
const pageHeight = computed(
  () =>
    `calc(100vh - var(--top-tool-height) - var(--tags-view-height) - ${
      appStore.getFooter ? 'var(--app-footer-height) - ' : ''
    }2 * var(--app-content-padding))`
) // 页面高度：视口高度减去顶部工具栏、标签栏、页脚（显示时）和内容区上下内边距，变量同 layout/components/AppView.vue

// ========== 加载 ==========

const graphUnreadable = ref(false) // 已保存的图非空但无法读取：禁止进入设计和保存，避免覆盖原数据

/**
 * 加载已保存的工作流图
 *
 * 1. 空图（空串、null、没有节点）：按新图继续设计
 * 2. Vue Flow 图：正常编辑
 * 3. 其它（解析失败、不是对象、节点无法读取）：标记为无法读取
 *
 * @param names 该图引用资源的名称，与图一起读取
 */
function loadWorkflowGraph(graph?: string, names?: AiWorkflowResourceNames) {
  workflowData.value = {}
  resourceNames.value = names
  if (!graph?.trim()) {
    return
  }
  let data: any
  try {
    data = JSON.parse(graph)
  } catch {
    graphUnreadable.value = true
    return
  }
  if (data === null) {
    return
  }
  const isObject = typeof data === 'object' && !Array.isArray(data)
  const noNodes =
    isObject && (data.nodes == null || (Array.isArray(data.nodes) && !data.nodes.length))
  if (noNodes || isVueFlowGraph(data)) {
    workflowData.value = data
    return
  }
  graphUnreadable.value = true
}

/** 图无法读取时提示，并返回 true */
function checkGraphUnreadable() {
  if (graphUnreadable.value) {
    message.error(GRAPH_UNREADABLE_MESSAGE)
  }
  return graphUnreadable.value
}

/**
 * 复制：在新增的默认值上带入来源的名称（加后缀）、备注和画布；标识由用户填写，保存时按新增创建
 *
 * @return 是否读取成功；失败时请求层已提示，返回列表页
 */
async function loadCopyData(copyId: number) {
  let workflow: AiWorkflowRespVO
  try {
    workflow = await getWorkflow(copyId, true)
  } catch {
    delView(unref(router.currentRoute))
    await router.push({ name: 'AiWorkflow' })
    return false
  }
  formData.value.name =
    workflow.name.slice(0, NAME_MAX_LENGTH - COPY_NAME_SUFFIX.length) + COPY_NAME_SUFFIX
  formData.value.remark = workflow.remark
  loadWorkflowGraph(workflow.graph, pickWorkflowResourceNames(workflow))
  checkGraphUnreadable()
  return true
}

/** 初始化数据：修改时加载工作流与图；新建（含复制）时先填写基本信息 */
async function initData() {
  if (route.params.type === 'update') {
    const workflowId = parseId(route.params.id)
    if (!workflowId) {
      message.warning('参数错误，工作流不能为空！')
      handleBack()
      return
    }
    formData.value = await getWorkflow(workflowId)
    loadWorkflowGraph(formData.value.graph, pickWorkflowResourceNames(formData.value))
    checkGraphUnreadable()
  } else if (route.query.copyId) {
    const copyId = parseId(route.query.copyId)
    if (!copyId) {
      message.warning('参数错误，复制的工作流不能为空！')
      handleBack()
      return
    }
    if (!(await loadCopyData(copyId))) {
      return
    }
  }
  savedBasicSnapshot.value = getBasicSnapshot()
  loaded.value = true
  if (!isUpdate.value) {
    openBasicInfo()
  }
}

// ========== 名称、基本信息 ==========

const nameEditing = ref(false) // 是否正在顶栏里修改名称
const nameInputRef = ref()

/** 点击名称：改成输入框并聚焦 */
async function startEditName() {
  nameEditing.value = true
  await nextTick()
  nameInputRef.value?.focus()
}

const basicInfoVisible = ref(false) // 基本信息弹窗

/** 打开基本信息弹窗 */
function openBasicInfo() {
  basicInfoVisible.value = true
}

/** 确定基本信息：校验通过后关闭弹窗；修改随下一次保存提交 */
async function confirmBasicInfo() {
  if (!(await basicInfoRef.value?.validate())) {
    return
  }
  basicInfoVisible.value = false
}

// ========== 保存、自动保存 ==========

const saving = ref(false) // 是否正在保存
const dirty = ref(false) // 是否有未保存的修改
const saveFailed = ref(false) // 最近一次自动保存是否失败
const savedTime = ref<Date>() // 最近一次保存成功的时间
const savedAuto = ref(false) // 最近一次保存是否为自动保存
const autoSaveSkipped = ref<string>() // 最近一次自动保存因基础校验没通过而跳过的原因
const savedSnapshot = ref<string>() // 最近一次保存（或画布加载完成）时画布的图
let autoSaveTimer: ReturnType<typeof setTimeout> | undefined // 自动保存的定时器

const saveStatusText = computed(() => {
  if (!loaded.value || graphUnreadable.value) {
    return ''
  }
  if (saving.value) {
    return '保存中…'
  }
  if (saveFailed.value) {
    return '自动保存失败，请手动保存'
  }
  if (dirty.value && autoSaveSkipped.value) {
    return `未自动保存：${autoSaveSkipped.value}`
  }
  if (dirty.value) {
    return isUpdate.value ? '有未保存的修改' : '尚未保存'
  }
  if (savedTime.value) {
    return `${formatDate(savedTime.value, 'HH:mm')} ${savedAuto.value ? '自动保存' : '已保存'}`
  }
  return isUpdate.value ? '' : '尚未保存'
}) // 顶栏的保存状态

/** 画布当前的图（序列化后）；画布还没有加载时为空 */
function getGraphSnapshot() {
  const graph = workflowDesignRef.value?.getData()
  return graph ? JSON.stringify(graph) : undefined
}

/** 取消还没执行的自动保存 */
function cancelAutoSave() {
  if (autoSaveTimer) {
    clearTimeout(autoSaveTimer)
    autoSaveTimer = undefined
  }
}

/** 标记有未保存的修改；已保存过的工作流在停止修改一段时间后自动保存草稿 */
function markDirty() {
  dirty.value = true
  saveFailed.value = false
  cancelAutoSave()
  if (isUpdate.value && checkPermi(['ai:workflow:update'])) {
    autoSaveTimer = setTimeout(() => saveWorkflow(true), AUTO_SAVE_DELAY_MS)
  }
}

/** 画布加载完成：以此时的图作为「已保存」的基准 */
function handleGraphReady() {
  savedSnapshot.value = getGraphSnapshot()
}

/** 画布、基本信息有变化后刷新未保存标记：与已保存的不同时标记；改回已保存的样子（例如撤销）时清除，不再自动保存 */
function refreshDirty() {
  if (
    getGraphSnapshot() !== savedSnapshot.value ||
    getBasicSnapshot() !== savedBasicSnapshot.value
  ) {
    markDirty()
    return
  }
  dirty.value = false
  autoSaveSkipped.value = undefined
  cancelAutoSave()
}

/** 画布有变化 */
function handleGraphChange() {
  refreshDirty()
}

/** 名称、标识、状态、备注（序列化后），与图一样用来判断有没有未保存的修改 */
function getBasicSnapshot() {
  return JSON.stringify([
    formData.value.name || '',
    formData.value.code || '',
    formData.value.status,
    formData.value.remark || ''
  ])
}
const savedBasicSnapshot = ref(getBasicSnapshot()) // 最近一次保存（或加载完成）时的基本信息

/**
 * 保存草稿
 *
 * @param auto 是否为自动保存：基本信息、画布的基础校验没有通过时直接跳过，不提示
 * @return 是否保存成功
 */
async function saveWorkflow(auto = false) {
  cancelAutoSave()
  if (saving.value || (auto ? graphUnreadable.value : checkGraphUnreadable())) {
    return false
  }
  // 1.1 校验基本信息
  if (!formData.value.name?.trim() || !formData.value.code?.trim()) {
    if (!auto) {
      message.warning('请先完善基本信息')
      openBasicInfo()
    }
    return false
  }
  // 1.2 校验画布：只做基础校验，拓扑、引用等完整校验在「校验」「发布」「调试」时由后端负责
  const graphData = workflowDesignRef.value?.getData()
  const errorMessage = graphData ? validateWorkflowGraph(graphData) : '请设计工作流'
  autoSaveSkipped.value = auto ? errorMessage : undefined
  if (errorMessage) {
    if (!auto) {
      message.warning(errorMessage)
    }
    return false
  }

  // 2. 保存
  saving.value = true
  try {
    const graph = JSON.stringify(graphData)
    const basicSnapshot = getBasicSnapshot()
    const data = {
      id: formData.value.id,
      code: formData.value.code,
      name: formData.value.name,
      remark: formData.value.remark,
      status: formData.value.status,
      graph
    }
    if (isUpdate.value) {
      await updateWorkflow(data)
      // 草稿与已加载的不同时，标记为有未发布的修改
      if (graph !== formData.value.graph) {
        formData.value.graph = graph
        formData.value.draftChanged = true
      }
    } else {
      formData.value.id = await createWorkflow(data)
      formData.value.graph = graph
    }
    savedSnapshot.value = graph
    savedBasicSnapshot.value = basicSnapshot
    savedTime.value = new Date()
    savedAuto.value = auto
    saveFailed.value = false
    // 保存期间又有修改：继续标记，等下一次保存
    dirty.value = false
    if (getGraphSnapshot() !== graph || getBasicSnapshot() !== savedBasicSnapshot.value) {
      markDirty()
    }
    return true
  } catch (error) {
    console.error('[saveWorkflow][保存失败]', error)
    saveFailed.value = auto
    return false
  } finally {
    saving.value = false
  }
}

let skipLeaveConfirm = false // 新建保存后跳到修改地址：不提示未保存

/** 保存：停留在设计页；新建的工作流保存后换成修改的地址，刷新页面后还能继续编辑 */
async function handleSave() {
  const created = !isUpdate.value
  if (!(await saveWorkflow())) {
    return
  }
  message.success(t('common.saveSuccess'))
  if (created) {
    skipLeaveConfirm = true
    delView(unref(router.currentRoute))
    await router.replace({
      name: 'AiWorkflowUpdate',
      params: { type: 'update', id: formData.value.id }
    })
    skipLeaveConfirm = false
  }
}

/** Ctrl / ⌘ + S：保存 */
function handleKeydown(event: KeyboardEvent) {
  if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 's') {
    event.preventDefault()
    handleSave()
  }
}

// ========== 发布、版本 ==========

const publishFormRef = ref<InstanceType<typeof WorkflowPublishForm>>()
const versionListRef = ref<InstanceType<typeof WorkflowVersionList>>()

/** 发布操作：先保存草稿，再打开发布弹窗（发布的是已保存的草稿） */
async function handlePublish() {
  if (!(await saveWorkflow())) {
    return
  }
  publishFormRef.value?.open(formData.value.id)
}

/** 发布成功：更新线上版本号 */
function handlePublished(version: number) {
  formData.value.version = version
  formData.value.draftChanged = false
}

/** 查看版本 */
function openVersion() {
  versionListRef.value?.open({
    workflowId: formData.value.id,
    workflowName: formData.value.name,
    onlineVersion: formData.value.version,
    restorable: true
  })
}

/** 已把版本恢复为草稿：画布按恢复后的草稿重新加载 */
function handleRestored(version: AiWorkflowVersionRespVO) {
  cancelAutoSave()
  formData.value.graph = version.graph
  formData.value.draftChanged = version.version !== formData.value.version
  graphUnreadable.value = false
  dirty.value = false
  saveFailed.value = false
  loadWorkflowGraph(version.graph, pickWorkflowResourceNames(version))
  designKey.value++
}

// ========== 离开 ==========

/** 有未保存的修改时，离开前确认 */
async function confirmLeave() {
  if (!dirty.value || skipLeaveConfirm) {
    return true
  }
  try {
    await message.confirm('有未保存的修改，确定离开吗？')
    return true
  } catch {
    return false
  }
}

/** 返回列表页 */
async function handleBack() {
  if (!(await confirmLeave())) {
    return
  }
  skipLeaveConfirm = true
  delView(unref(router.currentRoute))
  await router.push({ name: 'AiWorkflow' })
}

/** 名称、标识、状态、备注有变化 */
watch(getBasicSnapshot, () => {
  if (loaded.value) {
    refreshDirty()
  }
})

useEventListener(window, 'keydown', handleKeydown)
onBeforeRouteLeave(confirmLeave)

/** 初始化 */
onMounted(initData)

/** 卸载 */
onBeforeUnmount(cancelAutoSave)
</script>

<template>
  <div class="flex flex-col" :style="{ height: pageHeight }">
    <DocAlert title="AI 工作流" url="https://doc.iocoder.cn/ai/workflow/" />
    <div
      class="min-h-0 flex flex-1 flex-col overflow-hidden bg-[var(--el-bg-color)]"
      :class="
        fullscreen
          ? 'fixed inset-0 z-1500'
          : 'border border-solid border-[var(--el-border-color-light)] rounded-8px'
      "
      data-testid="workflow-design-page"
    >
      <!-- 顶栏 -->
      <div
        class="h-52px flex shrink-0 items-center gap-12px border-b border-b-solid border-[var(--el-border-color-light)] px-16px"
      >
        <!-- 左侧：返回、名称、发布状态、保存状态 -->
        <div class="min-w-0 flex flex-1 items-center gap-8px">
          <ElButton link aria-label="返回列表" @click="handleBack">
            <Icon icon="ep:arrow-left" :size="16" />
          </ElButton>
          <ElInput
            v-if="nameEditing"
            ref="nameInputRef"
            v-model="formData.name"
            class="!w-260px"
            placeholder="请输入工作流名称"
            data-testid="workflow-name-input"
            @blur="nameEditing = false"
            @keyup.enter="nameEditing = false"
          />
          <ElTooltip v-else content="点击修改名称" placement="bottom" :show-after="400">
            <button
              type="button"
              class="min-w-0 flex cursor-pointer items-center gap-6px border-none rounded-4px bg-transparent px-4px py-2px text-16px text-[var(--el-text-color-primary)] font-600 hover:bg-[var(--el-fill-color-light)]"
              data-testid="workflow-name"
              @click="startEditName"
            >
              <span class="truncate">{{ formData.name || '未命名工作流' }}</span>
              <Icon
                icon="ep:edit"
                :size="14"
                class="shrink-0 text-[var(--el-text-color-placeholder)]"
              />
            </button>
          </ElTooltip>
          <!-- 发布状态：线上版本号、草稿是否有未发布的修改 -->
          <template v-if="loaded && isUpdate">
            <ElTag v-if="formData.version" type="success" size="small" class="shrink-0">
              已发布 v{{ formData.version }}
            </ElTag>
            <ElTag v-else type="info" size="small" class="shrink-0">未发布</ElTag>
            <ElTag
              v-if="formData.version && formData.draftChanged"
              type="warning"
              size="small"
              class="shrink-0"
            >
              草稿有未发布修改
            </ElTag>
          </template>
          <span
            v-if="saveStatusText"
            class="max-w-360px truncate text-12px"
            :title="saveStatusText"
            :class="
              saveFailed ? 'text-[var(--el-color-danger)]' : 'text-[var(--el-text-color-secondary)]'
            "
            data-testid="workflow-save-status"
          >
            {{ saveStatusText }}
          </span>
        </div>

        <!-- 右侧：操作 -->
        <div class="flex shrink-0 items-center">
          <ElButton data-testid="workflow-basic-info" @click="openBasicInfo">
            <Icon icon="ep:setting" class="mr-4px" />基本信息
          </ElButton>
          <ElButton
            v-hasPermi="['ai:workflow:query']"
            :disabled="!isUpdate"
            @click="workflowDesignRef?.openRecords()"
          >
            <Icon icon="ep:list" class="mr-4px" />运行记录
          </ElButton>
          <ElButton
            :disabled="!workflowDesignRef"
            data-testid="workflow-validate"
            @click="workflowDesignRef?.validateGraph()"
          >
            <Icon icon="ep:circle-check" class="mr-4px" />校验
          </ElButton>
          <ElButton
            v-hasPermi="['ai:workflow:test']"
            :disabled="!workflowDesignRef"
            type="primary"
            plain
            data-testid="workflow-debug"
            @click="workflowDesignRef?.openDebug()"
          >
            <Icon icon="ep:video-play" class="mr-4px" />调试
          </ElButton>
          <template v-if="isUpdate">
            <ElButton v-hasPermi="['ai:workflow:query']" @click="openVersion">版本</ElButton>
            <ElButton
              v-hasPermi="['ai:workflow:update']"
              type="success"
              plain
              @click="handlePublish"
            >
              发布
            </ElButton>
          </template>
          <ElButton
            type="primary"
            :loading="saving"
            data-testid="workflow-save"
            @click="handleSave"
          >
            保存
          </ElButton>
        </div>
      </div>

      <!-- 画布 -->
      <div v-loading="!loaded" class="min-h-0 flex-1">
        <div v-if="graphUnreadable" class="p-16px">
          <ElAlert type="error" :title="GRAPH_UNREADABLE_MESSAGE" :closable="false" show-icon />
        </div>
        <WorkflowDesign
          v-else-if="loaded"
          :key="designKey"
          ref="workflowDesignRef"
          v-model="formData"
          :resource-names="resourceNames"
          :fullscreen="fullscreen"
          @ready="handleGraphReady"
          @change="handleGraphChange"
          @toggle-fullscreen="fullscreen = !fullscreen"
        />
      </div>
    </div>
  </div>

  <!-- 基本信息：标识、名称、状态、备注 -->
  <Dialog v-model="basicInfoVisible" title="基本信息" width="560px">
    <BasicInfo ref="basicInfoRef" v-model="formData" />
    <template #footer>
      <ElButton type="primary" @click="confirmBasicInfo">确 定</ElButton>
    </template>
  </Dialog>
  <!-- 发布：校验已保存的草稿，填写发布说明 -->
  <WorkflowPublishForm ref="publishFormRef" @success="handlePublished" />
  <!-- 版本：版本列表、画布快照、恢复为草稿 -->
  <WorkflowVersionList ref="versionListRef" @restored="handleRestored" />
</template>
