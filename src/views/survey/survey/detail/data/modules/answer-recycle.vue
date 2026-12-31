<!-- 答卷回收站：查看已删除的答卷，恢复或彻底删除 -->
<script lang="ts" setup>
import type {
  SurveyAnswerBatchRespVO,
  SurveyAnswerRecyclePageReqVO,
  SurveyAnswerRecycleRespVO
} from '@/api/survey/answer'

import {
  getSurveyAnswerRecyclePage,
  purgeSurveyAnswer,
  purgeSurveyAnswerList,
  restoreSurveyAnswer,
  restoreSurveyAnswerList
} from '@/api/survey/answer'
import { toPlainText } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { DEFAULT_TIME_RANGE, defaultShortcuts, formatDate, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { readKey } from '@/views/survey/components/schema'
import { formatAnswer, formatStatNumber } from '@/views/survey/utils'

import { useDataContext } from '../use-data-context'
import DataAnswerCell from './answer-cell.vue'

defineOptions({ name: 'SurveyDataAnswerRecycle' })
const emit = defineEmits<{
  success: []
}>()

const MAX_BATCH = 100 // 单次最多处理的答卷数

const message = useMessage()
const { getChannelName, getSchema, loadSchemas, resolveArea, surveyId } = useDataContext()

const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyAnswerRecycleRespVO[]>([])
const selection = ref<SurveyAnswerRecycleRespVO[]>([])
const queryParams = reactive<SurveyAnswerRecyclePageReqVO>({
  pageNo: 1,
  pageSize: 20,
  surveyId: surveyId.value,
  status: undefined,
  endTime: undefined
})
const tableRef = ref<{ clearSelection: () => void }>()
const resultVisible = ref(false)
const failures = ref<SurveyAnswerBatchRespVO['failures']>([]) // 批量处理的失败明细

/** 刷新列表 */
async function getList() {
  loading.value = true
  failed.value = false
  try {
    const data = await getSurveyAnswerRecyclePage(queryParams)
    // 当前页的答卷全部恢复或删除后，回到最后一页
    const lastPage = Math.max(Math.ceil(data.total / queryParams.pageSize!), 1)
    if (queryParams.pageNo! > lastPage) {
      queryParams.pageNo = lastPage
      return await getList()
    }
    await loadSchemas(data.list.map((item) => item.version))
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
  clearSelection()
  return getList()
}

/** 重置按钮操作 */
function resetQuery() {
  queryParams.status = undefined
  queryParams.endTime = undefined
  return handleQuery()
}

/** 清空选中 */
function clearSelection() {
  selection.value = []
  tableRef.value?.clearSelection()
}

/** 获取已作答的题目，按答卷所属版本 */
function getAnswerItems(row: SurveyAnswerRecycleRespVO) {
  return (getSchema(row.version)?.questions ?? []).flatMap((question) => {
    const value = readKey(row.answers, question.key)
    const text = formatAnswer(question, value, { resolveArea })
    return text ? [{ question, value, text, title: toPlainText(question.title) }] : []
  })
}

/** 执行恢复或彻底删除，完成后刷新列表与概览 */
async function handleAction(action: () => Promise<unknown>) {
  loading.value = true
  try {
    await action()
  } finally {
    loading.value = false
    // 批量处理超时时，部分答卷可能已经处理，同样需要刷新
    clearSelection()
    emit('success')
    await getList()
  }
}

/** 展示批量处理的结果 */
function showResult(data: SurveyAnswerBatchRespVO, actionName: string) {
  if (data.failures.length === 0) {
    message.success(`${actionName}成功，共 ${data.success} 份`)
    return
  }
  message.warning(`${actionName}成功 ${data.success} 份，失败 ${data.failures.length} 份`)
  failures.value = data.failures
  resultVisible.value = true
}

/** 检查选中的数量 */
function checkSelection() {
  if (selection.value.length > MAX_BATCH) {
    message.warning(`单次最多处理 ${MAX_BATCH} 份答卷`)
    return false
  }
  return true
}

/** 恢复答卷 */
async function handleRestore(row: SurveyAnswerRecycleRespVO) {
  try {
    await message.confirm('有效答卷恢复后重新计入统计，并占用名额与填写次数，确定恢复吗？')
  } catch {
    return
  }
  await handleAction(async () => {
    await restoreSurveyAnswer(row.id)
    message.success('恢复成功')
  })
}

/** 批量恢复答卷 */
async function handleRestoreBatch() {
  if (!checkSelection()) {
    return
  }
  const ids = selection.value.map((item) => item.id)
  try {
    await message.confirm(
      `有效答卷恢复后重新计入统计，并占用名额与填写次数，确定恢复选中的 ${ids.length} 份答卷吗？`
    )
  } catch {
    return
  }
  await handleAction(async () => showResult(await restoreSurveyAnswerList(ids), '恢复'))
}

/** 彻底删除答卷 */
async function handlePurge(row: SurveyAnswerRecycleRespVO) {
  try {
    await message.delConfirm('彻底删除后，答卷内容与推送记录不能找回，确定彻底删除吗？')
  } catch {
    return
  }
  await handleAction(async () => {
    await purgeSurveyAnswer(row.id)
    message.success('删除成功')
  })
}

/** 批量彻底删除答卷 */
async function handlePurgeBatch() {
  if (!checkSelection()) {
    return
  }
  const ids = selection.value.map((item) => item.id)
  try {
    await message.delConfirm(
      `彻底删除后，答卷内容与推送记录不能找回，确定彻底删除选中的 ${ids.length} 份答卷吗？`
    )
  } catch {
    return
  }
  await handleAction(async () => showResult(await purgeSurveyAnswerList(ids), '彻底删除'))
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <div class="p-16px">
    <!-- 筛选 -->
    <ElForm :inline="true" class="-mb-6px">
      <ElFormItem label="状态">
        <ElSelect v-model="queryParams.status" clearable placeholder="全部状态" class="!w-140px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SURVEY_ANSWER_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="提交时间">
        <ElDatePicker
          v-model="queryParams.endTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="DEFAULT_TIME_RANGE"
          :shortcuts="defaultShortcuts"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</ElButton>
        <ElButton @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" />重置</ElButton>
      </ElFormItem>
    </ElForm>

    <!-- 操作 -->
    <div class="mb-12px flex flex-wrap items-center gap-8px">
      <ElButton :disabled="selection.length === 0 || loading" @click="handleRestoreBatch">
        批量恢复
      </ElButton>
      <ElButton
        class="!ml-0"
        type="danger"
        plain
        :disabled="selection.length === 0 || loading"
        @click="handlePurgeBatch"
      >
        批量彻底删除
      </ElButton>
      <span v-if="selection.length" class="text-13px text-[var(--el-text-color-secondary)]">
        已选 {{ selection.length }} 份
        <ElButton link type="primary" @click="clearSelection">清空</ElButton>
      </span>
    </div>

    <!-- 列表 -->
    <ElResult v-if="failed" icon="error" title="回收站加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable
        ref="tableRef"
        v-loading="loading"
        :data="list"
        row-key="id"
        empty-text="回收站是空的"
        @selection-change="(rows) => (selection = rows)"
      >
        <ElTableColumn type="selection" width="44" fixed="left" reserve-selection />
        <ElTableColumn type="expand" width="40" fixed="left">
          <template #default="{ row }">
            <ElDescriptions :column="1" border :label-width="240" class="px-16px py-8px">
              <ElDescriptionsItem
                v-for="item in getAnswerItems(row)"
                :key="item.question.key"
                :label="item.title"
              >
                <DataAnswerCell :question="item.question" :value="item.value" :text="item.text" />
              </ElDescriptionsItem>
            </ElDescriptions>
          </template>
        </ElTableColumn>
        <ElTableColumn label="编号" width="100">
          <!-- 数据库编号反映提交先后，匿名答卷只展示当前页的序号 -->
          <template #default="{ row, $index }">
            {{ row.anonymous ? `#${$index + 1}` : row.id }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="提交时间" width="170">
          <template #default="{ row }">
            {{ row.anonymous ? formatDate(row.endTime) : formatDateTime(row.endTime) }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="提交人" min-width="110" show-overflow-tooltip>
          <template #default="{ row }">
            <span v-if="row.anonymous" class="text-[var(--el-text-color-secondary)]">匿名</span>
            <template v-else>{{ row.userName }}</template>
          </template>
        </ElTableColumn>
        <ElTableColumn label="部门" prop="deptName" min-width="120" show-overflow-tooltip />
        <ElTableColumn label="渠道" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">{{ getChannelName(row.channelCode) }}</template>
        </ElTableColumn>
        <ElTableColumn label="状态" width="90">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.SURVEY_ANSWER_STATUS" :value="row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="测评得分" width="130" show-overflow-tooltip>
          <template #default="{ row }">
            {{ formatStatNumber(row.totalScore) }} {{ row.levelName }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="处理备注" prop="reviewRemark" min-width="140" show-overflow-tooltip />
        <ElTableColumn label="删除时间" width="170">
          <template #default="{ row }">{{ formatDateTime(row.deleteTime) }}</template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="150" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" :disabled="loading" @click="handleRestore(row)">
              恢复
            </ElButton>
            <ElButton link type="danger" :disabled="loading" @click="handlePurge(row)">
              彻底删除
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

    <!-- 失败明细 -->
    <Dialog v-model="resultVisible" title="处理失败的答卷" width="600">
      <ElTable :data="failures" max-height="320">
        <ElTableColumn label="答卷编号" prop="id" width="140" />
        <ElTableColumn label="失败原因" prop="message" min-width="240" />
      </ElTable>
      <template #footer>
        <ElButton type="primary" @click="resultVisible = false">知道了</ElButton>
      </template>
    </Dialog>
  </div>
</template>
