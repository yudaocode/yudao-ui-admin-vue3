<!-- 问卷行操作 -->
<script lang="ts" setup>
import type { SurveyCommand } from './use-survey-actions'

import type { SurveyRespVO } from '@/api/survey/survey'

import { getSurveyActions } from './use-survey-actions'

defineOptions({ name: 'SurveyActions' })
const props = defineProps<{
  recycled: boolean // 是否回收站视图
  row: SurveyRespVO
}>()
const emit = defineEmits<{ command: [command: SurveyCommand] }>()

const actions = computed(() => getSurveyActions(props.row, props.recycled))
const primaryActions = computed(() => actions.value.filter((item) => item.primary))
const moreActions = computed(() => actions.value.filter((item) => !item.primary))
</script>

<template>
  <div class="inline-flex items-center gap-10px">
    <ElTooltip
      v-for="item in primaryActions"
      :key="item.command"
      :content="item.disabledReason"
      :disabled="!item.disabledReason"
    >
      <span>
        <ElButton
          link
          :type="item.danger ? 'danger' : 'primary'"
          :disabled="!!item.disabledReason"
          @click="emit('command', item.command)"
        >
          {{ item.label }}
        </ElButton>
      </span>
    </ElTooltip>
    <ElDropdown v-if="moreActions.length > 0" @command="(command) => emit('command', command)">
      <ElButton link type="primary">
        更多
        <Icon icon="ep:arrow-down" :size="12" class="ml-2px" />
      </ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem
            v-for="item in moreActions"
            :key="item.command"
            :command="item.command"
            :disabled="!!item.disabledReason"
            :divided="item.danger"
            :title="item.disabledReason"
          >
            <span :class="{ 'text-[var(--el-color-danger)]': item.danger && !item.disabledReason }">
              {{ item.label }}
            </span>
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
  </div>
</template>
