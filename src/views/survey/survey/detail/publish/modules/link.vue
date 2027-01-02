<!-- 链接与渠道：填报链接、二维码与渠道管理 -->
<script lang="ts" setup>
import type { SurveySettingChannelVO } from '@/api/survey/survey'

import { getSurveySetting, updateSurveyChannelsSetting } from '@/api/survey/survey'
import { useClipboard } from '@/hooks/web/useClipboard'
import { DICT_TYPE, SurveyAccessModeEnum, SurveyShareParamEnum } from '@/utils/constants'
import { downloadFileFromUrl } from '@/utils/download'
import { getSurveyFillUrl, getSurveyShareUrl } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import SurveyChannelForm from './channel-form.vue'

defineOptions({ name: 'SurveyPublishLink' })

const MAX_CHANNELS = 50

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { survey, readonly, save, saving, setting } = useSettingContext()

const formRef = ref<InstanceType<typeof SurveyChannelForm>>()
const qrcodeVisible = ref(false)
const qrcodeImage = ref('')
const current = ref<{ name: string; url: string }>()
const published = computed(() => !!survey.value.version)
const internal = computed(() => setting.value.accessMode === SurveyAccessModeEnum.PRIVATE)
const channels = computed(() => setting.value.channels)
const mainUrl = computed(() =>
  internal.value
    ? getSurveyFillUrl(router, survey.value.id)
    : getSurveyShareUrl(router, survey.value.code)
)
const prefillExample = computed(
  () => `${mainUrl.value.includes('?') ? '&' : '?'}题目Key=值&题目Key=值`
) // 预填参数的写法，链接没有参数时以 ? 开头

/** 获取渠道链接 */
function getChannelUrl(code: string) {
  return getSurveyShareUrl(router, survey.value.code, { [SurveyShareParamEnum.CHANNEL]: code })
}

/** 复制链接 */
async function handleCopy(url: string) {
  if (await copy(url)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 查看二维码 */
function handleQrcode(name: string, url: string) {
  qrcodeImage.value = ''
  current.value = { name, url }
  qrcodeVisible.value = true
}

/** 下载二维码 */
async function handleDownload() {
  await downloadFileFromUrl({
    source: qrcodeImage.value,
    fileName: `${survey.value.title}-${current.value?.name}.png`
  })
}

/** 在最新的渠道列表上修改后保存，避免覆盖他人新增的渠道 */
async function saveChannelList(
  update: (channels: SurveySettingChannelVO[]) => SurveySettingChannelVO[]
) {
  await save(async () => {
    const { surveyId } = setting.value
    const latest = await getSurveySetting(surveyId)
    await updateSurveyChannelsSetting({
      surveyId,
      channels: update(latest.channels).map(({ code, name, enabled }) => ({ code, name, enabled }))
    })
  })
}

/** 新增或修改渠道，已存在时只修改名称，不存在时追加 */
async function saveItem(data: SurveySettingChannelVO) {
  await saveChannelList((items) =>
    items.some((item) => item.code === data.code)
      ? items.map((item) => (item.code === data.code ? { ...item, name: data.name } : item))
      : [...items, data]
  )
}

/** 切换渠道启停，立即保存 */
async function handleEnabledChange(row: SurveySettingChannelVO) {
  const { code, enabled } = row
  try {
    await saveChannelList((items) =>
      items.map((item) => (item.code === code ? { ...item, enabled } : item))
    )
  } catch {
    // 失败原因已由请求层提示，恢复开关
    row.enabled = !enabled
  }
}

/** 删除渠道；没有配置过的渠道码不拦截，已停用的渠道删除后链接会恢复填写 */
async function handleDelete(row: SurveySettingChannelVO) {
  try {
    await message.delConfirm(
      `删除后渠道「${row.name}」的链接${row.enabled ? '仍可填写' : '会恢复填写'}，但不再单独显示名称，确定删除吗？`
    )
  } catch {
    return
  }
  await saveChannelList((items) => items.filter((item) => item.code !== row.code))
}
</script>

<template>
  <SurveySettingPanel title="链接与渠道" description="把链接或二维码发给填写者，按渠道统计回收来源">
    <!-- 默认链接 -->
    <div class="max-w-860px">
      <div class="mb-8px flex items-center gap-8px text-14px font-600">
        {{ internal ? '员工填报链接' : '填报链接' }}
        <DictTag :type="DICT_TYPE.SURVEY_ACCESS_MODE" :value="setting.accessMode" />
      </div>
      <div class="flex items-center gap-10px">
        <ElInput :model-value="mainUrl" readonly :disabled="!published" />
        <ElButton type="primary" :disabled="!published" @click="handleCopy(mainUrl)">
          复制链接
        </ElButton>
        <ElButton :disabled="!published" class="!ml-0" @click="handleQrcode('默认链接', mainUrl)">
          二维码
        </ElButton>
        <a v-if="published" :href="mainUrl" target="_blank" rel="noopener">
          <ElButton>打开</ElButton>
        </a>
      </div>
      <div v-if="internal" class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
        员工打开链接需要登录后台，也可以从「我的问卷」进入
      </div>
      <div class="mt-8px text-12px leading-20px text-[var(--el-text-color-secondary)]">
        在链接后追加 <code>{{ prefillExample }}</code>
        可为基础题预填默认值；选择题填写选项的 Key 或名称，多选用英文逗号分隔。题目 Key
        在设计器的题目属性中查看
      </div>
    </div>

    <!-- 渠道 -->
    <div class="mb-10px mt-28px flex items-center justify-between">
      <span class="text-14px font-600">渠道链接</span>
      <ElButton
        v-if="!readonly && !internal"
        :disabled="channels.length >= MAX_CHANNELS"
        :title="channels.length >= MAX_CHANNELS ? `最多 ${MAX_CHANNELS} 个渠道` : ''"
        @click="formRef?.open()"
      >
        新增渠道
      </ElButton>
    </div>
    <ElAlert
      v-if="internal"
      type="info"
      show-icon
      :closable="false"
      title="内部员工问卷通过后台填写，不区分渠道"
    />
    <ElTable v-else :data="channels" row-key="code" empty-text="还没有渠道">
      <ElTableColumn label="渠道名称" min-width="150" show-overflow-tooltip>
        <template #default="{ row }">
          {{ row.name }}
          <ElTag v-if="!row.enabled" size="small" type="info" class="ml-4px">已停用</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="渠道码" prop="code" width="150" />
      <ElTableColumn label="链接" min-width="230" show-overflow-tooltip>
        <template #default="{ row }">{{ getChannelUrl(row.code) }}</template>
      </ElTableColumn>
      <!-- 匿名问卷不按渠道展示答卷数 -->
      <ElTableColumn
        v-if="!setting.anonymous"
        label="有效答卷数"
        prop="answerCount"
        align="right"
        width="100"
      />
      <ElTableColumn label="状态" align="center" width="80">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.enabled"
            :disabled="readonly || saving"
            @change="handleEnabledChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" width="210" fixed="right">
        <template #default="{ row }">
          <ElButton
            link
            type="primary"
            :disabled="!published"
            @click="handleCopy(getChannelUrl(row.code))"
          >
            复制
          </ElButton>
          <ElButton
            link
            type="primary"
            :disabled="!published"
            @click="handleQrcode(row.name, getChannelUrl(row.code))"
          >
            二维码
          </ElButton>
          <template v-if="!readonly">
            <ElButton link type="primary" @click="formRef?.open(row)">编辑</ElButton>
            <ElButton link type="danger" @click="handleDelete(row)">删除</ElButton>
          </template>
        </template>
      </ElTableColumn>
    </ElTable>
  </SurveySettingPanel>

  <!-- 弹窗 -->
  <SurveyChannelForm ref="formRef" :save-item="saveItem" />
  <Dialog v-model="qrcodeVisible" :title="current?.name" width="380">
    <div class="flex flex-col items-center">
      <Qrcode
        v-if="current"
        :text="current.url"
        :width="260"
        :options="{ width: 260, margin: 2 }"
        @done="(dataUrl: string) => (qrcodeImage = dataUrl)"
      />
      <div class="mt-10px break-all text-12px text-[var(--el-text-color-secondary)]">
        {{ current?.url }}
      </div>
    </div>
    <template #footer>
      <ElButton type="primary" :disabled="!qrcodeImage" @click="handleDownload">下载图片</ElButton>
    </template>
  </Dialog>
</template>
