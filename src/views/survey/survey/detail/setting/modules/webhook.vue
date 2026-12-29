<!-- Webhook：订阅列表、测试、密钥展示与投递日志 -->
<script lang="ts" setup>
import type { SurveySettingWebhookSaveVO, SurveySettingWebhookVO } from '@/api/survey/survey'
import type { SurveyWebhookTestReqVO } from '@/api/survey/webhook-log'

import { updateSurveyWebhooksSetting } from '@/api/survey/survey'
import { testSurveyWebhook } from '@/api/survey/webhook-log'
import { useClipboard } from '@/hooks/web/useClipboard'
import { DICT_TYPE, SurveyWebhookEventEnum } from '@/utils/constants'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveyWebhookForm from './webhook-form.vue'
import SurveyWebhookLogDrawer from './webhook-log.vue'

defineOptions({ name: 'SurveySettingWebhook' })

const MAX_WEBHOOKS = 5
const EVENT_LABELS: Record<number, string> = {
  [SurveyWebhookEventEnum.ANSWER_SUBMIT]: '答卷提交',
  [SurveyWebhookEventEnum.ANSWER_STATUS_CHANGE]: '答卷作废或恢复'
}

const message = useMessage()
const { copy } = useClipboard()
const { readonly, save, saving, setting, writable } = useSettingContext()

const testingId = ref<string>()
const secrets = ref<{ name: string; secret: string }[]>([]) // 本次保存生成的密钥，关闭弹窗后清空
const secretVisible = ref(false)
const formRef = ref<InstanceType<typeof SurveyWebhookForm>>()
const logRef = ref<InstanceType<typeof SurveyWebhookLogDrawer>>()
const list = computed(() => setting.value.webhooks ?? [])

/** 转为保存项，地址与密钥缺省表示不修改 */
function toSaveItem({
  enabled,
  events,
  id,
  name,
  preset
}: SurveySettingWebhookVO): SurveySettingWebhookSaveVO {
  return {
    id,
    name,
    preset,
    enabled,
    events
  }
}

/** 保存全部订阅，新生成的密钥只在此时展示 */
async function saveList(webhooks: SurveySettingWebhookSaveVO[]) {
  let created: { id: string; secret: string }[] = []
  try {
    await save(async () => {
      const data = await updateSurveyWebhooksSetting({
        surveyId: setting.value.surveyId,
        webhooks
      })
      created = data.secrets ?? []
    })
  } finally {
    // 保存成功但刷新失败时也要展示，密钥无法再次获取
    secrets.value = created.map(({ id, secret }) => ({
      name: list.value.find((item) => item.id === id)?.name ?? id,
      secret
    }))
    secretVisible.value = secrets.value.length > 0
  }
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
    await testWebhook({ webhookId: row.id, preset: row.preset })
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
    description="收到或审核答卷时，推送到业务系统或企业微信、钉钉、飞书群。保存后立即生效"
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
    <ElTable v-else :data="list" row-key="id" empty-text="还没有订阅">
      <ElTableColumn label="名称" prop="name" min-width="130" show-overflow-tooltip />
      <ElTableColumn label="渠道" width="130">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.SURVEY_WEBHOOK_PRESET" :value="row.preset" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="推送地址" min-width="220" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.urlMask }}
          <div v-if="row.secretTail" class="text-12px text-[var(--el-text-color-secondary)]">
            密钥尾号 {{ row.secretTail }}
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn label="事件" min-width="170">
        <template #default="{ row }">
          {{ row.events.map((item: number) => EVENT_LABELS[item] ?? item).join('、') }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="启用" width="80">
        <template #default="{ row }">
          <ElSwitch
            :model-value="row.enabled"
            :disabled="readonly"
            @click="!readonly && handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="200" fixed="right">
        <template #default="{ row }">
          <ElButton link type="primary" @click="logRef?.open(row.id)">日志</ElButton>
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
  </SurveySettingPanel>

  <!-- 弹窗与抽屉 -->
  <SurveyWebhookForm ref="formRef" :save-item="saveItem" :test-webhook="testWebhook" />
  <SurveyWebhookLogDrawer ref="logRef" :webhooks="list" />
  <Dialog v-model="secretVisible" title="保存签名密钥" width="560" @closed="secrets = []">
    <ElAlert
      type="warning"
      show-icon
      :closable="false"
      title="密钥只显示这一次，请立即复制并妥善保管"
      class="!mb-12px"
    />
    <div v-for="item in secrets" :key="item.secret" class="mb-10px">
      <div class="mb-4px text-13px">{{ item.name }}</div>
      <ElInput :model-value="item.secret" readonly>
        <template #append>
          <ElButton @click="handleCopySecret(item.secret)">复制</ElButton>
        </template>
      </ElInput>
    </div>
    <template #footer>
      <ElButton type="primary" @click="secretVisible = false">已保存密钥</ElButton>
    </template>
  </Dialog>
</template>
