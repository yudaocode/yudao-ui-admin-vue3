<!-- 问卷卡片列表 -->
<script lang="ts" setup>
import type { SurveyCommand } from './use-survey-actions'

import type { SurveyRespVO } from '@/api/survey/survey'

import { DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { canWriteSurvey } from '@/views/survey/utils'

import SurveyActions from './survey-actions.vue'

defineOptions({ name: 'SurveyCard' })
defineProps<{
  list: SurveyRespVO[]
  movable: boolean // 是否可勾选后批量移动到分组
  recycled: boolean // 是否回收站视图
}>()
const emit = defineEmits<{
  command: [command: SurveyCommand, row: SurveyRespVO]
  open: [row: SurveyRespVO]
}>()
const checkedIds = defineModel<number[]>('checkedIds', { required: true })

/** 切换勾选 */
function handleCheck(id: number, checked: boolean) {
  checkedIds.value = checked
    ? [...checkedIds.value, id]
    : checkedIds.value.filter((item) => item !== id)
}
</script>

<template>
  <div class="grid gap-14px grid-cols-[repeat(auto-fill,minmax(290px,1fr))]">
    <ElCard v-for="row in list" :key="row.id" shadow="hover">
      <div class="flex items-start gap-8px">
        <ElCheckbox
          v-if="movable"
          class="!h-22px"
          :model-value="checkedIds.includes(row.id)"
          :disabled="!canWriteSurvey(row.permissionLevel)"
          @change="(checked) => handleCheck(row.id, !!checked)"
        />
        <div class="min-w-0 flex-1">
          <ElButton
            v-if="!recycled"
            link
            class="!h-22px !max-w-full !justify-start overflow-hidden [&>span]:min-w-0 !text-15px !font-600"
            @click="emit('open', row)"
          >
            <span class="truncate" :title="row.title">{{ row.title }}</span>
          </ElButton>
          <div v-else class="truncate text-15px font-600" :title="row.title">{{ row.title }}</div>
        </div>
        <DictTag :type="DICT_TYPE.SURVEY_STATUS" :value="row.status" />
      </div>
      <div
        class="mt-8px h-20px truncate text-13px text-[var(--el-text-color-secondary)]"
        :title="row.description"
      >
        {{ row.description }}
      </div>
      <div class="mt-10px h-24px flex items-center gap-6px overflow-hidden">
        <ElTag v-if="row.hasUnpublishedChange && row.version" size="small" type="warning">
          有未发布修改
        </ElTag>
        <ElTag v-if="row.anonymous" size="small" type="info">匿名</ElTag>
        <ElTag v-for="tag in row.tags" :key="tag" size="small" effect="plain">{{ tag }}</ElTag>
      </div>
      <div
        class="mt-10px flex justify-between text-12px text-[var(--el-text-color-secondary)] tabular-nums"
      >
        <span>答卷 {{ row.answerCount }} · 浏览 {{ row.viewCount }}</span>
        <span>{{ formatDate(row.updateTime, 'YYYY-MM-DD HH:mm') }}</span>
      </div>
      <div class="mt-10px border-t border-[var(--el-border-color-lighter)] pt-10px">
        <SurveyActions
          :row="row"
          :recycled="recycled"
          @command="(command) => emit('command', command, row)"
        />
      </div>
    </ElCard>
  </div>
</template>
