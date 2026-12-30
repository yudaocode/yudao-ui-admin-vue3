<!-- Webhook：订阅列表、测试与投递日志 -->
<script lang="ts" setup>
import type { SurveySettingWebhookSaveVO, SurveySettingWebhookVO } from '@/api/survey/survey'
import type { SurveyWebhookTestReqVO } from '@/api/survey/webhook-log'

import { updateSurveyWebhooksSetting } from '@/api/survey/survey'
import { testSurveyWebhook } from '@/api/survey/webhook-log'
import { useClipboard } from '@/hooks/web/useClipboard'
import { DICT_TYPE, SurveyWebhookEventOptions, SurveyWebhookPresetEnum } from '@/utils/constants'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveySyncApi from './sync-api.vue'
import SurveyWebhookForm from './webhook-form.vue'
import SurveyWebhookLogDrawer from './webhook-log.vue'

defineOptions({ name: 'SurveySettingWebhook' })

const MAX_WEBHOOKS = 5
const EVENT_LABELS: Record<number, string> = Object.fromEntries(
  SurveyWebhookEventOptions.map((item) => [item.value, item.label])
)

const message = useMessage()
const { copy } = useClipboard()
const { readonly, save, saving, setting, writable } = useSettingContext()

const testingId = ref<string>()
const formRef = ref<InstanceType<typeof SurveyWebhookForm>>()
const logRef = ref<InstanceType<typeof SurveyWebhookLogDrawer>>()
const list = computed(() => setting.value.webhooks ?? [])

/** 转为保存项 */
function toSaveItem({
  enabled,
  events,
  id,
  method,
  name,
  preset,
  secret,
  url
}: SurveySettingWebhookVO): SurveySettingWebhookSaveVO {
  return {
    id,
    name,
    preset,
    enabled,
    events,
    method,
    url,
    secret: secret ?? undefined
  }
}

/** 保存全部订阅 */
async function saveList(webhooks: SurveySettingWebhookSaveVO[]) {
  await save(() => updateSurveyWebhooksSetting({ surveyId: setting.value.surveyId, webhooks }))
}

/** 新增或修改订阅 */
async function saveItem(data: SurveySettingWebhookSaveVO) {
  const items = list.value.map(toSaveItem)
  const index = items.findIndex((item) => item.id === data.id)
  if (index === -1) {
    items.push(data)
  } else {
    items[index] = data
  }
  await saveList(items)
}

/** 启用或停用 */
async function handleStatusChange(row: SurveySettingWebhookVO) {
  const text = row.enabled ? '停用' : '启用'
  try {
    await message.confirm(`确定${text}「${row.name}」吗？`)
  } catch {
    return
  }
  await saveItem({ ...toSaveItem(row), enabled: !row.enabled })
}

/** 删除订阅 */
async function handleDelete(row: SurveySettingWebhookVO) {
  try {
    await message.delConfirm(`删除后不再推送，未成功的投递也不能重发，确定删除「${row.name}」吗？`)
  } catch {
    return
  }
  await saveList(list.value.filter((item) => item.id !== row.id).map(toSaveItem))
}

/** 发送测试消息，返回平台的真实结果 */
async function testWebhook(data: Omit<SurveyWebhookTestReqVO, 'surveyId'>) {
  const result = await testSurveyWebhook({ ...data, surveyId: setting.value.surveyId })
  const status = result.httpStatus ? `HTTP ${result.httpStatus}，` : ''
  if (result.success) {
    message.success(`测试成功（${status}${result.costMs} 毫秒）`)
  } else {
    message.error(`测试失败：${status}${result.message}`)
  }
}

/** 测试已保存的订阅 */
async function handleTest(row: SurveySettingWebhookVO) {
  testingId.value = row.id
  try {
    await testWebhook({ webhookId: row.id, preset: row.preset, method: row.method })
  } finally {
    testingId.value = undefined
  }
}

/** 复制密钥 */
async function handleCopySecret(secret: string) {
  if (await copy(secret)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <SurveySettingPanel
    title="Webhook"
    description="答卷提交、修改、删除或审核时，推送到业务系统或企业微信、钉钉、飞书群。保存后立即生效"
  >
    <template #extra>
      <template v-if="writable">
        <ElButton @click="logRef?.open()">投递日志</ElButton>
        <ElButton
          v-if="!readonly"
          type="primary"
          :disabled="list.length >= MAX_WEBHOOKS"
          :title="list.length >= MAX_WEBHOOKS ? `最多 ${MAX_WEBHOOKS} 个订阅` : ''"
          @click="formRef?.open()"
        >
          新增订阅
        </ElButton>
      </template>
    </template>
    <ElResult
      v-if="!writable"
      icon="warning"
      title="没有访问权限"
      sub-title="Webhook 会把答卷推送到外部系统，需要读写权限"
    />
    <template v-else>
      <ElTable :data="list" row-key="id" empty-text="还没有订阅">
        <ElTableColumn label="名称" prop="name" min-width="110" show-overflow-tooltip />
        <ElTableColumn label="渠道" width="160">
          <template #default="{ row }">
            <DictTag :type="DICT_TYPE.SURVEY_WEBHOOK_PRESET" :value="row.preset" />
            <ElTag
              v-if="row.preset === SurveyWebhookPresetEnum.GENERIC"
              size="small"
              type="info"
              class="ml-6px"
            >
              {{ row.method || 'POST' }}
            </ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="推送地址" min-width="160" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.url }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="事件" min-width="150">
          <template #default="{ row }">
            {{ row.events.map((item: number) => EVENT_LABELS[item] ?? item).join('、') }}
          </template>
        </ElTableColumn>
        <ElTableColumn label="启用" width="68">
          <template #default="{ row }">
            <ElSwitch
              :model-value="row.enabled"
              :disabled="readonly"
              @click="!readonly && handleStatusChange(row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="270" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="logRef?.open(row.id)">日志</ElButton>
            <ElButton
              v-if="row.preset === SurveyWebhookPresetEnum.GENERIC && row.secret"
              link
              type="primary"
              @click="handleCopySecret(row.secret)"
            >
              复制密钥
            </ElButton>
            <template v-if="!readonly">
              <ElButton
                link
                type="primary"
                :loading="testingId === row.id"
                :disabled="!!testingId || saving"
                @click="handleTest(row)"
              >
                测试
              </ElButton>
              <ElButton link type="primary" @click="formRef?.open(row)">编辑</ElButton>
              <ElButton link type="danger" @click="handleDelete(row)">删除</ElButton>
            </template>
          </template>
        </ElTableColumn>
      </ElTable>
      <ElDivider />
      <SurveySyncApi />
    </template>
  </SurveySettingPanel>

  <!-- 弹窗与抽屉 -->
  <SurveyWebhookForm ref="formRef" :save-item="saveItem" :test-webhook="testWebhook" />
  <SurveyWebhookLogDrawer ref="logRef" :webhooks="list" />
</template>
