<!-- 详情页：问卷投放 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

import SurveyDetailViewNav from '../modules/view-nav.vue'
import { useSettingProvider } from '../use-setting-context'
import PublishEmbed from './modules/embed.vue'
import PublishInvite from './modules/invite.vue'
import PublishLink from './modules/link.vue'
import PublishRespondent from './modules/respondent.vue'

defineOptions({ name: 'SurveyDetailPublish' })
const props = defineProps<{
  survey: SurveyRespVO
  view?: string // 当前投放方式
  canPublish?: boolean // 是否可以发布
}>()
const emit = defineEmits<{
  publish: []
  saved: []
  select: [view: string]
}>()

// TODO @AI：我们项目里，一般是 json 么？还是 html 直接写噢？
const views = [
  { key: 'link', label: '链接与渠道', icon: 'ep:link', component: PublishLink },
  { key: 'embed', label: '网页嵌入', icon: 'ep:monitor', component: PublishEmbed },
  { key: 'respondent', label: '填报对象', icon: 'ep:user', component: PublishRespondent },
  { key: 'invite', label: '催填与邀请', icon: 'ep:message', component: PublishInvite }
]
const active = computed(() => views.find((item) => item.key === props.view) ?? views[0])
const { dirty, failed, load, loading, readonly, setting } = useSettingProvider(
  () => props.survey,
  () => emit('saved')
)

/** 是否有未保存的修改 */
function isDirty() {
  return dirty.value
}

/** 初始化 */
onMounted(load)

/** 供父组件判断未保存的修改 */
defineExpose({ isDirty })
</script>

<template>
  <div class="h-full flex bg-[var(--el-bg-color)]">
    <SurveyDetailViewNav
      :active="active.key"
      :items="views"
      @select="(key) => emit('select', key)"
    />
    <div v-loading="loading" class="h-full min-w-0 flex-1 flex flex-col">
      <ElResult v-if="failed" icon="error" title="投放设置加载失败">
        <template #extra><ElButton @click="load">重试</ElButton></template>
      </ElResult>
      <template v-else-if="setting">
        <ElAlert
          v-if="!survey.version"
          type="warning"
          show-icon
          :closable="false"
          class="flex-none"
        >
          <template #title>
            问卷尚未发布，链接暂时不能打开。
            <ElButton v-if="canPublish" link type="primary" @click="emit('publish')">
              去发布
            </ElButton>
          </template>
        </ElAlert>
        <ElAlert
          v-else-if="readonly"
          type="info"
          show-icon
          :closable="false"
          title="您没有修改权限，仅可查看投放信息"
          class="flex-none"
        />
        <div class="min-h-0 flex-1">
          <component :is="active.component" :key="active.key" />
        </div>
      </template>
    </div>
  </div>
</template>
