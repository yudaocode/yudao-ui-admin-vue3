<!-- 我的问卷：待填与已填 -->
<script lang="ts" setup>
import type { SurveyPortalRespVO } from '@/api/survey/portal/survey'

import { getPortalSurveyDonePage, getPortalSurveyTodoPage } from '@/api/survey/portal/survey'
import { dateTimeColumnFormatter, formatDateTime } from '@/utils/date'

import SurveyPortalAnswerDetail from './modules/answer-detail.vue'

defineOptions({ name: 'SurveyPortalSurvey' })

const { push } = useRouter()

const activeTab = ref<'done' | 'todo'>('todo')
const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyPortalRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})
const answerRef = ref<InstanceType<typeof SurveyPortalAnswerDetail>>()

/** 查询列表 */
async function getList() {
  loading.value = true
  failed.value = false
  const tab = activeTab.value
  try {
    const data = await (tab === 'todo' ? getPortalSurveyTodoPage : getPortalSurveyDonePage)(
      queryParams
    )
    // 切换页签后，忽略之前页签的结果
    if (tab === activeTab.value) {
      list.value = data.list
      total.value = data.total
    }
  } catch {
    failed.value = true
  } finally {
    loading.value = false
  }
}

/** 切换页签 */
function handleTabChange() {
  list.value = []
  total.value = 0
  queryParams.pageNo = 1
  return getList()
}

/** 去填写 */
function handleFill(row: SurveyPortalRespVO) {
  return push({ name: 'SurveyPortalAnswer', query: { id: row.surveyId } })
}

/** 获取填写次数 */
function getCountLabel(row: SurveyPortalRespVO) {
  return row.perRespondentLimit
    ? `${row.submitCount} / ${row.perRespondentLimit} 次`
    : `${row.submitCount} 次，不限`
}

/** 初始化 */
onMounted(getList)

let activated = false // 首次激活紧跟挂载，不重复加载
/** 填写完成返回时刷新 */
onActivated(async () => {
  if (activated) {
    await getList()
  }
  activated = true
})
</script>

<template>
  <ContentWrap>
    <ElTabs v-model="activeTab" @tab-change="handleTabChange">
      <ElTabPane label="待填" name="todo" />
      <ElTabPane label="已填" name="done" />
    </ElTabs>
    <ElResult v-if="failed" icon="error" title="问卷加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable
        v-loading="loading"
        :data="list"
        row-key="surveyId"
        :empty-text="activeTab === 'todo' ? '没有待填的问卷' : '还没有填写过问卷'"
      >
        <ElTableColumn label="问卷" min-width="260">
          <template #default="{ row }">
            <div class="flex items-center gap-8px">
              <span class="truncate" :title="row.title">{{ row.title }}</span>
              <ElTooltip v-if="row.anonymous" content="问卷管理者不会看到你的身份信息">
                <ElTag type="info" size="small">匿名</ElTag>
              </ElTooltip>
            </div>
          </template>
        </ElTableColumn>
        <ElTableColumn label="截止时间" width="180">
          <template #default="{ row }">
            {{ row.endTime ? formatDateTime(row.endTime) : '长期有效' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="填写次数" width="150">
          <template #default="{ row }">{{ getCountLabel(row) }}</template>
        </ElTableColumn>
        <ElTableColumn
          v-if="activeTab === 'done'"
          label="最后提交"
          prop="lastSubmitTime"
          width="180"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn label="操作" width="180" fixed="right">
          <template #default="{ row }">
            <template v-if="activeTab === 'done'">
              <ElButton
                link
                type="primary"
                :disabled="row.anonymous"
                :title="row.anonymous ? '匿名问卷提交后不能查看答卷' : ''"
                @click="answerRef?.open(row)"
              >
                查看答卷
              </ElButton>
              <ElButton v-if="row.canSubmit" link type="primary" @click="handleFill(row)">
                再填一次
              </ElButton>
            </template>
            <ElButton
              v-else
              link
              type="primary"
              :disabled="!row.canSubmit"
              @click="handleFill(row)"
            >
              {{ row.submitCount > 0 ? '继续填写' : '去填写' }}
            </ElButton>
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
  </ContentWrap>

  <!-- 答卷详情弹窗 -->
  <SurveyPortalAnswerDetail ref="answerRef" />
</template>
