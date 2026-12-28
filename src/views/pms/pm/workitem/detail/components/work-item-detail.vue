<script lang="ts" setup>
import type { PmsWorkItemRespVO } from '@/api/pms/pm/workitem'

import { getProject } from '@/api/pms/pm/project'
import {
  archiveWorkItem,
  getWorkItem,
  recycleWorkItem,
  updateWorkItem,
  updateWorkItemStatus
} from '@/api/pms/pm/workitem'
import {
  DICT_TYPE,
  PmsProjectStatus,
  PmsProjectType,
  PmsWorkItemLifecycleStatus,
  PmsWorkItemType
} from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { getFileNameFromUrl } from '@/utils/file'
import { formatDateTime } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { formatWorkHours, getWorkItemStatusTagType } from '@/views/pms/pm/utils'

import { IterationSelect } from '../../../iteration/components'
import { ProjectMemberSelect } from '../../../project/components'
import { WorkItemSelect } from '../../components'
import WorkItemForm from '../../list/components/work-item-form.vue'
import { WorkItemStatusSelect } from '../../status/components'
import { WorkItemWorkLogList } from '../../worklog/components'
import WorkItemActivity from './work-item-activity.vue'
import WorkItemComment from './work-item-comment.vue'
import WorkItemSubtaskList from './work-item-subtask-list.vue'

defineOptions({ name: 'PmsWorkItemDetail' })
const emit = defineEmits<{ success: [] }>()

type InlineEditField =
  | 'statusId'
  | 'assigneeUserId'
  | 'priority'
  | 'iterationId'
  | 'relatedRequirementId'
  | 'progress'
  | 'estimatedHours'
  | 'startTime'
  | 'endTime'

const message = useMessage()

const drawerVisible = ref(false)
const loading = ref(false)
const editable = ref(false)
const projectType = ref<number>(PmsProjectType.GENERAL)
const workItem = ref<PmsWorkItemRespVO>()
const activeTab = ref('comment')
const expandedPanels = ref(['basic'])
const workItemFormRef = ref<InstanceType<typeof WorkItemForm>>()
const workItemActivityRef = ref<InstanceType<typeof WorkItemActivity>>()
const workItemTypeName = computed(() =>
  getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, workItem.value?.type || 0)
)
const canUpdate = computed(() => editable.value && checkPermi(['pms:pm:work-item:update'])) // 可编辑且有更新权限时允许更新工作项
const inlineEditingField = ref<InlineEditField>()

/** 打开工作项详情 */
async function open(id: number) {
  drawerVisible.value = true
  activeTab.value = 'comment'
  inlineEditingField.value = undefined
  await loadWorkItem(id)
}

/** 开始编辑工作项属性 */
function startInlineEditing(field: InlineEditField) {
  if (canUpdate.value) {
    inlineEditingField.value = field
  }
}

/** 结束编辑工作项属性 */
function cancelInlineEditing() {
  inlineEditingField.value = undefined
}

/** 判断工作项属性是否处于编辑状态 */
function isInlineEditing(field: InlineEditField) {
  return inlineEditingField.value === field
}

/** 加载工作项详情 */
async function loadWorkItem(id: number) {
  loading.value = true
  try {
    const currentWorkItem = await getWorkItem(id)
    const project = await getProject(currentWorkItem.projectId)
    workItem.value = currentWorkItem
    projectType.value = project.type
    editable.value = Boolean(
      project.writeStatus &&
      project.status === PmsProjectStatus.ACTIVE &&
      currentWorkItem.lifecycleStatus === PmsWorkItemLifecycleStatus.ACTIVE
    )
  } finally {
    loading.value = false
  }
}

/** 编辑工作项 */
function handleEdit() {
  if (workItem.value?.id) {
    workItemFormRef.value?.open(workItem.value.id)
  }
}

/** 快速切换工作项状态 */
async function handleQuickStatusChange(statusId: number) {
  if (!workItem.value?.id) {
    return
  }
  cancelInlineEditing()
  await updateWorkItemStatus(workItem.value.id, statusId)
  await loadWorkItem(workItem.value.id)
  message.success('状态已更新')
  workItemActivityRef.value?.getWorkItemActivityList()
  emit('success')
}

/** 就地保存工作项属性 */
async function saveInlineWorkItem() {
  if (!workItem.value?.id) {
    return
  }
  cancelInlineEditing()
  try {
    await updateWorkItem(workItem.value)
    await loadWorkItem(workItem.value.id)
    workItemActivityRef.value?.getWorkItemActivityList()
    message.success('工作项已更新')
    emit('success')
  } catch {
    await loadWorkItem(workItem.value.id)
  }
}

/** 处理扩展信息变化 */
function handleExtensionChanged() {
  workItemActivityRef.value?.getWorkItemActivityList()
  emit('success')
}

/** 处理工作项编辑成功 */
async function handleFormSuccess() {
  if (!workItem.value?.id) {
    return
  }
  await loadWorkItem(workItem.value.id)
  emit('success')
}

/** 处理更多操作 */
function handleMoreCommand(command: 'edit' | 'archive' | 'recycle') {
  if (command === 'edit') {
    handleEdit()
    return
  }
  if (command === 'archive') {
    return handleArchive()
  }
  return handleRecycle()
}

/** 归档工作项 */
async function handleArchive() {
  if (!workItem.value?.id) {
    return
  }
  try {
    await message.confirm(`确认归档${workItemTypeName.value}“${workItem.value.name}”吗？`)
  } catch {
    return
  }
  await archiveWorkItem(workItem.value.id)
  message.success('归档成功')
  drawerVisible.value = false
  emit('success')
}

/** 将工作项移入回收站 */
async function handleRecycle() {
  if (!workItem.value?.id) {
    return
  }
  try {
    await message.delConfirm(
      `确认将${workItemTypeName.value}“${workItem.value.name}”移入回收站吗？`
    )
  } catch {
    return
  }
  await recycleWorkItem(workItem.value.id)
  message.success('已移入回收站')
  drawerVisible.value = false
  emit('success')
}

/** 供父组件打开详情抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer
    v-model="drawerVisible"
    body-class="!p-0 !overflow-hidden"
    destroy-on-close
    size="76%"
    :with-header="false"
  >
    <div v-loading="loading" class="flex h-full min-w-900px flex-col bg-[var(--el-bg-color)]">
      <!-- 工作项标题与操作 -->
      <header class="flex shrink-0 items-start justify-between gap-24px px-28px py-20px">
        <div class="min-w-0 flex-1">
          <div class="mb-4px text-12px text-[var(--el-text-color-secondary)]">
            创建于 {{ formatDateTime(workItem?.createTime) }}
          </div>
          <div class="flex min-w-0 items-center gap-10px">
            <Icon class="shrink-0 text-[var(--el-color-primary)]" icon="ep:list" :size="22" />
            <h2 class="m-0 truncate text-22px font-600 leading-32px">
              #{{ workItem?.serialNumber }} {{ workItem?.name }}
            </h2>
          </div>
          <div class="mt-10px flex flex-wrap items-center gap-8px">
            <ElTag
              v-for="label in workItem?.labels || []"
              :key="label.id"
              :color="label.color"
              effect="dark"
              size="small"
            >
              {{ label.name }}
            </ElTag>
            <ElTooltip
              v-for="name in workItem?.memberUserNames || []"
              :key="name"
              :content="name"
              placement="top"
            >
              <ElAvatar :size="26">{{ name.slice(0, 1) }}</ElAvatar>
            </ElTooltip>
          </div>
        </div>
        <div class="flex shrink-0 items-center gap-8px">
          <ElDropdown v-if="editable" trigger="click" @command="handleMoreCommand">
            <ElButton aria-label="更多操作"><Icon icon="ep:more-filled" /></ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem command="edit">编辑</ElDropdownItem>
                <ElDropdownItem v-if="canUpdate" command="archive">归档</ElDropdownItem>
                <ElDropdownItem v-if="canUpdate" command="recycle" divided>
                  移入回收站
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
          <ElButton aria-label="关闭" circle @click="drawerVisible = false">
            <Icon icon="ep:close" />
          </ElButton>
        </div>
      </header>

      <div
        class="grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)_300px] border-t border-solid border-[var(--el-border-color-lighter)]"
      >
        <!-- 工作项内容与协作信息 -->
        <div class="min-w-0 overflow-y-auto px-32px py-24px">
          <section class="mb-28px">
            <div v-if="editable" class="mb-18px flex items-center gap-8px">
              <ElButton v-if="editable" link type="primary" @click="handleEdit">
                <Icon class="mr-4px" icon="ep:edit" />编辑描述
              </ElButton>
              <ElButton link type="primary" @click="handleEdit">
                <Icon class="mr-4px" icon="ep:paperclip" />上传附件
              </ElButton>
            </div>
            <h3 class="mb-12px mt-0 text-16px font-600">{{ workItemTypeName }}描述</h3>
            <div
              v-if="workItem?.description"
              v-dompurify-html="workItem.description"
              class="min-h-48px break-words text-14px leading-24px [&_img]:max-w-full [&_p]:my-8px"
            ></div>
            <div v-else class="py-8px text-13px text-[var(--el-text-color-secondary)]">
              暂无描述
            </div>
          </section>

          <section v-if="workItem?.fileUrls?.length" class="mb-28px">
            <h3 class="mb-12px mt-0 text-16px font-600">附件</h3>
            <div class="flex flex-wrap gap-10px">
              <ElLink
                v-for="fileUrl in workItem.fileUrls"
                :key="fileUrl"
                class="rounded-4px border border-solid border-[var(--el-border-color)] px-10px py-6px"
                :href="fileUrl"
                target="_blank"
                type="primary"
              >
                <Icon class="mr-5px" icon="ep:paperclip" />{{ getFileNameFromUrl(fileUrl) }}
              </ElLink>
            </div>
          </section>

          <!-- 评论、活动和扩展信息使用页签收敛，避免多个大表格纵向堆叠 -->
          <section v-if="workItem?.id">
            <h3 class="mb-8px mt-0 text-16px font-600">活动日志</h3>
            <ElTabs v-model="activeTab">
              <ElTabPane label="评论" name="comment">
                <WorkItemComment
                  :editable="editable"
                  :show-title="false"
                  :work-item-id="workItem.id"
                  @changed="workItemActivityRef?.getWorkItemActivityList()"
                />
              </ElTabPane>
              <ElTabPane label="活动" name="activity">
                <WorkItemActivity
                  ref="workItemActivityRef"
                  :show-title="false"
                  :work-item-id="workItem.id"
                />
              </ElTabPane>
              <ElTabPane label="子工作项" name="subtask">
                <WorkItemSubtaskList
                  :editable="editable"
                  :parent-work-item="workItem"
                  :show-title="false"
                  @changed="handleExtensionChanged"
                />
              </ElTabPane>
              <ElTabPane label="工时记录" name="worklog">
                <WorkItemWorkLogList
                  :editable="editable"
                  :show-title="false"
                  :work-item-id="workItem.id"
                  @changed="handleExtensionChanged"
                />
              </ElTabPane>
            </ElTabs>
          </section>
        </div>

        <!-- 工作项属性 -->
        <aside
          class="overflow-y-auto border-l border-solid border-[var(--el-border-color-lighter)] bg-[var(--el-bg-color)] p-20px"
        >
          <ElCollapse v-model="expandedPanels">
            <ElCollapseItem name="basic" title="基础信息">
              <div class="flex flex-col gap-2px">
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">状态</span>
                  <WorkItemStatusSelect
                    v-if="workItem && canUpdate && isInlineEditing('statusId')"
                    v-model="workItem.statusId"
                    class="!w-100%"
                    :project-id="workItem.projectId"
                    :work-item-type="workItem.type"
                    @change="handleQuickStatusChange"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('statusId')"
                  >
                    {{ workItem.statusName }}
                  </ElButton>
                  <ElTag v-else class="w-fit" :type="getWorkItemStatusTagType(workItem?.status)">
                    {{ workItem?.statusName }}
                  </ElTag>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">负责人</span>
                  <ProjectMemberSelect
                    v-if="workItem && canUpdate && isInlineEditing('assigneeUserId')"
                    v-model="workItem.assigneeUserId"
                    class="!w-100%"
                    clearable
                    :project-id="workItem.projectId"
                    @update:model-value="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('assigneeUserId')"
                  >
                    {{ workItem.assigneeUserName || '未分配' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ workItem?.assigneeUserName || '未分配' }}
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">优先级</span>
                  <ElSelect
                    v-if="workItem && canUpdate && isInlineEditing('priority')"
                    v-model="workItem.priority"
                    class="!w-100%"
                    @change="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  >
                    <ElOption
                      v-for="option in getIntDictOptions(DICT_TYPE.PMS_WORK_ITEM_PRIORITY)"
                      :key="option.value"
                      :label="option.label"
                      :value="option.value"
                    />
                  </ElSelect>
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('priority')"
                  >
                    {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_PRIORITY, workItem?.priority) }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_PRIORITY, workItem?.priority) }}
                  </strong>
                </div>
                <div
                  v-if="projectType === PmsProjectType.AGILE"
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">所属迭代</span>
                  <IterationSelect
                    v-if="workItem && canUpdate && isInlineEditing('iterationId')"
                    v-model="workItem.iterationId"
                    class="!w-100%"
                    :project-id="workItem.projectId"
                    @update:model-value="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('iterationId')"
                  >
                    {{ workItem?.iterationName || '待规划' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ workItem?.iterationName || '待规划' }}
                  </strong>
                </div>
                <div
                  v-if="
                    projectType === PmsProjectType.AGILE &&
                    workItem?.type !== PmsWorkItemType.REQUIREMENT
                  "
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">关联需求</span>
                  <WorkItemSelect
                    v-if="workItem && canUpdate && isInlineEditing('relatedRequirementId')"
                    v-model="workItem.relatedRequirementId"
                    class="!w-100%"
                    clearable
                    placeholder="请选择关联需求"
                    :project-id="workItem.projectId"
                    :type="PmsWorkItemType.REQUIREMENT"
                    @update:model-value="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('relatedRequirementId')"
                  >
                    {{ workItem?.relatedRequirementName || '未关联' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ workItem?.relatedRequirementName || '未关联' }}
                  </strong>
                </div>
                <div
                  v-if="workItem?.type === PmsWorkItemType.DEFECT"
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">缺陷类型</span>
                  <strong class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]">
                    {{ getDictLabel(DICT_TYPE.PMS_WORK_ITEM_DEFECT_TYPE, workItem.defectType) }}
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">完成进度</span>
                  <ElInputNumber
                    v-if="workItem && canUpdate && isInlineEditing('progress')"
                    v-model="workItem.progress"
                    class="!w-100%"
                    :controls="false"
                    :max="100"
                    :min="0"
                    @change="saveInlineWorkItem"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('progress')"
                  >
                    {{ workItem?.progress || 0 }}%
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ workItem?.progress || 0 }}%
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">预估工时</span>
                  <ElInputNumber
                    v-if="workItem && canUpdate && isInlineEditing('estimatedHours')"
                    v-model="workItem.estimatedHours"
                    class="!w-100%"
                    :min="0"
                    @change="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('estimatedHours')"
                  >
                    {{ formatWorkHours(workItem?.estimatedHours) || '未设置' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ formatWorkHours(workItem?.estimatedHours) }}
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">开始时间</span>
                  <ElDatePicker
                    v-if="workItem && canUpdate && isInlineEditing('startTime')"
                    v-model="workItem.startTime"
                    class="!w-100%"
                    clearable
                    placeholder="请选择开始时间"
                    type="datetime"
                    value-format="x"
                    @change="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('startTime')"
                  >
                    {{ formatDateTime(workItem?.startTime) || '未设置' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ formatDateTime(workItem?.startTime) }}
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">截止时间</span>
                  <ElDatePicker
                    v-if="workItem && canUpdate && isInlineEditing('endTime')"
                    v-model="workItem.endTime"
                    class="!w-100%"
                    clearable
                    placeholder="请选择截止时间"
                    type="datetime"
                    value-format="x"
                    @change="saveInlineWorkItem"
                    @blur="cancelInlineEditing"
                    @keyup.esc.stop="cancelInlineEditing"
                  />
                  <ElButton
                    v-else-if="workItem && canUpdate"
                    class="min-w-0 !justify-start !px-0 font-500"
                    link
                    @click="startInlineEditing('endTime')"
                  >
                    {{ formatDateTime(workItem?.endTime) || '未设置' }}
                  </ElButton>
                  <strong
                    v-else
                    class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]"
                  >
                    {{ formatDateTime(workItem?.endTime) }}
                  </strong>
                </div>
                <div
                  class="grid min-h-42px grid-cols-[86px_minmax(0,1fr)] items-center gap-12px text-13px"
                >
                  <span class="text-[var(--el-text-color-secondary)]">创建时间</span>
                  <strong class="min-w-0 truncate font-500 text-[var(--el-text-color-regular)]">
                    {{ formatDateTime(workItem?.createTime) }}
                  </strong>
                </div>
              </div>
            </ElCollapseItem>
          </ElCollapse>
        </aside>
      </div>
    </div>
  </ElDrawer>

  <!-- 表单弹窗 -->
  <WorkItemForm ref="workItemFormRef" @success="handleFormSuccess" />
</template>
