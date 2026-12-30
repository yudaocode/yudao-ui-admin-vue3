<!-- 培训计划的学员名单 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsPlanRespVO } from '@/api/lms/plan'
import type { LmsPlanUserPageReqVO, LmsPlanUserRespVO } from '@/api/lms/plan/user'
import type { UserSimpleRespVO } from '@/api/system/user'

import { ElMessageBox } from 'element-plus'

import { batchIssuePlanCertificates, issueCertificate } from '@/api/lms/certificate/record'
import { assignPlanUser, getPlanUserPage, urgePlanUser } from '@/api/lms/plan/user'
import {
  DICT_TYPE,
  LmsCertificateSourceTypeEnum,
  LmsPlanJoinModeEnum,
  LmsPlanStatusEnum,
  LmsPlanUserStatusEnum
} from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelectModal } from '@/views/system/user/components'

import UserQuitForm from './user-quit-form.vue'

defineOptions({ name: 'LmsPlanUser' })

const props = defineProps<{ plan: LmsPlanRespVO }>()
const emit = defineEmits<{ change: [] }>()

const message = useMessage()

const loading = ref(false)
const batchIssueLoading = ref(false)
const total = ref(0)
const list = ref<LmsPlanUserRespVO[]>([])
const checkedRows = ref<LmsPlanUserRespVO[]>([])
const queryParams = reactive<LmsPlanUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  planId: props.plan.id,
  nickname: undefined,
  deptId: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const userSelectRef = ref<InstanceType<typeof UserSelectModal>>()
const quitFormRef = ref<InstanceType<typeof UserQuitForm>>()
const canAssign = computed(
  () =>
    props.plan.joinMode !== LmsPlanJoinModeEnum.SELF &&
    props.plan.status === LmsPlanStatusEnum.PUBLISHED
)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPlanUserPage(queryParams)
    list.value = data.list
    total.value = data.total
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

/** 指派学员 */
async function handleAssign(users: UserSimpleRespVO[]) {
  if (!users.length) {
    return
  }
  const count = await assignPlanUser({
    planId: props.plan.id,
    userIds: users.map((user) => user.id)
  })
  message.success(`已加入 ${count} 名学员`)
  await handleQuery()
  emit('change')
}

/** 退班 */
function handleQuit(row: LmsPlanUserRespVO) {
  quitFormRef.value?.open(row.id)
}

/** 退班成功 */
async function handleQuitSuccess() {
  await handleRefresh()
  emit('change')
}

/** 站内信催学 */
async function handleUrge() {
  const userIds = checkedRows.value.map((row) => row.userId)
  try {
    await message.confirm(
      userIds.length
        ? `确认向选中的 ${userIds.length} 名学员发送催学站内信？`
        : '确认向全部在训学员发送催学站内信？'
    )
  } catch {
    return
  }
  const count = await urgePlanUser({
    planId: props.plan.id,
    userIds: userIds.length ? userIds : undefined
  })
  message.success(`已向 ${count} 名学员发送站内信`)
  await handleRefresh()
}

/** 补发结业证书 */
async function handleIssue(row: LmsPlanUserRespVO) {
  try {
    await message.confirm(`确认为“${row.nickname}”补发结业证书？`)
  } catch {
    return
  }
  await issueCertificate({ sourceType: LmsCertificateSourceTypeEnum.PLAN, sourceId: row.id })
  message.success('补发成功')
}

/** 批量颁发结业证书，并展示处理结果 */
async function handleBatchIssue() {
  try {
    await message.confirm('确认为该计划下全部已结业且未发证的学员一键批量颁发结业证书？')
  } catch {
    return
  }
  batchIssueLoading.value = true
  try {
    const res = await batchIssuePlanCertificates(props.plan.id)
    await handleRefresh()
    const summary =
      `共处理 ${res.totalCount} 名结业学员：本次新发 ${res.successCount} 张，` +
      `已发跳过 ${res.skipCount} 张，失败 ${res.failureCount} 张`
    const reasons = res.failureReasons ?? []
    // 失败明细逐条换行展示；用 VNode 渲染文本，避免拼接 HTML
    ElMessageBox.alert(
      h('div', [h('div', summary), ...reasons.map((reason) => h('div', `· ${reason}`))]),
      '批量发证结果',
      { type: res.failureCount ? 'warning' : 'success' }
    ).catch(() => undefined)
  } finally {
    batchIssueLoading.value = false
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="50px">
    <ElFormItem label="姓名" prop="nickname">
      <ElInput
        v-model="queryParams.nickname"
        class="!w-240px"
        clearable
        placeholder="请输入姓名"
        @keyup.enter="handleQuery"
      />
    </ElFormItem>
    <ElFormItem label="部门" prop="deptId">
      <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
    </ElFormItem>
    <ElFormItem label="状态" prop="status">
      <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
        <ElOption
          v-for="dict in getIntDictOptions(DICT_TYPE.LMS_PLAN_USER_STATUS)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem>
      <ElButton @click="handleQuery">
        <Icon class="mr-5px" icon="ep:search" />
        搜索
      </ElButton>
      <ElButton @click="handleReset">
        <Icon class="mr-5px" icon="ep:refresh" />
        重置
      </ElButton>
      <ElButton
        v-if="canAssign"
        v-hasPermi="['lms:plan:update']"
        plain
        type="primary"
        @click="userSelectRef?.open()"
      >
        <Icon class="mr-5px" icon="ep:plus" />
        指派学员
      </ElButton>
      <ElButton
        v-if="plan.status === LmsPlanStatusEnum.PUBLISHED"
        v-hasPermi="['lms:plan:update']"
        plain
        type="warning"
        @click="handleUrge"
      >
        <Icon class="mr-5px" icon="ep:bell" />
        催学
      </ElButton>
      <ElButton
        v-if="plan.certificateTemplateId > 0"
        v-hasPermi="['lms:certificate:issue']"
        :loading="batchIssueLoading"
        data-testid="lms-plan-batch-issue-btn"
        plain
        type="success"
        @click="handleBatchIssue"
      >
        <Icon class="mr-5px" icon="ep:medal" />
        批量发证
      </ElButton>
    </ElFormItem>
  </ElForm>
  <ElTable v-loading="loading" :data="list" @selection-change="(rows) => (checkedRows = rows)">
    <ElTableColumn
      :selectable="(row) => row.status === LmsPlanUserStatusEnum.TRAINING"
      type="selection"
      width="45"
    />
    <ElTableColumn label="学员" min-width="100" prop="nickname" />
    <ElTableColumn align="center" label="部门" min-width="110" prop="deptName" />
    <ElTableColumn align="center" label="来源" width="100">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.LMS_PLAN_USER_SOURCE" :value="row.source" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="状态" width="90">
      <template #default="{ row }">
        <ElTooltip :content="row.quitReason" :disabled="!row.quitReason">
          <DictTag :type="DICT_TYPE.LMS_PLAN_USER_STATUS" :value="row.status" />
        </ElTooltip>
      </template>
    </ElTableColumn>
    <ElTableColumn label="必修进度" min-width="140">
      <template #default="{ row }"><ElProgress :percentage="row.progress" /></template>
    </ElTableColumn>
    <ElTableColumn
      :formatter="dateTimeColumnFormatter"
      align="center"
      label="最近催学"
      prop="lastRemindTime"
      width="170"
    />
    <ElTableColumn
      :formatter="dateTimeColumnFormatter"
      align="center"
      label="结业时间"
      prop="finishTime"
      width="170"
    />
    <ElTableColumn align="center" fixed="right" label="操作" width="130">
      <template #default="{ row }">
        <ElButton
          v-if="row.status === LmsPlanUserStatusEnum.TRAINING"
          v-hasPermi="['lms:plan:update']"
          link
          type="danger"
          @click="handleQuit(row)"
        >
          退班
        </ElButton>
        <ElButton
          v-if="row.status === LmsPlanUserStatusEnum.PASSED && plan.certificateTemplateId"
          v-hasPermi="['lms:certificate:issue']"
          link
          type="primary"
          @click="handleIssue(row)"
        >
          补发证书
        </ElButton>
      </template>
    </ElTableColumn>
  </ElTable>
  <Pagination
    v-model:limit="queryParams.pageSize"
    v-model:page="queryParams.pageNo"
    :total="total"
    @pagination="handleRefresh"
  />

  <!-- 表单弹窗：指派学员 -->
  <UserSelectModal ref="userSelectRef" append-to-body @confirm="handleAssign" />
  <!-- 表单弹窗：学员退班 -->
  <UserQuitForm ref="quitFormRef" @success="handleQuitSuccess" />
</template>
