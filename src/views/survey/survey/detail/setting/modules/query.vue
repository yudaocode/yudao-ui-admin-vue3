<!-- 公开查询：配置外部人员按条件查询答卷的页面 -->
<script lang="ts" setup>
import type { SurveySettingShareQuerySaveVO, SurveySettingShareQueryVO } from '@/api/survey/survey'

import { updateSurveyShareQueriesSetting } from '@/api/survey/survey'
import { useClipboard } from '@/hooks/web/useClipboard'
import { formatDateTime } from '@/utils/date'
import { getSurveyQueryTemplateUrl, getSurveyQueryUrl } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveyShareQueryForm from './query-form.vue'

defineOptions({ name: 'SurveySettingShareQuery' })

const MAX_QUERIES = 10

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { questions, readonly, save, setting, writable } = useSettingContext()

const formRef = ref<InstanceType<typeof SurveyShareQueryForm>>()
const list = computed(() => setting.value.shareQueries ?? [])
const editable = computed(() => !readonly.value && !setting.value.anonymous)

/** 能否切换启用状态，匿名问卷只能停用 */
function isStatusEditable(row: SurveySettingShareQueryVO) {
  return editable.value || (!readonly.value && row.enabled)
}

/** 转为保存项，密码缺省表示不修改 */
function toSaveItem(row: SurveySettingShareQueryVO): SurveySettingShareQuerySaveVO {
  const { hasPassword: _hasPassword, ...data } = row
  return data
}

/** 保存全部查询页 */
async function saveList(shareQueries: SurveySettingShareQuerySaveVO[]) {
  await save(() =>
    updateSurveyShareQueriesSetting({
      surveyId: setting.value.surveyId,
      shareQueries
    })
  )
}

/** 新增或修改查询页 */
async function saveItem(data: SurveySettingShareQuerySaveVO) {
  const items = list.value.map(toSaveItem)
  const index = items.findIndex((item) => item.queryCode === data.queryCode)
  if (index === -1) {
    items.push(data)
  } else {
    items[index] = data
  }
  await saveList(items)
}

/** 启用或停用 */
async function handleStatusChange(row: SurveySettingShareQueryVO) {
  const text = row.enabled ? '停用' : '启用'
  try {
    await message.confirm(`确定${text}查询页「${row.name}」吗？`)
  } catch {
    return
  }
  await saveItem({ ...toSaveItem(row), enabled: !row.enabled })
}

/** 删除查询页 */
async function handleDelete(row: SurveySettingShareQueryVO) {
  try {
    await message.delConfirm(`删除后查询链接立即失效，确定删除「${row.name}」吗？`)
  } catch {
    return
  }
  await saveList(list.value.filter((item) => item.queryCode !== row.queryCode).map(toSaveItem))
}

/** 复制查询链接 */
async function handleCopy(row: SurveySettingShareQueryVO) {
  if (await copy(getSurveyQueryUrl(router, row.queryCode))) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 复制带参查询链接；密码只放占位文字，不带出真实密码 */
async function handleCopyTemplate(row: SurveySettingShareQueryVO) {
  const url = getSurveyQueryTemplateUrl(
    router,
    row.queryCode,
    row.conditionKeys,
    row.hasPassword ?? false
  )
  if (await copy(url)) {
    message.success('已复制带参查询链接，替换参数值即可直达结果')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 获取条件题名称 */
function getConditionLabel(row: SurveySettingShareQueryVO) {
  return row.conditionKeys
    .map((key) => questions.value.find((item) => item.key === key)?.label ?? key)
    .join('、')
}

/** 获取有效期 */
function getPeriodLabel(row: SurveySettingShareQueryVO) {
  if (!row.startTime && !row.endTime) {
    return '长期有效'
  }
  const start = row.startTime ? formatDateTime(row.startTime) : '不限'
  const end = row.endTime ? formatDateTime(row.endTime) : '不限'
  return `${start} 至 ${end}`
}
</script>

<template>
  <SurveySettingPanel
    title="公开查询"
    description="外部人员输入条件后查询自己的答卷，可按题控制展示和修改。保存后立即生效"
  >
    <template #extra>
      <ElButton
        v-if="!readonly"
        type="primary"
        :disabled="!editable || list.length >= MAX_QUERIES"
        :title="list.length >= MAX_QUERIES ? `最多 ${MAX_QUERIES} 个查询页` : ''"
        @click="formRef?.open()"
      >
        新增查询页
      </ElButton>
    </template>
    <ElResult
      v-if="!writable"
      icon="warning"
      title="没有访问权限"
      sub-title="公开查询会对外展示答卷，需要读写权限"
    />
    <template v-else>
      <ElAlert
        v-if="setting.anonymous"
        type="warning"
        show-icon
        :closable="false"
        title="匿名问卷不支持公开查询，避免通过查询条件识别填写者。已有查询页只能停用或删除"
        class="!mb-12px"
      />
      <ElTable :data="list" row-key="queryCode" empty-text="还没有查询页">
        <ElTableColumn label="名称" min-width="150" show-overflow-tooltip>
          <template #default="{ row }">
            {{ row.name }}
            <ElTag v-if="row.hasPassword" size="small" type="info" class="ml-4px">密码</ElTag>
          </template>
        </ElTableColumn>
        <ElTableColumn label="查询条件" min-width="200" show-overflow-tooltip>
          <template #default="{ row }">{{ getConditionLabel(row) }}</template>
        </ElTableColumn>
        <ElTableColumn label="有效期" min-width="190">
          <template #default="{ row }">{{ getPeriodLabel(row) }}</template>
        </ElTableColumn>
        <ElTableColumn label="允许修改" width="90">
          <template #default="{ row }">{{ row.allowUpdate ? '是' : '否' }}</template>
        </ElTableColumn>
        <ElTableColumn label="启用" width="80">
          <template #default="{ row }">
            <ElSwitch
              :model-value="row.enabled"
              :disabled="!isStatusEditable(row)"
              @click="isStatusEditable(row) && handleStatusChange(row)"
            />
          </template>
        </ElTableColumn>
        <ElTableColumn label="操作" width="260" fixed="right">
          <template #default="{ row }">
            <ElButton link type="primary" @click="handleCopy(row)">复制链接</ElButton>
            <ElButton link type="primary" @click="handleCopyTemplate(row)">带参链接</ElButton>
            <template v-if="!readonly">
              <ElButton link type="primary" :disabled="!editable" @click="formRef?.open(row)">
                编辑
              </ElButton>
              <ElButton link type="danger" @click="handleDelete(row)">删除</ElButton>
            </template>
          </template>
        </ElTableColumn>
      </ElTable>
    </template>
  </SurveySettingPanel>

  <!-- 弹窗 -->
  <SurveyShareQueryForm ref="formRef" :save-item="saveItem" />
</template>
