<!-- 网页嵌入：生成 iframe 或侧边悬浮挂件的代码 -->
<script lang="ts" setup>
import type { SurveyWidgetConfig } from './widget-code'

import { refDebounced } from '@vueuse/core'

import { getSurveyDraft } from '@/api/survey/survey'
import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyAccessModeEnum, SurveyShareParamEnum } from '@/utils/constants'
import { SURVEY_COLOR_PATTERN } from '@/views/survey/components/schema'
import { getSurveyShareUrl } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'
import {
  buildWidgetCode,
  buildWidgetPreviewHtml,
  WIDGET_DEFAULT_COLOR,
  WIDGET_DEFAULT_TEXT,
  WIDGET_DEFAULT_WIDTH,
  WIDGET_MAX_WIDTH,
  WIDGET_MIN_WIDTH
} from './widget-code'

defineOptions({ name: 'SurveyPublishEmbed' })

const EMBED_MODES = [
  { label: '页面内嵌（iframe）', value: 'iframe' },
  { label: '侧边悬浮按钮（挂件）', value: 'widget' }
]
const WIDGET_POSITIONS: { label: string; value: SurveyWidgetConfig['position'] }[] = [
  { label: '右侧', value: 'right' },
  { label: '左侧', value: 'left' }
]
const PREVIEW_DELAY = 500 // 停止修改后刷新预览的延迟，毫秒

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { survey, setting } = useSettingContext()

const mode = ref('iframe')
const height = ref(720)
const channelCode = ref<string>()
const widget = reactive({
  text: WIDGET_DEFAULT_TEXT,
  color: '', // 没有选择时使用问卷主色
  position: 'right' as SurveyWidgetConfig['position'],
  width: WIDGET_DEFAULT_WIDTH
})
const primaryColor = ref(WIDGET_DEFAULT_COLOR) // 问卷主色
const published = computed(() => !!survey.value.version)
const internal = computed(() => setting.value.accessMode === SurveyAccessModeEnum.PRIVATE)
const url = computed(() =>
  getSurveyShareUrl(
    router,
    survey.value.code,
    channelCode.value ? { [SurveyShareParamEnum.CHANNEL]: channelCode.value } : undefined
  )
)
const code = computed(() => {
  if (mode.value === 'widget') {
    return buildWidgetCode({
      ...widget,
      url: url.value,
      color: widget.color || primaryColor.value
    })
  }
  // 定位、拍照题需要浏览器授权给嵌入页
  return `<iframe src="${url.value}" title="问卷" width="100%" height="${height.value}" style="border: 0" allow="geolocation; camera"></iframe>`
})
const previewHtml = refDebounced(
  computed(() => buildWidgetPreviewHtml(code.value)),
  PREVIEW_DELAY
)

/** 复制代码 */
async function handleCopy() {
  if (await copy(code.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 首次使用挂件时，按钮颜色默认取问卷主色；读取失败时使用默认颜色 */
watch(
  mode,
  async () => {
    try {
      const { content } = await getSurveyDraft(survey.value.id)
      if (SURVEY_COLOR_PATTERN.test(content.style.primaryColor)) {
        primaryColor.value = content.style.primaryColor
      }
    } catch (error) {
      console.warn('问卷主色读取失败', error)
    }
  },
  { once: true }
)
</script>

<template>
  <SurveySettingPanel title="网页嵌入" description="把代码粘贴到自己的网页，访客无需跳转即可填写">
    <ElAlert
      v-if="internal"
      type="warning"
      show-icon
      :closable="false"
      title="内部员工问卷需要登录后台填写，不能嵌入到其它网页"
    />
    <ElForm v-else label-width="80px" class="max-w-820px">
      <ElFormItem label="嵌入方式">
        <ElRadioGroup v-model="mode">
          <ElRadio v-for="item in EMBED_MODES" :key="item.value" :value="item.value">
            {{ item.label }}
          </ElRadio>
        </ElRadioGroup>
      </ElFormItem>
      <ElFormItem label="渠道">
        <ElSelect v-model="channelCode" clearable placeholder="不区分渠道" class="!w-260px">
          <ElOption
            v-for="item in setting.channels"
            :key="item.code"
            :label="item.name"
            :value="item.code"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem v-if="mode === 'iframe'" label="高度">
        <ElInputNumber
          v-model="height"
          :min="300"
          :max="5000"
          :precision="0"
          :value-on-clear="720"
          controls-position="right"
          class="!w-140px"
        />
        <span class="ml-8px">像素</span>
      </ElFormItem>
      <template v-else>
        <ElFormItem label="按钮文案">
          <ElInput
            v-model="widget.text"
            maxlength="12"
            show-word-limit
            :placeholder="WIDGET_DEFAULT_TEXT"
            class="!w-260px"
          />
        </ElFormItem>
        <ElFormItem label="按钮颜色">
          <ElColorPicker
            :model-value="widget.color || primaryColor"
            color-format="hex"
            @update:model-value="(value) => (widget.color = value ?? '')"
          />
        </ElFormItem>
        <ElFormItem label="悬浮位置">
          <ElRadioGroup v-model="widget.position">
            <ElRadio v-for="item in WIDGET_POSITIONS" :key="item.value" :value="item.value">
              {{ item.label }}
            </ElRadio>
          </ElRadioGroup>
        </ElFormItem>
        <ElFormItem label="抽屉宽度">
          <ElInputNumber
            v-model="widget.width"
            :min="WIDGET_MIN_WIDTH"
            :max="WIDGET_MAX_WIDTH"
            :precision="0"
            :value-on-clear="WIDGET_DEFAULT_WIDTH"
            controls-position="right"
            class="!w-140px"
          />
          <span class="ml-8px">像素，网页较窄时自动占满</span>
        </ElFormItem>
      </template>
      <ElFormItem label="嵌入代码">
        <ElInput
          :model-value="code"
          type="textarea"
          :rows="mode === 'widget' ? 8 : 4"
          readonly
          :disabled="!published"
        />
        <ElButton type="primary" class="mt-10px" :disabled="!published" @click="handleCopy">
          复制代码
        </ElButton>
        <span v-if="mode === 'widget'" class="ml-12px mt-10px">
          粘贴到网页的 <code>&lt;/body&gt;</code> 之前
        </span>
      </ElFormItem>
      <ElFormItem v-if="mode === 'widget'" label="效果预览">
        <template v-if="published">
          <iframe
            :srcdoc="previewHtml"
            title="挂件预览"
            allow="geolocation; camera"
            class="box-border h-480px w-full border border-[var(--el-border-color)] rounded-4px border-solid"
          ></iframe>
          <div class="text-12px text-[var(--el-text-color-secondary)]">
            点击悬浮按钮查看效果；打开的是正式问卷，在预览中提交会产生答卷
          </div>
        </template>
        <span v-else class="text-[var(--el-text-color-secondary)]">发布问卷后可以预览</span>
      </ElFormItem>
    </ElForm>
    <div class="mt-10px text-12px leading-20px text-[var(--el-text-color-secondary)]">
      如果嵌入后显示空白，请让运维检查本系统是否通过 X-Frame-Options 或 Content-Security-Policy
      禁止了嵌入
    </div>
  </SurveySettingPanel>
</template>
