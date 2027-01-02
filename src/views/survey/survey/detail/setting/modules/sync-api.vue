<!-- 开放数据同步 API：启用、密钥与接入信息 -->
<script lang="ts" setup>
import { updateSurveySyncApiSetting } from '@/api/survey/survey'
import { config } from '@/config/axios/config'
import { useClipboard } from '@/hooks/web/useClipboard'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveySyncApi' })

const SYNC_PARAMS = [
  {
    name: 'pageNo、pageSize',
    description: '页码与每页条数'
  },
  {
    name: 'startTime、endTime',
    description: '提交时间范围，格式 yyyy-MM-dd HH:mm:ss，包含两端'
  },
  {
    name: 'updateTimeStart、updateTimeEnd',
    description: '更新时间范围，格式同上；用于增量拉取新提交、导入、修改与作废的答卷'
  },
  {
    name: 'includeInvalid',
    description: '传 true 时同时返回已作废的答卷，默认 false；甄别淘汰与已删除的答卷始终不返回'
  }
] // 答卷拉取接口的参数
const SYNC_FIELDS = [
  {
    name: 'id',
    example: '1024',
    description: '答卷编号，增量拉取时按它新增或覆盖'
  },
  {
    name: 'version',
    example: '3',
    description: '问卷版本号'
  },
  {
    name: 'status',
    example: '1',
    description: '状态：1 有效，2 作废'
  },
  {
    name: 'auditStatus',
    example: '2',
    description: '审核状态：0 无需审核，1 待审核，2 通过，3 不通过'
  },
  {
    name: 'checkInCode',
    example: 'K7M2P9QX',
    description: '签到核销码，没有开启签到核销或匿名问卷时为空'
  },
  {
    name: 'checkInTime',
    example: '1767240000000',
    description: '核销时间，毫秒时间戳；未核销或匿名问卷时为空'
  },
  {
    name: 'endTime',
    example: '1767240000000',
    description: '提交时间，毫秒时间戳'
  },
  {
    name: 'updateTime',
    example: '1767240000000',
    description: '更新时间，毫秒时间戳'
  },
  {
    name: 'answers',
    example: '{"q_1":{"keys":["a"]}}',
    description: '答案，Key 为题目标识'
  },
  {
    name: 'answerTexts',
    example: '{"q_1":"满意"}',
    description: '答案的可读文本'
  }
] // 答卷拉取接口的主要返回字段

const message = useMessage()
const { copy } = useClipboard()
const { readonly, save, saving, setting, survey } = useSettingContext()

const enabled = computed(() => !!setting.value.syncApi?.enabled)
const apiKey = computed(() => setting.value.syncApi?.apiKey ?? '')
const accessItems = computed(() => [
  { label: '字段定义接口（GET）', value: getSyncUrl('fields') },
  { label: '答卷拉取接口（GET）', value: getSyncUrl('answers', '&pageNo=1&pageSize=50') },
  {
    label: '答卷增量拉取示例（GET）',
    value: getSyncUrl(
      'answers',
      '&pageNo=1&pageSize=50&includeInvalid=true&updateTimeStart=2026-01-01 00:00:00'
    )
  }
])

/** 获取接口的完整地址；接口与页面同域部署时，基础路径不含域名 */
function getSyncUrl(name: string, query = '') {
  const path = `${config.base_url}/survey/open/sync/${name}`
  const code = encodeURIComponent(survey.value.code)
  const key = encodeURIComponent(apiKey.value)
  return new URL(`${path}?code=${code}&apiKey=${key}${query}`, window.location.origin).href
}

/** 保存设置 */
async function saveSyncApi(data: { enabled: boolean; resetApiKey?: boolean }) {
  await save(() => updateSurveySyncApiSetting({ surveyId: setting.value.surveyId, ...data }))
}

/** 开启或关闭 */
async function handleStatusChange() {
  if (enabled.value) {
    try {
      await message.confirm('关闭后外部系统将无法继续拉取数据，确定关闭吗？')
    } catch {
      return
    }
  }
  await saveSyncApi({ enabled: !enabled.value })
}

/** 重新生成密钥 */
async function handleResetApiKey() {
  try {
    await message.confirm('重新生成后原密钥立即失效，确定重新生成吗？')
  } catch {
    return
  }
  await saveSyncApi({ enabled: enabled.value, resetApiKey: true })
}

/** 复制内容 */
async function handleCopy(value: string) {
  if (await copy(value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}
</script>

<template>
  <div>
    <div class="flex items-center justify-between gap-16px">
      <div>
        <div class="text-14px font-600">开放数据同步 API</div>
        <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
          外部系统可通过 API
          密钥分页拉取题目字段与答卷，支持按更新时间增量拉取（只读；匿名问卷自动隐藏填报人身份）
        </div>
      </div>
      <ElSwitch
        :model-value="enabled"
        :disabled="readonly || saving"
        @click="!readonly && !saving && handleStatusChange()"
      />
    </div>
    <div v-if="apiKey" class="mt-12px">
      <div class="mb-4px text-13px">API 密钥</div>
      <div class="flex items-center gap-12px">
        <ElInput
          :model-value="apiKey"
          readonly
          show-password
          autocomplete="new-password"
          class="!flex-1"
        >
          <template #append>
            <ElButton @click="handleCopy(apiKey)">复制</ElButton>
          </template>
        </ElInput>
        <ElButton link type="primary" :disabled="readonly || saving" @click="handleResetApiKey">
          重新生成密钥
        </ElButton>
      </div>
    </div>
    <template v-if="enabled">
      <div v-for="item in accessItems" :key="item.label" class="mt-12px">
        <div class="mb-4px text-13px">{{ item.label }}</div>
        <ElInput :model-value="item.value" readonly>
          <template #append>
            <ElButton @click="handleCopy(item.value)">复制</ElButton>
          </template>
        </ElInput>
      </div>
      <div class="mt-12px">
        <div class="mb-4px text-13px">答卷拉取参数</div>
        <ElTable :data="SYNC_PARAMS" size="small" border>
          <ElTableColumn label="参数" prop="name" width="230" />
          <ElTableColumn label="说明" prop="description" min-width="260" />
        </ElTable>
      </div>
      <div class="mt-12px">
        <div class="mb-4px text-13px">答卷返回字段</div>
        <ElTable :data="SYNC_FIELDS" size="small" border>
          <ElTableColumn label="字段" prop="name" width="120" />
          <ElTableColumn label="示例" prop="example" width="200" />
          <ElTableColumn label="说明" prop="description" min-width="220" />
        </ElTable>
        <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
          匿名问卷的 endTime、updateTime 只精确到天，时间条件也按天取整
        </div>
      </div>
    </template>
  </div>
</template>
