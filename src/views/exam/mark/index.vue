<!-- 阅卷工作台 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamMarkAnswerRespVO, ExamMarkPageReqVO } from '@/api/exam/mark'

import {
  claimMarkAnswer,
  getMarkAnswerPage,
  getMarkExamSimpleList,
  publishMarkAnswerScore,
  releaseMarkAnswer
} from '@/api/exam/mark'
import { useUserStore } from '@/store/modules/user'
import {
  DICT_TYPE,
  ExamAnswerMarkStatusEnum,
  ExamAnswerStatusEnum,
  ExamMarkClaimScopeOptions,
  ExamScoreVisibleTypeEnum
} from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { ExamExaminationSelect } from '@/views/exam/examination/components'

import ReturnForm from './modules/return-form.vue'

defineOptions({ name: 'ExamMarkWorkbench' })

const route = useRoute()
const router = useRouter()
const message = useMessage()
const userStore = useUserStore()

const loading = ref(true)
const claimLoading = ref(false)
const total = ref(0)
const list = ref<ExamMarkAnswerRespVO[]>([])
const queryParams = reactive<ExamMarkPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  examinationId: undefined,
  markStatus: ExamAnswerMarkStatusEnum.PENDING,
  claimScope: undefined,
  submitTime: undefined
})
const queryFormRef = ref<FormInstance>()
const examinationSelectRef = ref<InstanceType<typeof ExamExaminationSelect>>()
const returnFormRef = ref<InstanceType<typeof ReturnForm>>()
const markStatusOptions = computed(() =>
  getIntDictOptions(DICT_TYPE.EXAM_ANSWER_MARK_STATUS).filter(
    (dict) => dict.value !== ExamAnswerMarkStatusEnum.NONE
  )
) // 阅卷状态选项；工作台只处理需要人工阅卷的答卷，不含无需人工

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMarkAnswerPage(queryParams)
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

/** 批改或查看答卷 */
function handleDetail(answerId: number) {
  return router.push({ name: 'ExamAnswerDetail', query: { id: answerId, scene: 'mark' } })
}

/** 答卷是否待阅卷 */
function isPending(row: ExamMarkAnswerRespVO) {
  return row.markStatus === ExamAnswerMarkStatusEnum.PENDING
}

/** 是否为本人领取的答卷；可以查看全部答卷的管理员，视为本人 */
function isClaimedByMe(row: ExamMarkAnswerRespVO) {
  return (
    !!row.markerUserId &&
    (row.markerUserId === userStore.getUser.id || checkPermi(['exam:mark:query-all']))
  )
}

/** 是否可以批改：待阅卷，且没有被其他阅卷人领取 */
function isScorable(row: ExamMarkAnswerRespVO) {
  return (
    isPending(row) && (!row.markerUserId || isClaimedByMe(row)) && checkPermi(['exam:mark:score'])
  )
}

/** 成绩是否已公布；答卷完成后，考生才能看到成绩 */
function isScorePublished(row: ExamMarkAnswerRespVO) {
  return row.status === ExamAnswerStatusEnum.FINISHED && row.scorePublished
}

/** 一键领卷：按交卷时间领取 1 份，并进入阅卷页 */
async function handleClaimNext() {
  if (!queryParams.examinationId) {
    message.warning('请先选择一场考试')
    return
  }
  claimLoading.value = true
  try {
    const answerId = await claimMarkAnswer({ examinationId: queryParams.examinationId })
    message.success(`已领取答卷 ${answerId}`)
    await handleDetail(answerId)
  } finally {
    claimLoading.value = false
  }
}

/** 领取指定的答卷 */
async function handleClaim(row: ExamMarkAnswerRespVO) {
  await claimMarkAnswer({ examinationId: row.examinationId, answerId: row.id })
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 将答卷退回卷池 */
async function handleRelease(row: ExamMarkAnswerRespVO) {
  try {
    await message.confirm(`退回后，其他阅卷人可以领取答卷 ${row.id}，确认退回卷池吗？`)
  } catch {
    return
  }
  // 发起退回
  await releaseMarkAnswer(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

/** 单份公布成绩 */
async function handlePublishScore(row: ExamMarkAnswerRespVO) {
  try {
    await message.confirm(`公布后，考生可以看到答卷 ${row.id} 的成绩，确认公布吗？`)
  } catch {
    return
  }
  // 发起公布
  await publishMarkAnswerScore(row.id)
  message.success('操作成功')
  // 刷新列表
  await handleRefresh()
}

let initialized = false

/** 同步路由参数，并加载列表 */
async function loadWorkbench() {
  const routeExaminationId = parseId(route.query.examinationId)
  if (routeExaminationId !== undefined) {
    queryParams.examinationId = routeExaminationId
    queryParams.pageNo = 1
  }
  await handleRefresh()
}

/** 从其它页面返回时，同步路由参数并刷新考试下拉与列表 */
onActivated(() => {
  if (!initialized) {
    return
  }
  examinationSelectRef.value?.refresh()
  loadWorkbench()
})

/** 初始化 */
onMounted(async () => {
  await loadWorkbench()
  initialized = true
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="考试" prop="examinationId">
        <ExamExaminationSelect
          ref="examinationSelectRef"
          v-model="queryParams.examinationId"
          :load-list="getMarkExamSimpleList"
          class="!w-240px"
          clearable
        />
      </ElFormItem>
      <ElFormItem label="阅卷状态" prop="markStatus">
        <ElSelect
          v-model="queryParams.markStatus"
          class="!w-240px"
          clearable
          placeholder="请选择阅卷状态"
        >
          <ElOption
            v-for="dict in markStatusOptions"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="领卷范围" prop="claimScope">
        <ElSelect v-model="queryParams.claimScope" class="!w-240px" clearable placeholder="全部">
          <ElOption
            v-for="item in ExamMarkClaimScopeOptions"
            :key="item.value"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="交卷时间" prop="submitTime">
        <ElDatePicker
          v-model="queryParams.submitTime"
          :default-time="DEFAULT_TIME_RANGE"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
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
          v-hasPermi="['exam:mark:score']"
          :loading="claimLoading"
          plain
          type="primary"
          @click="handleClaimNext"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          一键领卷
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="答卷编号" align="center" prop="id" width="100" />
      <ElTableColumn label="考试" min-width="200" prop="examName" show-overflow-tooltip />
      <ElTableColumn label="考生" align="center" min-width="150">
        <template #default="scope">
          <ElTag v-if="scope.row.anonymous" type="info">匿名考生</ElTag>
          <template v-else>
            {{ scope.row.nickname }}
            <div class="text-12px text-[var(--el-text-color-secondary)]">
              {{ scope.row.deptName }}
            </div>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="交卷时间"
        align="center"
        prop="submitTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="待阅 / 人工题" align="center" width="120">
        <template #default="scope">
          {{ scope.row.pendingCount }} / {{ scope.row.manualCount }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="领取人 / 阅卷人" align="center" width="130">
        <template #default="scope">
          <ElTag v-if="!scope.row.markerUserId" type="info">未领取</ElTag>
          <template v-else>{{ scope.row.markerUserName }}</template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" align="center" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_ANSWER_MARK_STATUS" :value="scope.row.markStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="成绩公布" align="center" width="90">
        <template #default="scope">
          <ElTag :type="isScorePublished(scope.row) ? 'success' : 'info'">
            {{ isScorePublished(scope.row) ? '已公布' : '未公布' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="isScorable(scope.row)"
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            批改
          </ElButton>
          <ElButton v-else link type="primary" @click="handleDetail(scope.row.id)">查看</ElButton>
          <ElButton
            v-if="isPending(scope.row) && !scope.row.markerUserId"
            v-hasPermi="['exam:mark:score']"
            link
            type="success"
            @click="handleClaim(scope.row)"
          >
            领取
          </ElButton>
          <ElButton
            v-if="isPending(scope.row) && isClaimedByMe(scope.row)"
            v-hasPermi="['exam:mark:score']"
            link
            type="warning"
            @click="handleRelease(scope.row)"
          >
            退回卷池
          </ElButton>
          <ElButton
            v-if="scope.row.markStatus === ExamAnswerMarkStatusEnum.FINISHED"
            v-hasPermi="['exam:mark:adjust']"
            link
            type="danger"
            @click="returnFormRef?.open(scope.row.id)"
          >
            退回重阅
          </ElButton>
          <ElButton
            v-if="
              scope.row.scoreVisibleType === ExamScoreVisibleTypeEnum.MANUAL &&
              scope.row.status === ExamAnswerStatusEnum.FINISHED &&
              !scope.row.scorePublished
            "
            v-hasPermi="['exam:mark:adjust']"
            link
            type="success"
            @click="handlePublishScore(scope.row)"
          >
            公布成绩
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 退回重阅弹窗 -->
  <ReturnForm ref="returnFormRef" @success="handleRefresh" />
</template>
