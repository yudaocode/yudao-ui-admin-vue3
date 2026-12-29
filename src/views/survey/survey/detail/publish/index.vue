<!-- 详情页：问卷投放 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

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

const VIEWS = ['link', 'embed', 'respondent', 'invite'] as const // 合法的投放方式

const active = computed(() => VIEWS.find((item) => item === props.view) ?? 'link')
const { failed, load, loading, readonly, setting } = useSettingProvider(
  () => props.survey,
  () => emit('saved'),
  { loadDraft: false }
)

/** 初始化 */
onMounted(load)
</script>

<template>
  <div class="h-full flex bg-[var(--el-bg-color)]">
    <!-- 侧边导航：选中项由地址决定，切换被取消时保持原样 -->
    <nav
      class="w-150px flex-none border-r border-r-[var(--el-border-color-lighter)] border-r-solid px-8px py-12px"
    >
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'link'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'link')"
      >
        <Icon icon="ep:link" :size="15" />
        链接与渠道
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'embed'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'embed')"
      >
        <Icon icon="ep:monitor" :size="15" />
        网页嵌入
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'respondent'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'respondent')"
      >
        <Icon icon="ep:user" :size="15" />
        填报对象
      </button>
      <button
        type="button"
        class="mb-4px h-36px w-full flex cursor-pointer items-center gap-8px border-0 rounded-4px px-12px text-14px"
        :class="
          active === 'invite'
            ? 'bg-[var(--el-color-primary-light-9)] text-[var(--el-color-primary)]'
            : 'bg-transparent text-[var(--el-text-color-regular)] hover:bg-[var(--el-fill-color-light)]'
        "
        @click="emit('select', 'invite')"
      >
        <Icon icon="ep:message" :size="15" />
        催填与邀请
      </button>
    </nav>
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
          <PublishLink v-if="active === 'link'" />
          <PublishEmbed v-else-if="active === 'embed'" />
          <PublishRespondent v-else-if="active === 'respondent'" />
          <PublishInvite v-else-if="active === 'invite'" />
        </div>
      </template>
    </div>
  </div>
</template>
