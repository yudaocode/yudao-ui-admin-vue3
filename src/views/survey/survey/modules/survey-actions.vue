<!-- 问卷行操作 -->
<script lang="ts" setup>
import type { SurveyRespVO } from '@/api/survey/survey'

import { SurveyStatusEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { canWriteSurvey, isSurveyOwner } from '@/views/survey/utils'

defineOptions({ name: 'SurveyActions' })

/** 问卷行操作标识 */
export type SurveyCommand =
  | 'collaborator'
  | 'copy'
  | 'data'
  | 'delete'
  | 'design'
  | 'export'
  | 'move'
  | 'pause'
  | 'publish'
  | 'publish-check'
  | 'purge'
  | 'restore'
  | 'resume'
  | 'save-template'
  | 'transfer'
  | 'update'
  | 'version'

const props = defineProps<{
  recycled: boolean // 是否回收站视图
  row: SurveyRespVO
}>()
const emit = defineEmits<{ command: [command: SurveyCommand] }>()

const owner = computed(() => isSurveyOwner(props.row.permissionLevel))
const writable = computed(() => canWriteSurvey(props.row.permissionLevel))
const collecting = computed(() => props.row.status === SurveyStatusEnum.COLLECTING)
const unchanged = computed(() => !!props.row.version && !props.row.hasUnpublishedChange) // 已发布且没有新的修改
const hasMore = computed(
  () =>
    (writable.value &&
      checkPermi([
        'survey:survey:query',
        'survey:survey:create',
        'survey:survey:update',
        'survey:survey:publish',
        'survey:template:create'
      ])) ||
    (owner.value && checkPermi(['survey:survey:delete', 'survey:permission:manage']))
) // 「更多」中至少有一项可见
</script>

<template>
  <div class="inline-flex items-center gap-10px">
    <!-- 回收站 -->
    <template v-if="recycled">
      <template v-if="owner && checkPermi(['survey:survey:delete'])">
        <ElButton link type="primary" @click="emit('command', 'restore')">恢复</ElButton>
        <ElButton link type="danger" class="!ml-0" @click="emit('command', 'purge')">
          彻底删除
        </ElButton>
      </template>
    </template>
    <template v-else>
      <ElButton
        v-if="writable && checkPermi(['survey:survey:update'])"
        link
        type="primary"
        @click="emit('command', 'design')"
      >
        设计
      </ElButton>
      <ElButton
        v-if="writable && checkPermi(['survey:survey:query'])"
        link
        type="primary"
        class="!ml-0"
        @click="emit('command', 'publish')"
      >
        投放
      </ElButton>
      <ElTooltip
        v-if="checkPermi(['survey:answer:query'])"
        content="尚未发布，暂无数据"
        :disabled="!!row.version"
      >
        <span class="inline-flex">
          <ElButton link type="primary" :disabled="!row.version" @click="emit('command', 'data')">
            数据
          </ElButton>
        </span>
      </ElTooltip>
      <ElDropdown v-if="hasMore" @command="(command: SurveyCommand) => emit('command', command)">
        <ElButton link type="primary">
          更多
          <Icon icon="ep:arrow-down" :size="12" class="ml-2px" />
        </ElButton>
        <template #dropdown>
          <ElDropdownMenu>
            <ElDropdownItem
              v-if="writable && checkPermi(['survey:survey:publish'])"
              command="publish-check"
              :disabled="unchanged"
              :title="unchanged ? '没有未发布的修改' : undefined"
            >
              {{ row.version ? '发布新版本' : '发布' }}
            </ElDropdownItem>
            <ElDropdownItem
              v-if="collecting && writable && checkPermi(['survey:survey:publish'])"
              command="pause"
            >
              暂停收集
            </ElDropdownItem>
            <ElDropdownItem
              v-if="
                row.status === SurveyStatusEnum.PAUSED &&
                writable &&
                checkPermi(['survey:survey:publish'])
              "
              command="resume"
            >
              继续收集
            </ElDropdownItem>
            <ElDropdownItem
              v-if="writable && checkPermi(['survey:survey:update'])"
              command="update"
            >
              编辑信息
            </ElDropdownItem>
            <ElDropdownItem
              v-if="writable && checkPermi(['survey:survey:query'])"
              command="version"
              :disabled="!row.version"
              :title="row.version ? undefined : '尚未发布，没有历史版本'"
            >
              版本历史
            </ElDropdownItem>
            <ElDropdownItem v-if="writable && checkPermi(['survey:survey:create'])" command="copy">
              复制问卷
            </ElDropdownItem>
            <ElDropdownItem
              v-if="writable && checkPermi(['survey:template:create'])"
              command="save-template"
            >
              存为模板
            </ElDropdownItem>
            <ElDropdownItem
              v-if="writable && checkPermi(['survey:survey:update'])"
              command="export"
            >
              导出 JSON
            </ElDropdownItem>
            <ElDropdownItem v-if="writable && checkPermi(['survey:survey:update'])" command="move">
              移动到分组
            </ElDropdownItem>
            <ElDropdownItem
              v-if="owner && checkPermi(['survey:permission:manage'])"
              command="collaborator"
            >
              协作者
            </ElDropdownItem>
            <ElDropdownItem v-if="owner && checkPermi(['survey:survey:update'])" command="transfer">
              转交负责人
            </ElDropdownItem>
            <ElDropdownItem
              v-if="owner && checkPermi(['survey:survey:delete'])"
              command="delete"
              divided
              :disabled="collecting"
              :title="collecting ? '收集中的问卷须先暂停' : undefined"
            >
              <span :class="{ 'text-[var(--el-color-danger)]': !collecting }">删除</span>
            </ElDropdownItem>
          </ElDropdownMenu>
        </template>
      </ElDropdown>
    </template>
  </div>
</template>
