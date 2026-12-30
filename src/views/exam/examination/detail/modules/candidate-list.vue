<!-- 考生与成绩 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamCandidatePageReqVO, ExamCandidateRespVO } from '@/api/exam/examination/candidate'
import type { UserSimpleRespVO } from '@/api/system/user'

import {
  addCandidateList,
  cancelCandidateViolation,
  exportCandidate,
  getCandidatePage,
  removeCandidate,
  syncCandidateList
} from '@/api/exam/examination/candidate'
import { publishMarkAnswerScore } from '@/api/exam/mark'
import {
  DICT_TYPE,
  ExamAnswerStatusEnum,
  ExamCandidateAttemptedOptions,
  ExamCandidateStatusEnum,
  ExamCandidateStatusOptions,
  ExamPassStatusEnum,
  ExamScoreVisibleTypeEnum
} from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { DeptSelect } from '@/views/system/dept/components'
import { UserSelectModal } from '@/views/system/user/components'

import CandidateAdjustForm from './candidate-adjust-form.vue'
import CandidateImportForm from './candidate-import-form.vue'

defineOptions({ name: 'ExamCandidateList' })

const props = defineProps<{
  active: boolean // 是否为当前页签
  examinationId: number // 考试编号
  readonly: boolean // 是否只能查看
  scoreVisibleType: number // 成绩公布策略，参见 ExamScoreVisibleTypeEnum 枚举
}>()

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<ExamCandidateRespVO[]>([])
const checkedIds = ref<number[]>([])
const queryParams = reactive<ExamCandidatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  examinationId: props.examinationId,
  nickname: undefined,
  deptId: undefined,
  status: ExamCandidateStatusEnum.NORMAL,
  passStatus: undefined,
  attempted: undefined
})
const queryFormRef = ref<FormInstance>()
const adjustFormRef = ref<InstanceType<typeof CandidateAdjustForm>>()
const userSelectRef = ref<InstanceType<typeof UserSelectModal>>()
const importFormRef = ref<InstanceType<typeof CandidateImportForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCandidatePage(queryParams)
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

/** 追加考生 */
async function handleAdd(users: UserSimpleRespVO[]) {
  const count = await addCandidateList({
    examinationId: props.examinationId,
    userIds: users.map((user) => user.id)
  })
  message.success(`已追加 ${count} 名考生`)
  // 刷新列表
  await handleRefresh()
}

/** 同步名单 */
async function handleSync() {
  try {
    await message.confirm('将按参考范围补充缺少的考生，不会移出已有考生，确认同步吗？')
  } catch {
    return
  }
  // 发起同步
  const count = await syncCandidateList(props.examinationId)
  message.success(`已新增 ${count} 名考生`)
  // 刷新列表
  await handleRefresh()
}

/** 移出考生 */
async function handleRemove(row: ExamCandidateRespVO) {
  let reason = ''
  try {
    const result = await message.prompt(`确认移出「${row.nickname}」吗？请输入原因`, '移出考生')
    reason = result.value?.trim() ?? ''
  } catch {
    return
  }
  if (!reason) {
    message.warning('移出原因不能为空')
    return
  }
  if (reason.length > 255) {
    message.warning('移出原因长度不能超过 255 个字符')
    return
  }
  // 发起移出
  await removeCandidate(row.id, reason)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 解除违纪 */
async function handleCancelViolation(row: ExamCandidateRespVO) {
  try {
    await message.confirm(`解除后，按「${row.nickname}」的有效答卷重新计算成绩，确认解除吗？`)
  } catch {
    return
  }
  // 发起解除
  await cancelCandidateViolation(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 最近一次答卷的成绩是否已公布；答卷完成后，考生才能看到成绩 */
function isScorePublished(row: ExamCandidateRespVO) {
  return row.lastAnswerStatus === ExamAnswerStatusEnum.FINISHED && !!row.lastAnswerScorePublished
}

/** 单份公布成绩 */
async function handlePublishScore(row: ExamCandidateRespVO) {
  try {
    await message.confirm(`公布后，「${row.nickname}」可以看到本次答卷的成绩，确认公布吗？`)
  } catch {
    return
  }
  // 发起公布
  await publishMarkAnswerScore(row.lastAnswerId!)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出成绩 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportCandidate(queryParams)
    download.excel(data, '考生成绩.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 查看答卷 */
function handleAnswer(answerId: number) {
  return router.push({
    name: 'ExamAnswerDetail',
    query: { id: answerId, scene: 'admin' }
  })
}

/** 切回当前页签时，刷新列表 */
watch(
  () => props.active,
  (active) => active && handleRefresh()
)

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <ElForm ref="queryFormRef" :inline="true" :model="queryParams" label-width="68px">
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
    <ElFormItem label="名单状态" prop="status">
      <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
        <ElOption
          v-for="item in ExamCandidateStatusOptions"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="考核结果" prop="passStatus">
      <ElSelect
        v-model="queryParams.passStatus"
        class="!w-240px"
        clearable
        placeholder="请选择考核结果"
      >
        <ElOption
          v-for="dict in getIntDictOptions(DICT_TYPE.EXAM_PASS_STATUS)"
          :key="dict.value"
          :label="dict.label"
          :value="dict.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="是否开考" prop="attempted">
      <ElSelect v-model="queryParams.attempted" class="!w-240px" clearable placeholder="请选择">
        <ElOption
          v-for="item in ExamCandidateAttemptedOptions"
          :key="String(item.value)"
          :label="item.label"
          :value="item.value"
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
      <template v-if="!readonly">
        <ElButton
          v-hasPermi="['exam:examination:update']"
          plain
          type="primary"
          @click="userSelectRef?.open()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          追加考生
        </ElButton>
        <ElButton
          v-hasPermi="['exam:examination:update']"
          plain
          type="primary"
          @click="importFormRef?.open()"
        >
          <Icon class="mr-5px" icon="ep:upload" />
          导入考生
        </ElButton>
        <ElButton v-hasPermi="['exam:examination:update']" plain type="primary" @click="handleSync">
          同步名单
        </ElButton>
        <ElButton
          v-hasPermi="['exam:examination:update']"
          :disabled="checkedIds.length === 0"
          plain
          type="warning"
          @click="
            adjustFormRef?.open(
              examinationId,
              list.filter((item) => checkedIds.includes(item.id))
            )
          "
        >
          批量调整
        </ElButton>
      </template>
      <ElButton
        v-hasPermi="['exam:examination:export']"
        :loading="exportLoading"
        plain
        type="success"
        @click="handleExport"
      >
        <Icon class="mr-5px" icon="ep:download" />
        导出成绩
      </ElButton>
    </ElFormItem>
  </ElForm>

  <ElTable
    v-loading="loading"
    :data="list"
    @selection-change="(rows: ExamCandidateRespVO[]) => (checkedIds = rows.map((row) => row.id))"
  >
    <ElTableColumn
      v-if="!readonly"
      :selectable="(row: ExamCandidateRespVO) => row.status === ExamCandidateStatusEnum.NORMAL"
      type="selection"
      width="45"
    />
    <ElTableColumn align="center" label="姓名" min-width="110">
      <template #default="scope">
        {{ scope.row.nickname }}
        <ElTag v-if="scope.row.status === ExamCandidateStatusEnum.REMOVED" size="small" type="info">
          已移出
        </ElTag>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="部门" min-width="120" prop="deptName" />
    <ElTableColumn align="center" label="已考 / 可考" width="110">
      <template #default="scope">
        {{ scope.row.attemptCount }} / {{ scope.row.totalAttempts || '不限' }}
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="个人调整" min-width="190">
      <template #default="scope">
        <ElTooltip :content="scope.row.adjustReason" :disabled="!scope.row.adjustReason">
          <div>
            <div v-if="scope.row.extraMinutes">加时 {{ scope.row.extraMinutes }} 分钟</div>
            <div v-if="scope.row.extraAttempts">加考 {{ scope.row.extraAttempts }} 次</div>
            <div v-if="scope.row.customEndTime">
              截止 {{ formatDateTime(scope.row.customEndTime) }}
            </div>
          </div>
        </ElTooltip>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="切屏" prop="switchCount" width="70" />
    <ElTableColumn align="center" label="成绩" prop="finalScore" width="80" />
    <ElTableColumn align="center" label="考核结果" width="90">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.EXAM_PASS_STATUS" :value="scope.row.passStatus" />
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="成绩公布" width="90">
      <template #default="scope">
        <ElTag
          v-if="scope.row.lastAnswerId"
          :type="isScorePublished(scope.row) ? 'success' : 'info'"
        >
          {{ isScorePublished(scope.row) ? '已公布' : '未公布' }}
        </ElTag>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" fixed="right" label="操作" width="220">
      <template #default="scope">
        <ElButton
          v-if="scope.row.lastAnswerId"
          v-hasPermi="['exam:examination:query']"
          link
          type="primary"
          @click="handleAnswer(scope.row.lastAnswerId)"
        >
          答卷
        </ElButton>
        <template v-if="!readonly && scope.row.status === ExamCandidateStatusEnum.NORMAL">
          <ElButton
            v-hasPermi="['exam:examination:update']"
            link
            type="primary"
            @click="adjustFormRef?.open(examinationId, [scope.row])"
          >
            调整
          </ElButton>
          <ElButton
            v-if="scope.row.attemptCount === 0"
            v-hasPermi="['exam:examination:update']"
            link
            type="danger"
            @click="handleRemove(scope.row)"
          >
            移出
          </ElButton>
          <ElButton
            v-if="
              scoreVisibleType === ExamScoreVisibleTypeEnum.MANUAL &&
              scope.row.lastAnswerStatus === ExamAnswerStatusEnum.FINISHED &&
              !scope.row.lastAnswerScorePublished
            "
            v-hasPermi="['exam:mark:adjust']"
            link
            type="success"
            @click="handlePublishScore(scope.row)"
          >
            公布成绩
          </ElButton>
          <ElButton
            v-if="scope.row.passStatus === ExamPassStatusEnum.VIOLATION"
            v-hasPermi="['exam:examination:monitor']"
            link
            type="warning"
            @click="handleCancelViolation(scope.row)"
          >
            解除违纪
          </ElButton>
        </template>
      </template>
    </ElTableColumn>
  </ElTable>
  <!-- 分页 -->
  <Pagination
    v-model:limit="queryParams.pageSize"
    v-model:page="queryParams.pageNo"
    :total="total"
    @pagination="handleRefresh"
  />

  <!-- 调整弹窗 -->
  <CandidateAdjustForm ref="adjustFormRef" @success="handleRefresh" />
  <!-- 追加考生弹窗 -->
  <UserSelectModal ref="userSelectRef" @confirm="handleAdd" />
  <!-- 导入考生弹窗 -->
  <CandidateImportForm
    ref="importFormRef"
    :examination-id="examinationId"
    @success="handleRefresh"
  />
</template>
