<!-- 网页嵌入：生成 iframe 代码 -->
<script lang="ts" setup>
import { useClipboard } from '@/hooks/web/useClipboard'
import { SurveyAccessModeEnum, SurveyShareParamEnum } from '@/utils/constants'
import { getSurveyShareUrl } from '@/views/survey/utils'

import SurveySettingPanel from '../../modules/setting-panel.vue'
import { useSettingContext } from '../../use-setting-context'

defineOptions({ name: 'SurveyPublishEmbed' })

const message = useMessage()
const router = useRouter()
const { copy } = useClipboard()
const { survey, setting } = useSettingContext()

const height = ref(720)
const channelCode = ref<string>()
const published = computed(() => !!survey.value.version)
const internal = computed(() => setting.value.accessMode === SurveyAccessModeEnum.PRIVATE)
const code = computed(() => {
  const url = getSurveyShareUrl(
    router,
    survey.value.code,
    channelCode.value ? { [SurveyShareParamEnum.CHANNEL]: channelCode.value } : undefined
  )
  // 定位、拍照题需要浏览器授权给嵌入页
  return `<iframe src="${url}" title="问卷" width="100%" height="${height.value}" style="border: 0" allow="geolocation; camera"></iframe>`
})

/** 复制代码 */
async function handleCopy() {
  if (await copy(code.value)) {
    message.success('复制成功')
  } else {
    message.error('复制失败，请手动复制')
  }
}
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
      <ElFormItem label="高度">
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
      <ElFormItem label="嵌入代码">
        <ElInput :model-value="code" type="textarea" :rows="4" readonly :disabled="!published" />
        <ElButton type="primary" class="mt-10px" :disabled="!published" @click="handleCopy">
          复制代码
        </ElButton>
      </ElFormItem>
    </ElForm>
    <div class="mt-10px text-12px leading-20px text-[var(--el-text-color-secondary)]">
      如果嵌入后显示空白，请让运维检查本系统是否通过 X-Frame-Options 或 Content-Security-Policy
      禁止了嵌入
    </div>
  </SurveySettingPanel>
</template>
