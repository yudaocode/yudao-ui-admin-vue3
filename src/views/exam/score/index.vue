<!-- 成绩查询页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamScorePageReqVO, ExamScoreRespVO } from '@/api/exam/examination/statistics'

import { exportScore, getScorePage } from '@/api/exam/examination/statistics'
import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { ExamExaminationSelect } from '@/views/exam/examination/components'
import { formatUsedTime } from '@/views/exam/utils'
import { DeptTreeSelect } from '@/views/system/dept/components'

defineOptions({ name: 'ExamScore' })

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const exportLoading = ref(false)
const total = ref(0)
const list = ref<ExamScoreRespVO[]>([])
const queryParams = reactive<ExamScorePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  examinationId: undefined,
  deptId: undefined,
  userKeyword: undefined,
  passStatus: undefined,
  submitTime: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getScorePage(queryParams)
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

/** 按部门筛选成绩，切换或清空部门后回到第一页 */
async function handleDeptNodeClick(deptId: number | undefined) {
  queryParams.deptId = deptId
  await handleQuery()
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
    const data = await exportScore(queryParams)
    download.excel(data, '考试成绩.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 格式化成绩：同时展示满分；未出分时为空 */
function formatScore(row: ExamScoreRespVO) {
  if (row.finalScore === undefined || row.finalScore === null) {
    return ''
  }
  return `${row.finalScore} / ${row.totalScore ?? ''}`
}

/** 查看答卷 */
function handleAnswer(answerId: number) {
  return router.push({
    name: 'ExamAnswerDetail',
    query: { id: answerId, scene: 'admin' }
  })
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <ElRow :gutter="20">
    <!-- 左侧部门树 -->
    <ElCol :span="4" :xs="24">
      <ContentWrap class="h-1/1">
        <DeptTreeSelect @node-click="handleDeptNodeClick" />
      </ContentWrap>
    </ElCol>
    <ElCol :span="20" :xs="24">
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
            <ExamExaminationSelect v-model="queryParams.examinationId" class="!w-240px" clearable />
          </ElFormItem>
          <ElFormItem label="考生" prop="userKeyword">
            <ElInput
              v-model="queryParams.userKeyword"
              class="!w-240px"
              clearable
              placeholder="请输入考生姓名或账号"
              @keyup.enter="handleQuery"
            />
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
              v-hasPermi="['exam:score:export']"
              :loading="exportLoading"
              plain
              type="success"
              @click="handleExport"
            >
              <Icon class="mr-5px" icon="ep:download" />
              导出
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list">
          <ElTableColumn
            label="考试名称"
            min-width="180"
            prop="examinationName"
            show-overflow-tooltip
          />
          <ElTableColumn label="考生姓名" align="center" min-width="110" prop="nickname" />
          <ElTableColumn label="所属部门" align="center" min-width="120" prop="deptName" />
          <ElTableColumn label="成绩 / 满分" align="center" width="130">
            <template #default="scope">{{ formatScore(scope.row) }}</template>
          </ElTableColumn>
          <ElTableColumn label="考核结果" align="center" width="100">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.EXAM_PASS_STATUS" :value="scope.row.passStatus" />
            </template>
          </ElTableColumn>
          <ElTableColumn label="参考次数" align="center" prop="attemptCount" width="90" />
          <ElTableColumn label="用时" align="center" width="150">
            <template #default="scope">{{ formatUsedTime(scope.row.usedSeconds) }}</template>
          </ElTableColumn>
          <ElTableColumn label="切屏次数" align="center" prop="switchCount" width="90" />
          <ElTableColumn
            label="交卷时间"
            align="center"
            prop="submitTime"
            width="180"
            :formatter="dateTimeColumnFormatter"
          />
          <ElTableColumn label="操作" align="center" width="100" fixed="right">
            <template #default="scope">
              <ElButton
                v-if="scope.row.bestAnswerId"
                v-hasPermi="['exam:examination:query']"
                link
                type="primary"
                @click="handleAnswer(scope.row.bestAnswerId)"
              >
                查看答卷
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
    </ElCol>
  </ElRow>
</template>
