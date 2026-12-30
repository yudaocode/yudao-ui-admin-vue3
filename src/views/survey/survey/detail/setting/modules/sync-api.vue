<!-- 开放数据同步 API：启用、密钥与接入信息 -->
<script lang="ts" setup>
import { updateSurveySyncApiSetting } from '@/api/survey/survey'
import { config } from '@/config/axios/config'
import { useClipboard } from '@/hooks/web/useClipboard'

import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveySyncApi' })

const message = useMessage()
const { copy } = useClipboard()
const { readonly, save, saving, setting, survey } = useSettingContext()

const enabled = computed(() => !!setting.value.syncApi?.enabled)
const apiKey = computed(() => setting.value.syncApi?.apiKey ?? '')
const accessItems = computed(() => [
  { label: '字段定义接口（GET）', value: getSyncUrl('fields') },
  { label: '答卷拉取接口（GET）', value: getSyncUrl('answers', '&pageNo=1&pageSize=50') }
])

/** 获取接口的完整地址；接口与页面同域部署时，基础路径不含域名 */
function getSyncUrl(name: string, query = '') {
  const path = `${config.base_url}/survey/share/sync/${name}`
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
          外部系统可通过 API 密钥分页拉取题目字段与有效答卷（只读；匿名问卷自动隐藏填报人身份）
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
    </template>
  </div>
</template>
