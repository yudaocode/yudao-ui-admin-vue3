<!-- 阅卷工作台 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamExaminationRespVO } from '@/api/exam/examination'
import type { ExamMarkAnswerRespVO, ExamMarkPageReqVO } from '@/api/exam/mark'

import { getMarkAnswerPage, getMarkExamSimpleList } from '@/api/exam/mark'
import { DICT_TYPE, ExamAnswerMarkStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, DEFAULT_TIME_RANGE } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { parseId } from '@/utils'
import { checkPermi } from '@/utils/permission'

defineOptions({ name: 'ExamMarkWorkbench' })

const route = useRoute()
const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamMarkAnswerRespVO[]>([])
const exams = ref<ExamExaminationRespVO[]>([])
const queryParams = reactive<ExamMarkPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  examinationId: undefined,
  markStatus: ExamAnswerMarkStatusEnum.PENDING,
  submitTime: undefined
})
const queryFormRef = ref<FormInstance>()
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

let initialized = false

/** 加载工作台考试下拉与列表 */
async function loadWorkbench() {
  const routeExaminationId = parseId(route.query.examinationId)
  if (routeExaminationId !== undefined) {
    queryParams.examinationId = routeExaminationId
    queryParams.pageNo = 1
  }
  exams.value = await getMarkExamSimpleList()
  await handleRefresh()
}

/** 从其它页面返回时，同步路由参数并刷新列表 */
onActivated(() => {
  if (!initialized) {
    return
  }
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
        <ElSelect
          v-model="queryParams.examinationId"
          class="!w-240px"
          clearable
          filterable
          placeholder="请选择考试"
        >
          <ElOption v-for="item in exams" :key="item.id" :label="item.name" :value="item.id" />
        </ElSelect>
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
      <ElTableColumn label="阅卷人" align="center" prop="markerUserName" width="130" />
      <ElTableColumn label="状态" align="center" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXAM_ANSWER_MARK_STATUS" :value="scope.row.markStatus" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            v-if="
              scope.row.markStatus === ExamAnswerMarkStatusEnum.PENDING &&
              checkPermi(['exam:mark:score'])
            "
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            批改
          </ElButton>
          <ElButton v-else link type="primary" @click="handleDetail(scope.row.id)">查看</ElButton>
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
</template>
