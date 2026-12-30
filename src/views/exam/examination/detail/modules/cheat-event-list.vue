<!-- 作弊与违纪汇总 -->
<script lang="ts" setup>
import type {
  ExamCheatEventPageReqVO,
  ExamCheatEventRespVO,
  ExamStatisticsOverviewRespVO
} from '@/api/exam/examination/statistics'

import { getCheatEventPage } from '@/api/exam/examination/statistics'
import { DICT_TYPE, ExamCheatEventTypeOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'ExamCheatEventList' })

const props = defineProps<{
  examinationId: number // 考试编号
  overview?: ExamStatisticsOverviewRespVO // 总体统计，用于展示摘要
}>()

const router = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamCheatEventRespVO[]>([])
const queryParams = reactive<ExamCheatEventPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  examinationId: props.examinationId,
  eventType: undefined
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCheatEventPage(queryParams)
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

/** 查看答卷 */
function handleAnswer(answerId: number) {
  return router.push({
    name: 'ExamAnswerDetail',
    query: { id: answerId, scene: 'admin' }
  })
}

/** 供父组件刷新列表 */
defineExpose({ refresh: handleRefresh })

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <div class="mb-10px mt-20px flex flex-wrap items-center gap-10px">
    <h4 class="m-0">作弊与违纪汇总</h4>
    <ElTag type="warning">切屏 {{ overview?.switchCount ?? 0 }} 次</ElTag>
    <ElTag type="danger">监考警告 {{ overview?.warnCount ?? 0 }} 次</ElTag>
    <ElTag type="danger">违纪 {{ overview?.violationCount ?? 0 }} 人</ElTag>
    <ElSelect
      v-model="queryParams.eventType"
      class="ml-auto !w-240px"
      clearable
      placeholder="请选择事件类型"
      @change="handleQuery"
    >
      <ElOption
        v-for="item in ExamCheatEventTypeOptions"
        :key="item.value"
        :label="item.label"
        :value="item.value"
      />
    </ElSelect>
  </div>
  <ElTable v-loading="loading" :data="list">
    <ElTableColumn label="考生姓名" min-width="120" prop="nickname" show-overflow-tooltip />
    <ElTableColumn label="部门" min-width="120" prop="deptName" show-overflow-tooltip />
    <ElTableColumn align="center" label="事件类型" width="110">
      <template #default="scope">
        <DictTag :type="DICT_TYPE.EXAM_EVENT_TYPE" :value="scope.row.eventType" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="事件内容" min-width="200" prop="message" show-overflow-tooltip />
    <ElTableColumn align="center" label="考生 IP" prop="userIp" width="140" />
    <ElTableColumn
      :formatter="dateTimeColumnFormatter"
      align="center"
      label="发生时间"
      prop="createTime"
      width="180"
    />
    <ElTableColumn align="center" label="操作" width="100">
      <template #default="scope">
        <ElButton link type="primary" @click="handleAnswer(scope.row.answerId)">查看答卷</ElButton>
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
</template>
