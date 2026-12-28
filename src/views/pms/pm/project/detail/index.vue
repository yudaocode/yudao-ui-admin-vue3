<!-- 项目详情页 -->
<script lang="ts" setup>
import type { PmsProjectRespVO } from '@/api/pms/pm/project'

import { getProject } from '@/api/pms/pm/project'
import { createProjectFavorite, deleteProjectFavorite } from '@/api/pms/pm/project/favorite'
import { exitProject } from '@/api/pms/pm/project/member'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { parseId } from '@/utils'
import { IterationList } from '@/views/pms/pm/iteration/components'
import { PmsProjectStatus, PmsProjectType, PmsWorkItemType } from '@/utils/constants'
import { WorkItemAllList, WorkItemList } from '@/views/pms/pm/workitem/list/components'

import ProjectGantt from './modules/gantt.vue'
import ProjectOverview from './modules/overview.vue'
import PlanningBoard from './modules/planning-board.vue'
import ProjectWorkLog from './modules/work-log.vue'

defineOptions({ name: 'PmsProjectDetail' })

type ProjectDetailTab =
  | 'overview'
  | 'planning'
  | 'iteration'
  | 'all'
  | 'requirement'
  | 'task'
  | 'defect'
  | 'gantt'
  | 'worklog'

const message = useMessage()
const route = useRoute()
const { push, replace, currentRoute } = useRouter()
const { delView } = useTagsViewStore()

const loading = ref(true)
const project = ref<PmsProjectRespVO>()
const activeTab = ref<ProjectDetailTab>('task')
const agileProject = computed(() => project.value?.type === PmsProjectType.AGILE)
const editable = computed(() =>
  Boolean(project.value?.writeStatus && project.value.status === PmsProjectStatus.ACTIVE)
) // 当前用户是否可以编辑项目业务数据
const agileTabs: ProjectDetailTab[] = [
  'overview',
  'planning',
  'iteration',
  'all',
  'requirement',
  'task',
  'defect',
  'gantt',
  'worklog'
]
const generalTabs: ProjectDetailTab[] = ['overview', 'task', 'gantt']

/** 加载项目详情 */
async function loadProject() {
  const id = parseId(route.params.id)
  if (!id) {
    return
  }
  loading.value = true
  try {
    project.value = await getProject(id)
    initActiveTab()
  } finally {
    loading.value = false
  }
}

/** 初始化当前业务页签 */
function initActiveTab() {
  const availableTabs = agileProject.value ? agileTabs : generalTabs
  const requestedTab =
    typeof route.query.tabs === 'string' ? (route.query.tabs as ProjectDetailTab) : undefined
  activeTab.value = requestedTab && availableTabs.includes(requestedTab) ? requestedTab : 'task'
}

/** 切换项目详情页签 */
function handleTabChange(tab: string | number) {
  replace({
    query: {
      ...route.query,
      tabs: String(tab)
    }
  })
}

/** 切换项目关注状态 */
async function handleCollect(currentProject: PmsProjectRespVO) {
  if (currentProject.favoriteStatus) {
    await deleteProjectFavorite(currentProject.id)
  } else {
    await createProjectFavorite(currentProject.id)
  }
  // 更新当前页面的关注状态
  currentProject.favoriteStatus = !currentProject.favoriteStatus
  message.success(currentProject.favoriteStatus ? '收藏成功' : '已取消收藏')
}

/** 处理项目更多操作 */
function handleProjectCommand(command: string) {
  const currentProject = project.value
  if (!currentProject) {
    return
  }
  if (command === 'favorite') {
    handleCollect(currentProject)
  } else if (command === 'config') {
    handleConfig(currentProject)
  } else if (command === 'exit') {
    return handleExit(currentProject)
  }
}

/** 打开项目设置 */
function handleConfig(currentProject: PmsProjectRespVO) {
  push({
    name: 'PmsProjectConfig',
    params: {
      id: currentProject.id
    }
  })
}

/** 主动退出项目 */
async function handleExit(currentProject: PmsProjectRespVO) {
  try {
    await message.confirm(
      `确认退出项目“${currentProject.name}”吗？退出后将不能访问该项目，需要项目管理员重新邀请才能加入。`
    )
  } catch {
    return
  }
  // 发起退出
  await exitProject(currentProject.id)
  message.success('已退出项目')
  close()
}

/** 关闭项目详情 */
function close() {
  delView(unref(currentRoute))
  push({ name: 'PmsProjectList' })
}

/** 同步浏览器前进、后退触发的页签变化 */
watch(
  () => route.query.tabs,
  () => {
    if (project.value?.id) {
      initActiveTab()
    }
  }
)

/** 初始化 */
onMounted(() => {
  if (!parseId(route.params.id)) {
    message.warning('参数错误，项目不能为空！')
    close()
    return
  }
  loadProject()
})
</script>

<template>
  <ContentWrap v-loading="loading">
    <!-- 项目工作区标题 -->
    <div class="flex items-center justify-between gap-16px pb-16px">
      <div class="flex min-w-0 items-center gap-12px">
        <ElButton circle @click="close">
          <Icon icon="ep:arrow-left" />
        </ElButton>
        <div class="min-w-0">
          <h2 class="m-0 truncate text-20px font-600">{{ project?.name }}</h2>
          <div class="mt-4px text-13px text-[var(--el-text-color-secondary)]">
            {{ project?.description || '暂无项目描述' }}
          </div>
        </div>
      </div>
      <ElDropdown v-if="project?.id" trigger="click" @command="handleProjectCommand">
        <ElButton>
          更多
          <Icon class="ml-4px" icon="ep:arrow-down" />
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem v-if="project.memberStatus" command="favorite">
              {{ project.favoriteStatus ? '取消星标' : '星标项目' }}
            </ElDropdownItem>
            <ElDropdownItem v-if="project.adminStatus" command="config"> 项目设置 </ElDropdownItem>
            <ElDropdownItem v-if="project.exitStatus" command="exit" divided>
              退出项目
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </div>

    <ElTabs
      v-if="project?.id"
      v-model="activeTab"
      class="[&_.el-tabs__header]:!mb-20px"
      @tab-change="handleTabChange"
    >
      <ElTabPane label="项目概况" lazy name="overview">
        <ProjectOverview v-if="activeTab === 'overview'" :editable="editable" :project="project" />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="待规划" lazy name="planning">
        <PlanningBoard :editable="editable" :project-id="project.id" :project-type="project.type" />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="迭代" lazy name="iteration">
        <IterationList
          :active="activeTab === 'iteration'"
          :editable="editable"
          :project-id="project.id"
        />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="全部事项" lazy name="all">
        <WorkItemAllList
          :active="activeTab === 'all'"
          :editable="editable"
          :project-id="project.id"
          :project-type="project.type"
        />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="需求" lazy name="requirement">
        <WorkItemList
          :active="activeTab === 'requirement'"
          :editable="editable"
          :project-id="project.id"
          :project-type="project.type"
          :type="PmsWorkItemType.REQUIREMENT"
        />
      </ElTabPane>
      <ElTabPane label="任务" lazy name="task">
        <WorkItemList
          :active="activeTab === 'task'"
          default-view-mode="board"
          :editable="editable"
          :project-id="project.id"
          :project-type="project.type"
          :type="PmsWorkItemType.TASK"
        />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="缺陷" lazy name="defect">
        <WorkItemList
          :active="activeTab === 'defect'"
          :editable="editable"
          :project-id="project.id"
          :project-type="project.type"
          :type="PmsWorkItemType.DEFECT"
        />
      </ElTabPane>
      <ElTabPane label="甘特图" lazy name="gantt">
        <ProjectGantt :editable="editable" :project-id="project.id" :project-type="project.type" />
      </ElTabPane>
      <ElTabPane v-if="agileProject" label="工时" lazy name="worklog">
        <ProjectWorkLog
          :editable="editable"
          :project-id="project.id"
          :project-type="project.type"
        />
      </ElTabPane>
    </ElTabs>
  </ContentWrap>
</template>
