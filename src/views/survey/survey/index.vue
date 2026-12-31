<!-- 问卷列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { SurveyCommand } from './modules/survey-actions.vue'

import type { SurveyPageReqVO, SurveyRespVO, SurveyStatusCountRespVO } from '@/api/survey/survey'

import {
  copySurvey,
  deleteSurvey,
  exportSurveyJson,
  getSurveyPage,
  getSurveyStatusCount,
  pauseSurvey,
  restoreSurvey,
  restoreSurveyList,
  resumeSurvey
} from '@/api/survey/survey'
import { SurveyStatusEnum, SurveyViewTypeEnum, SurveyTemplateTypeEnum } from '@/utils/constants'
import { DEFAULT_TIME_RANGE } from '@/utils/date'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { SurveyGroupTreeSelect } from '@/views/survey/group/components'
import { SurveyTemplateFromSurveyForm } from '@/views/survey/template/components'
import { canWriteSurvey, getOpenTab, isSurveyOwner } from '@/views/survey/utils'
import { SurveyPublishDialog, SurveyVersionDrawer } from '@/views/survey/survey/detail/components'

import {
  SurveyCreateAiForm,
  SurveyCreateForm,
  SurveyCreateTemplateForm,
  SurveyImportForm
} from './components'
import SurveyPermissionDrawer from './modules/permission-drawer.vue'
import SurveyForm from './modules/form.vue'
import SurveyMoveForm from './modules/move-form.vue'
import SurveyCard from './modules/survey-card.vue'
import SurveyTable from './modules/survey-table.vue'
import SurveyPurgeForm from './modules/purge-form.vue'
import SurveyTransferForm from './modules/transfer-form.vue'

defineOptions({ name: 'SurveySurvey' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyRespVO[]>([])
const statusCount = ref<SurveyStatusCountRespVO>()
const layoutMode = ref<'card' | 'table'>('table')
const queryParams = reactive<SurveyPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  viewType: SurveyViewTypeEnum.CREATED,
  groupId: undefined,
  title: undefined,
  status: undefined,
  tag: undefined,
  createTime: undefined
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const recycled = computed(() => queryParams.viewType === SurveyViewTypeEnum.RECYCLE)
const checkable = computed(() =>
  checkPermi([recycled.value ? 'survey:survey:delete' : 'survey:survey:update'])
) // 是否可勾选，回收站中用于批量恢复，其它视图用于移动到分组
const statusTabs = computed(() => [
  { label: '全部', value: undefined, count: statusCount.value?.total },
  { label: '草稿', value: SurveyStatusEnum.DRAFT, count: statusCount.value?.draft },
  {
    label: '收集中',
    value: SurveyStatusEnum.COLLECTING,
    count: statusCount.value?.collecting
  },
  { label: '已暂停', value: SurveyStatusEnum.PAUSED, count: statusCount.value?.paused }
])

const groupTreeRef = ref<InstanceType<typeof SurveyGroupTreeSelect>>()
const createFormRef = ref<InstanceType<typeof SurveyCreateForm>>()
const createTemplateFormRef = ref<InstanceType<typeof SurveyCreateTemplateForm>>()
const createAiFormRef = ref<InstanceType<typeof SurveyCreateAiForm>>()
const importFormRef = ref<InstanceType<typeof SurveyImportForm>>()
const formRef = ref<InstanceType<typeof SurveyForm>>()
const moveFormRef = ref<InstanceType<typeof SurveyMoveForm>>()
const transferFormRef = ref<InstanceType<typeof SurveyTransferForm>>()
const purgeFormRef = ref<InstanceType<typeof SurveyPurgeForm>>()
const permissionRef = ref<InstanceType<typeof SurveyPermissionDrawer>>()
const versionRef = ref<InstanceType<typeof SurveyVersionDrawer>>()
const publishRef = ref<InstanceType<typeof SurveyPublishDialog>>()
const templateFormRef = ref<InstanceType<typeof SurveyTemplateFromSurveyForm>>()

/** 刷新列表与状态计数 */
async function handleRefresh() {
  loading.value = true
  failed.value = false
  try {
    const [page, count] = await Promise.all([
      getSurveyPage(queryParams),
      recycled.value ? undefined : getSurveyStatusCount(queryParams)
    ])
    list.value = page.list
    total.value = page.total
    statusCount.value = count
    checkedIds.value = []
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 切换视图：保留分组与搜索条件，状态只在对应视图内有意义 */
async function handleViewChange() {
  queryParams.status = undefined
  list.value = []
  checkedIds.value = []
  await handleQuery()
}

/** 问卷是否可勾选：负责人才可以恢复，有编辑权限才可以移动 */
function isSelectable(row: SurveyRespVO) {
  return recycled.value ? isSurveyOwner(row.permissionLevel) : canWriteSurvey(row.permissionLevel)
}

/** 按分组筛选，切换或取消分组后回到第一页 */
async function handleGroupNodeClick(groupId: number | undefined) {
  queryParams.groupId = groupId
  await handleQuery()
}

/** 按状态筛选 */
async function handleStatusChange(status: number | undefined) {
  queryParams.status = status
  await handleQuery()
}

/** 打开问卷：可编辑时进设计，只读且能查询答卷时进数据 */
function handleOpen(row: SurveyRespVO) {
  const tab = getOpenTab(
    !canWriteSurvey(row.permissionLevel) && !!row.version,
    checkPermi(['survey:answer:query'])
  )
  return handleDetail(row.id, tab)
}

/** 进入问卷详情 */
function handleDetail(id: number, tab: string) {
  return push({ name: 'SurveyDetail', query: { id, tab } })
}

/** 确认后执行问卷操作，完成后刷新 */
async function handleConfirmAction(content: string, action: () => Promise<unknown>) {
  try {
    await message.confirm(content)
  } catch {
    return
  }
  loading.value = true
  try {
    await action()
    message.success('操作成功')
  } finally {
    loading.value = false
  }
  await handleRefresh()
}

/** 批量恢复回收站中勾选的问卷 */
function handleRestoreList() {
  const ids = checkedIds.value
  return handleConfirmAction(`确定恢复选中的 ${ids.length} 份问卷吗？`, () =>
    restoreSurveyList(ids)
  )
}

/** 导出问卷 JSON */
async function handleExport(row: SurveyRespVO) {
  loading.value = true
  try {
    download.json(await exportSurveyJson(row.id), `${row.title}.json`)
  } finally {
    loading.value = false
  }
}

/** 处理问卷操作 */
function handleCommand(command: SurveyCommand, row: SurveyRespVO) {
  switch (command) {
    case 'collaborator':
      return permissionRef.value?.open(row)
    case 'copy':
      return handleConfirmAction(`确定复制问卷「${row.title}」吗？`, () => copySurvey(row.id))
    case 'data':
    case 'design':
    case 'publish':
      return handleDetail(row.id, command)
    case 'delete':
      return handleConfirmAction(`确定将问卷「${row.title}」移入回收站吗？`, () =>
        deleteSurvey(row.id)
      )
    case 'export':
      return handleExport(row)
    case 'move':
      return moveFormRef.value?.open([row.id], row.groupId)
    case 'pause':
      return handleConfirmAction(`暂停后填写者不能继续提交，确定暂停「${row.title}」吗？`, () =>
        pauseSurvey(row.id)
      )
    case 'publish-check':
      return publishRef.value?.open(row.id)
    case 'purge':
      return purgeFormRef.value?.open(row)
    case 'restore':
      return handleConfirmAction(`确定恢复问卷「${row.title}」吗？`, () => restoreSurvey(row.id))
    case 'resume':
      return handleConfirmAction(`确定继续收集「${row.title}」吗？`, () => resumeSurvey(row.id))
    case 'save-template':
      return templateFormRef.value?.open({
        surveyId: row.id,
        name: row.title,
        type: SurveyTemplateTypeEnum.SURVEY
      })
    case 'transfer':
      return transferFormRef.value?.open(row)
    case 'update':
      return formRef.value?.open(row.id)
    case 'version':
      return versionRef.value?.open(row.id)
  }
}

/** 体检项定位：进入详情页对应页签 */
function handleLocate(id: number, query: Record<string, string>) {
  return push({ name: 'SurveyDetail', query: { id, ...query } })
}

/** 初始化 */
onMounted(handleRefresh)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 从其它页面返回时刷新列表与分组树 */
onActivated(async () => {
  if (activated) {
    await Promise.all([handleRefresh(), groupTreeRef.value?.reload()])
  }
  activated = true
})
</script>

<template>
  <ElRow :gutter="20">
    <!-- 左侧分组树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <SurveyGroupTreeSelect ref="groupTreeRef" @node-click="handleGroupNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElTabs v-model="queryParams.viewType" class="-mt-6px" @tab-change="handleViewChange">
          <ElTabPane label="我创建的" :name="SurveyViewTypeEnum.CREATED" />
          <ElTabPane label="协作给我" :name="SurveyViewTypeEnum.COLLABORATED" />
          <ElTabPane label="全部" :name="SurveyViewTypeEnum.ALL" />
          <ElTabPane label="回收站" :name="SurveyViewTypeEnum.RECYCLE" />
        </ElTabs>
        <ElForm
          ref="queryFormRef"
          class="-mb-15px"
          :model="queryParams"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="问卷标题" prop="title">
            <ElInput
              v-model="queryParams.title"
              placeholder="请输入问卷标题"
              clearable
              class="!w-200px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="标签" prop="tag">
            <ElInput
              v-model="queryParams.tag"
              placeholder="请输入标签"
              clearable
              class="!w-140px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="创建时间" prop="createTime">
            <ElDatePicker
              v-model="queryParams.createTime"
              value-format="YYYY-MM-DD HH:mm:ss"
              type="daterange"
              start-placeholder="开始日期"
              end-placeholder="结束日期"
              :default-time="DEFAULT_TIME_RANGE"
              class="!w-230px"
            />
          </ElFormItem>
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" />
              搜索
            </ElButton>
            <ElButton @click="handleReset">
              <Icon icon="ep:refresh" class="mr-5px" />
              重置
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>
      <!-- 列表 -->
      <ContentWrap>
        <div class="mb-12px flex flex-wrap items-center gap-8px">
          <template v-if="!recycled">
            <ElButton
              v-hasPermi="['survey:survey:create']"
              type="primary"
              plain
              @click="createFormRef?.open(queryParams.groupId || undefined)"
            >
              <Icon icon="ep:plus" class="mr-5px" />
              新增
            </ElButton>
            <ElButton
              v-hasPermi="['survey:survey:create']"
              plain
              class="!ml-0"
              @click="createTemplateFormRef?.open({ groupId: queryParams.groupId || undefined })"
            >
              <Icon icon="ep:collection" class="mr-5px" />
              模板创建
            </ElButton>
            <ElButton
              v-hasPermi="['survey:survey:create']"
              plain
              class="!ml-0"
              @click="createAiFormRef?.open(queryParams.groupId || undefined)"
            >
              <Icon icon="ep:magic-stick" class="mr-5px" />
              AI 生成
            </ElButton>
            <ElButton
              v-hasPermi="['survey:survey:create']"
              type="warning"
              plain
              class="!ml-0"
              @click="importFormRef?.open(queryParams.groupId || undefined)"
            >
              <Icon icon="ep:upload" class="mr-5px" />
              导入
            </ElButton>
            <ElButton
              v-hasPermi="['survey:survey:update']"
              class="!ml-0"
              :disabled="checkedIds.length === 0"
              @click="moveFormRef?.open(checkedIds)"
            >
              移动到分组{{ checkedIds.length > 0 ? `（${checkedIds.length}）` : '' }}
            </ElButton>
            <div class="flex gap-2px">
              <ElButton
                v-for="item in statusTabs"
                :key="item.label"
                text
                class="!ml-0 !px-8px"
                :bg="queryParams.status === item.value"
                :type="queryParams.status === item.value ? 'primary' : undefined"
                @click="handleStatusChange(item.value)"
              >
                {{ item.label }}
                <span class="ml-4px tabular-nums">{{ item.count }}</span>
              </ElButton>
            </div>
          </template>
          <ElButton
            v-else
            v-hasPermi="['survey:survey:delete']"
            :disabled="checkedIds.length === 0"
            @click="handleRestoreList"
          >
            批量恢复{{ checkedIds.length > 0 ? `（${checkedIds.length}）` : '' }}
          </ElButton>
          <ElRadioGroup v-model="layoutMode" class="ml-auto" @change="checkedIds = []">
            <ElRadioButton value="table" title="表格">
              <Icon icon="ep:list" />
            </ElRadioButton>
            <ElRadioButton value="card" title="卡片">
              <Icon icon="ep:grid" />
            </ElRadioButton>
          </ElRadioGroup>
        </div>
        <div v-loading="loading" class="min-h-200px">
          <ElResult v-if="failed" icon="error" title="加载失败">
            <template #extra><ElButton @click="handleRefresh">重试</ElButton></template>
          </ElResult>
          <ElEmpty
            v-else-if="!loading && list.length === 0"
            :description="recycled ? '回收站是空的' : '暂无问卷'"
          />
          <component
            :is="layoutMode === 'table' ? SurveyTable : SurveyCard"
            v-else
            v-model:checked-ids="checkedIds"
            :list="list"
            :checkable="checkable"
            :recycled="recycled"
            :selectable="isSelectable"
            @open="handleOpen"
            @command="handleCommand"
          />
        </div>
        <!-- 分页 -->
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="handleRefresh"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗：新增问卷 -->
  <SurveyCreateForm ref="createFormRef" />
  <!-- 表单弹窗：从模板创建 -->
  <SurveyCreateTemplateForm ref="createTemplateFormRef" />
  <!-- 表单弹窗：AI 生成问卷 -->
  <SurveyCreateAiForm ref="createAiFormRef" />
  <!-- 导入弹窗 -->
  <SurveyImportForm ref="importFormRef" />
  <!-- 表单弹窗：编辑问卷 -->
  <SurveyForm ref="formRef" @success="handleRefresh" />
  <!-- 表单弹窗：移动分组 -->
  <SurveyMoveForm ref="moveFormRef" @success="handleRefresh" />
  <!-- 表单弹窗：转交负责人 -->
  <SurveyTransferForm ref="transferFormRef" @success="handleRefresh" />
  <!-- 表单弹窗：彻底删除 -->
  <SurveyPurgeForm ref="purgeFormRef" @success="handleRefresh" />
  <!-- 协作者抽屉 -->
  <SurveyPermissionDrawer ref="permissionRef" />
  <!-- 版本记录抽屉 -->
  <SurveyVersionDrawer ref="versionRef" @restored="handleRefresh" />
  <!-- 发布弹窗 -->
  <SurveyPublishDialog ref="publishRef" @success="handleRefresh" @locate="handleLocate" />
  <!-- 表单弹窗：保存为模板 -->
  <SurveyTemplateFromSurveyForm ref="templateFormRef" />
</template>
