<!-- 问卷表格列表 -->
<script lang="ts" setup>
import type { TableInstance } from 'element-plus'

import type { SurveyCommand } from './use-survey-actions'

import type { SurveyRespVO } from '@/api/survey/survey'

import { DICT_TYPE } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { canWriteSurvey } from '@/views/survey/utils'

import SurveyActions from './survey-actions.vue'

defineOptions({ name: 'SurveyTable' })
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

const tableRef = ref<TableInstance>()

/** 有编辑权限才可以移动问卷 */
function isSelectable(row: SurveyRespVO) {
  return canWriteSurvey(row.permissionLevel)
}

watch(checkedIds, (ids) => {
  // 批量操作完成后由父组件清空勾选
  if (ids.length === 0) {
    tableRef.value?.clearSelection()
  }
})
</script>

<template>
  <ElTable
    ref="tableRef"
    :data="list"
    row-key="id"
    @selection-change="(rows) => (checkedIds = rows.map((row: SurveyRespVO) => row.id))"
  >
    <ElTableColumn v-if="movable" type="selection" width="42" :selectable="isSelectable" />
    <ElTableColumn label="问卷标题" min-width="165">
      <template #default="{ row }">
        <ElButton
          v-if="!recycled"
          link
          type="primary"
          class="!max-w-full [&>span]:min-w-0"
          @click="emit('open', row)"
        >
          <span class="truncate" :title="row.title">{{ row.title }}</span>
        </ElButton>
        <span v-else>{{ row.title }}</span>
        <div
          v-if="row.anonymous || row.tags.length > 0 || (row.hasUnpublishedChange && row.version)"
          class="mt-2px flex flex-wrap gap-4px"
        >
          <ElTag v-if="row.hasUnpublishedChange && row.version" size="small" type="warning">
            有未发布修改
          </ElTag>
          <ElTag v-if="row.anonymous" size="small" type="info">匿名</ElTag>
          <ElTag v-for="tag in row.tags" :key="tag" size="small" effect="plain">{{ tag }}</ElTag>
        </div>
      </template>
    </ElTableColumn>
    <ElTableColumn label="状态" align="center" width="80">
      <template #default="{ row }">
        <DictTag :type="DICT_TYPE.SURVEY_STATUS" :value="row.status" />
      </template>
    </ElTableColumn>
    <ElTableColumn label="版本" align="center" width="56">
      <template #default="{ row }">{{ row.version ? `V${row.version}` : '' }}</template>
    </ElTableColumn>
    <ElTableColumn label="负责人" prop="ownerName" width="84" show-overflow-tooltip />
    <ElTableColumn label="答卷" prop="answerCount" align="right" width="64" />
    <ElTableColumn label="浏览" prop="viewCount" align="right" width="64" />
    <ElTableColumn
      :label="recycled ? '删除时间' : '更新时间'"
      prop="updateTime"
      align="center"
      min-width="106"
      :formatter="dateTimeColumnFormatter"
    />
    <ElTableColumn label="操作" width="204" fixed="right">
      <template #default="{ row }">
        <SurveyActions
          :row="row"
          :recycled="recycled"
          @command="(command) => emit('command', command, row)"
        />
      </template>
    </ElTableColumn>
  </ElTable>
</template>
