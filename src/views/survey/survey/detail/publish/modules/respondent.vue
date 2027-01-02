<!-- 填报对象：内部员工与外部白名单 -->
<script lang="ts" setup>
import type {
  SurveyRespondentImportRespVO,
  SurveyRespondentPageReqVO,
  SurveyRespondentRespVO
} from '@/api/survey/survey/respondent'

import {
  deleteSurveyRespondentList,
  exportSurveyRespondent,
  getSurveyRespondentImportTemplate,
  getSurveyRespondentPage,
  importSurveyRespondent
} from '@/api/survey/survey/respondent'
import { ExcelImportForm } from '@/components/excel-import-form'
import {
  SurveyAccessModeEnum,
  SurveyRespondentFillStatusEnum,
  SurveyRespondentFillStatusOptions,
  SurveyRespondentScopeEnum,
  SurveyRespondentSourceEnum,
  SurveyRespondentTypeEnum
} from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import download from '@/utils/download'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveyRespondentExternalForm from './respondent-external-form.vue'
import SurveyRespondentUserForm from './respondent-user-form.vue'

defineOptions({ name: 'SurveyPublishRespondent' })

const message = useMessage()
const { survey, readonly, setting } = useSettingContext()

const loading = ref(false)
const failed = ref(false)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<SurveyRespondentRespVO[]>([])
const checkedRows = ref<SurveyRespondentRespVO[]>([])
const queryParams = reactive<SurveyRespondentPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  surveyId: survey.value.id,
  type:
    setting.value.accessMode === SurveyAccessModeEnum.PRIVATE
      ? SurveyRespondentTypeEnum.INTERNAL
      : SurveyRespondentTypeEnum.EXTERNAL,
  fillStatus: undefined,
  keyword: undefined
})
const userFormRef = ref<InstanceType<typeof SurveyRespondentUserForm>>()
const externalFormRef = ref<InstanceType<typeof SurveyRespondentExternalForm>>()
const importFormRef = ref<InstanceType<typeof ExcelImportForm>>()
const internal = computed(() => queryParams.type === SurveyRespondentTypeEnum.INTERNAL)
const submitVisible = computed(() => !setting.value.anonymous) // 是否展示填写情况，匿名问卷不展示
const scopeTip = computed(() => {
  const { accessMode, respondentScope } = setting.value
  if (internal.value) {
    if (accessMode !== SurveyAccessModeEnum.PRIVATE) {
      return '当前填写身份不是「内部员工」，这里的名单暂不生效'
    }
    if (respondentScope === SurveyRespondentScopeEnum.SPECIFIED) {
      return ''
    }
    return submitVisible.value
      ? '当前投放给全体员工，列表只记录已填写的员工；如需限定范围，请在「设置」中改为指定员工'
      : '当前投放给全体员工，匿名问卷不列出已填写的员工；如需限定范围，请在「设置」中改为指定员工'
  }
  return accessMode === SurveyAccessModeEnum.WHITELIST
    ? ''
    : '当前填写身份不是「外部白名单」，这里的名单暂不生效'
})

/** 获取查询条件；匿名问卷不能按填写状态筛选 */
function getQueryParams(): SurveyRespondentPageReqVO {
  const { fillStatus, ...params } = queryParams
  return submitVisible.value ? { ...params, fillStatus } : params
}

/** 获取填写状态的标签类型 */
function getFillStatusTagType(fillStatus: number) {
  return SurveyRespondentFillStatusOptions.find((item) => item.value === fillStatus)?.tagType
}

/** 获取填写状态的文本，已填写时附带提交次数 */
function getFillStatusLabel(row: SurveyRespondentRespVO) {
  const label = SurveyRespondentFillStatusOptions.find(
    (item) => item.value === row.fillStatus
  )?.label
  return row.fillStatus === SurveyRespondentFillStatusEnum.FILLED
    ? `${label} ${row.submitCount} 次`
    : label
}

/** 查询列表 */
async function getList() {
  loading.value = true
  failed.value = false
  try {
    const data = await getSurveyRespondentPage(getQueryParams())
    list.value = data.list
    total.value = data.total
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  return getList()
}

/** 切换对象类型 */
function handleTypeChange() {
  queryParams.fillStatus = undefined
  queryParams.keyword = undefined
  list.value = []
  checkedRows.value = []
  return handleQuery()
}

/** 移出名单 */
async function handleDelete(rows: SurveyRespondentRespVO[]) {
  try {
    await message.delConfirm(
      `确定移出选中的 ${rows.length} 人吗？已提交的答卷和填写次数会保留，重新加入后不会清零。`
    )
  } catch {
    return
  }
  loading.value = true
  try {
    await deleteSurveyRespondentList(
      survey.value.id,
      rows.map((item) => item.id)
    )
    message.success('删除成功')
    await handleQuery()
  } finally {
    loading.value = false
  }
}

/** 格式化导入结果 */
function formatImportResult(data: SurveyRespondentImportRespVO) {
  const failures = data.failures.map((item) => `第 ${item.row} 行：${item.message}`)
  return [
    `新增 ${data.createCount} 人，更新 ${data.updateCount} 人，跳过 ${data.skipCount} 人，失败 ${failures.length} 行`,
    ...failures
  ].join('\n')
}

/** 导出名单 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    const data = await exportSurveyRespondent(getQueryParams())
    download.excel(data, `${survey.value.title}-${internal.value ? '内部员工' : '外部名单'}.xls`)
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <SurveySettingPanel
    title="填报对象"
    :description="`管理可以填写的员工和外部人员${submitVisible ? '，查看是否已填写' : ''}`"
  >
    <template #extra>
      <template v-if="!readonly">
        <ElButton v-if="internal" type="primary" @click="userFormRef?.open()">添加员工</ElButton>
        <template v-else>
          <ElButton type="primary" @click="externalFormRef?.open()">添加人员</ElButton>
          <ElButton @click="importFormRef?.open()">导入</ElButton>
        </template>
      </template>
      <ElButton :loading="exportLoading" @click="handleExport">导出</ElButton>
    </template>

    <div class="mb-12px flex flex-wrap items-center gap-12px">
      <ElRadioGroup v-model="queryParams.type" @change="handleTypeChange">
        <ElRadioButton :value="SurveyRespondentTypeEnum.INTERNAL">内部员工</ElRadioButton>
        <ElRadioButton :value="SurveyRespondentTypeEnum.EXTERNAL">外部名单</ElRadioButton>
      </ElRadioGroup>
      <ElInput
        v-model="queryParams.keyword"
        clearable
        :placeholder="internal ? '搜索员工姓名' : '搜索姓名、凭证或邮箱'"
        class="!w-220px"
        @keyup.enter="handleQuery"
        @clear="handleQuery"
      />
      <ElSelect
        v-if="submitVisible"
        v-model="queryParams.fillStatus"
        clearable
        placeholder="填写状态"
        class="!w-130px"
        @change="handleQuery"
      >
        <ElOption
          v-for="item in SurveyRespondentFillStatusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
      <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
      <ElButton
        v-if="!readonly && checkedRows.length > 0"
        type="danger"
        plain
        class="!ml-0"
        @click="handleDelete(checkedRows)"
      >
        移出（{{ checkedRows.length }}）
      </ElButton>
    </div>
    <ElAlert
      v-if="scopeTip"
      type="info"
      show-icon
      :closable="false"
      :title="scopeTip"
      class="!mb-12px"
    />
    <ElResult v-if="failed" icon="error" title="名单加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable
        v-loading="loading"
        :data="list"
        row-key="id"
        :empty-text="internal ? '还没有员工' : '还没有外部人员'"
        @selection-change="(rows: SurveyRespondentRespVO[]) => (checkedRows = rows)"
      >
        <ElTableColumn v-if="!readonly" type="selection" width="44" />
        <template v-if="internal">
          <ElTableColumn key="nickname" label="员工" prop="nickname" min-width="130" />
          <ElTableColumn key="deptName" label="部门" prop="deptName" min-width="150" />
          <ElTableColumn key="source" label="来源" width="110">
            <template #default="{ row }">
              {{ row.source === SurveyRespondentSourceEnum.ASSIGNED ? '指定' : '填写时登记' }}
            </template>
          </ElTableColumn>
        </template>
        <template v-else>
          <ElTableColumn key="extName" label="姓名" prop="extName" min-width="110" />
          <ElTableColumn key="extKeyMask" label="凭证" prop="extKeyMask" min-width="150" />
          <ElTableColumn
            key="extEmail"
            label="邮箱"
            prop="extEmail"
            min-width="170"
            show-overflow-tooltip
          />
        </template>
        <ElTableColumn v-if="submitVisible" label="填写状态" width="110">
          <template #default="{ row }">
            <ElTag
              v-if="typeof row.fillStatus === 'number'"
              :type="getFillStatusTagType(row.fillStatus)"
            >
              {{ getFillStatusLabel(row) }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn
          v-if="submitVisible"
          label="首次访问时间"
          prop="visitedTime"
          width="170"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn
          v-if="submitVisible"
          label="最后提交"
          prop="lastSubmitTime"
          width="170"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn v-if="!readonly" label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <ElButton v-if="!internal" link type="primary" @click="externalFormRef?.open(row)">
              编辑
            </ElButton>
            <ElButton link type="danger" @click="handleDelete([row])">移出</ElButton>
          </template>
        </ElTableColumn>
      </ElTable>
      <Pagination
        v-model:page="queryParams.pageNo"
        v-model:limit="queryParams.pageSize"
        :total="total"
        @pagination="getList"
      />
    </template>
  </SurveySettingPanel>

  <!-- 弹窗 -->
  <SurveyRespondentUserForm ref="userFormRef" @success="handleQuery" />
  <SurveyRespondentExternalForm ref="externalFormRef" @success="getList" />
  <ExcelImportForm
    ref="importFormRef"
    title="导入外部名单"
    :import-api="(file, updateSupport) => importSurveyRespondent(survey.id, file, updateSupport)"
    :template-api="() => getSurveyRespondentImportTemplate(survey.id)"
    template-file-name="外部名单导入模板.xls"
    update-support-text="更新已存在人员的姓名和邮箱，填写次数不变"
    :format-result="formatImportResult"
    @success="handleQuery"
  >
    <div class="mb-10px text-12px text-[var(--el-text-color-secondary)]">
      单次最多 5000 行。凭证留空时自动生成
    </div>
  </ExcelImportForm>
</template>
