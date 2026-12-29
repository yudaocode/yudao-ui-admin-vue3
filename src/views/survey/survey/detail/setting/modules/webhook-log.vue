<!-- Webhook 投递日志：查询、详情与重发 -->
<script lang="ts" setup>
import type { SurveySettingWebhookVO } from '@/api/survey/survey'
import type { SurveyWebhookLogRespVO } from '@/api/survey/webhook-log'

import {
  getSurveyWebhookLog,
  getSurveyWebhookLogPage,
  resendSurveyWebhookLog
} from '@/api/survey/webhook-log'
import { DICT_TYPE, SurveyWebhookEventEnum, SurveyWebhookLogStatusEnum } from '@/utils/constants'
import { dateTimeColumnFormatter, formatDateTime } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyWebhookLogDrawer' })
const props = defineProps<{
  webhooks: SurveySettingWebhookVO[]
}>()

const message = useMessage()
const { readonly, setting } = useSettingContext()

const drawerVisible = ref(false)
const loading = ref(false)
const failed = ref(false)
const total = ref(0)
const list = ref<SurveyWebhookLogRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  webhookId: undefined as string | undefined,
  status: undefined as number | undefined
})
const detailVisible = ref(false)
const detail = ref<SurveyWebhookLogRespVO>()

/** 查询列表 */
async function getList() {
  loading.value = true
  failed.value = false
  try {
    const data = await getSurveyWebhookLogPage({
      ...queryParams,
      surveyId: setting.value.surveyId
    })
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

/** 打开抽屉 */
function open(webhookId?: string) {
  queryParams.webhookId = webhookId
  queryParams.status = undefined
  list.value = []
  total.value = 0
  drawerVisible.value = true
  return handleQuery()
}

/** 获取订阅 */
function getWebhook(id: string) {
  return props.webhooks.find((item) => item.id === id)
}

/** 不能重发的原因，为空表示可以重发；待发送、发送中的由补偿任务处理 */
function getResendDisabledReason(row: SurveyWebhookLogRespVO) {
  if (!getWebhook(row.webhookId)) {
    return '订阅已删除，不能重发'
  }
  if (row.status === SurveyWebhookLogStatusEnum.SUCCESS) {
    return '已推送成功'
  }
  return row.status === SurveyWebhookLogStatusEnum.FAILED ? '' : '正在推送，请稍后刷新'
}

/** 查看详情 */
async function handleDetail(row: SurveyWebhookLogRespVO) {
  loading.value = true
  try {
    detail.value = await getSurveyWebhookLog(row.id)
    detailVisible.value = true
  } finally {
    loading.value = false
  }
}

/** 重发 */
async function handleResend(row: SurveyWebhookLogRespVO) {
  try {
    await message.confirm('将按当前的地址和密钥重新推送原内容，确定重发吗？')
  } catch {
    return
  }
  loading.value = true
  try {
    await resendSurveyWebhookLog(row.id)
    message.success('已提交重发，请稍后刷新查看结果')
  } finally {
    await getList()
  }
}

/** 格式化载荷，非 JSON 原样展示 */
function formatPayload(value?: string | null) {
  if (!value) {
    return '无'
  }
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}

/** 供父组件打开抽屉 */
defineExpose({ open })
</script>

<template>
  <ElDrawer v-model="drawerVisible" title="投递日志" size="960px">
    <ElForm :inline="true" class="-mb-15px">
      <ElFormItem label="订阅">
        <ElSelect
          v-model="queryParams.webhookId"
          clearable
          placeholder="全部订阅"
          class="!w-200px"
          @change="handleQuery"
        >
          <ElOption v-for="item in webhooks" :key="item.id" :label="item.name" :value="item.id" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态">
        <ElSelect
          v-model="queryParams.status"
          clearable
          placeholder="全部状态"
          class="!w-160px"
          @change="handleQuery"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SURVEY_WEBHOOK_LOG_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="getList"><Icon icon="ep:refresh" class="mr-5px" />刷新</ElButton>
      </ElFormItem>
    </ElForm>
    <ElResult v-if="failed" icon="error" title="投递日志加载失败">
      <template #extra><ElButton @click="getList">重试</ElButton></template>
    </ElResult>
    <template v-else>
      <ElTable v-loading="loading" :data="list" empty-text="还没有投递记录">
        <ElTableColumn label="订阅" min-width="120" show-overflow-tooltip>
          <template #default="{ row }">
            {{ getWebhook(row.webhookId)?.name ?? '已删除的订阅' }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="事件" width="130">
          <template #default="{ row }">
            {{
              row.eventType === SurveyWebhookEventEnum.ANSWER_SUBMIT ? '答卷提交' : '答卷作废或恢复'
            }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="状态" width="100">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.SURVEY_WEBHOOK_LOG_STATUS" :value="row.status" />
          </template>
        </ElTableColumn>
        <ElTableColumn label="HTTP" prop="httpStatus" width="80" />
        <ElTableColumn label="次数" prop="sendCount" width="70" />
        <ElTableColumn
          label="创建时间"
          prop="createTime"
          width="170"
          :formatter="dateTimeColumnFormatter"
        />
        <ElTableColumn label="操作" width="120" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="handleDetail(row)">详情</ElButton>
            <ElButton
              v-if="!readonly"
              link
              type="primary"
              :disabled="!!getResendDisabledReason(row)"
              :title="getResendDisabledReason(row)"
              @click="handleResend(row)"
            >
              重发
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
  </ElDrawer>

  <!-- 详情 -->
  <Dialog v-model="detailVisible" title="投递详情" width="760">
    <ElDescriptions v-if="detail" :column="2" border>
      <ElDescriptionsItem label="投递编号">{{ detail.id }}</ElDescriptionsItem>
      <ElDescriptionsItem label="答卷编号">{{ detail.answerId }}</ElDescriptionsItem>
      <ElDescriptionsItem label="状态">
        <DictTag :type="DICT_TYPE.SURVEY_WEBHOOK_LOG_STATUS" :value="detail.status" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="HTTP 状态码">{{ detail.httpStatus }}</ElDescriptionsItem>
      <ElDescriptionsItem label="最后发送">
        {{ formatDateTime(detail.lastSendTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="下次重试">
        {{ formatDateTime(detail.nextRetryTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="推送地址" :span="2">{{ detail.requestUrl }}</ElDescriptionsItem>
      <ElDescriptionsItem v-if="detail.errorMessage" label="错误信息" :span="2">
        {{ detail.errorMessage }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="推送内容" :span="2">
        <pre class="log-content">{{ formatPayload(detail.requestBody) }}</pre>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="响应内容" :span="2">
        <pre class="log-content">{{ formatPayload(detail.responseBody) }}</pre>
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>

<style lang="scss" scoped>
.log-content {
  max-height: 240px;
  margin: 0;
  overflow: auto;
  font-size: 12px;
  word-break: break-all;
  white-space: pre-wrap;
}
</style>
