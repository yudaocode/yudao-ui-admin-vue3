<!-- 模板卡片 -->
<script lang="ts" setup>
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { CommonStatusEnum, DICT_TYPE, SurveyTemplateTypeEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { createDefaultStyle, getThemeCssVars } from '@/views/survey/components/schema'

defineOptions({ name: 'SurveyTemplateCard' })

/** 模板卡片操作标识 */
export type SurveyTemplateCommand =
  'copy' | 'delete' | 'disable' | 'enable' | 'preview' | 'update' | 'use'

const props = defineProps<{
  template: SurveyTemplateRespVO
}>()
const emit = defineEmits<{ command: [command: SurveyTemplateCommand] }>()

const enabled = computed(() => props.template.status === CommonStatusEnum.ENABLE)
const cssVars = computed(() => getThemeCssVars(props.template.style ?? createDefaultStyle()))
const usable = computed(
  () =>
    props.template.type === SurveyTemplateTypeEnum.SURVEY && checkPermi(['survey:survey:create'])
)
</script>

<template>
  <div class="template-card" :class="{ 'is-disabled': !enabled }">
    <!-- 封面 -->
    <button
      type="button"
      class="template-card__cover"
      :style="cssVars"
      :aria-label="`预览${template.name}`"
      @click="emit('command', 'preview')"
    >
      <img v-if="template.coverUrl" :src="template.coverUrl" :alt="template.name" />
      <span v-else class="template-card__sample">
        <span class="template-card__bar"></span>
        <span class="template-card__line w-70%"></span>
        <span class="template-card__line w-90%"></span>
        <span class="template-card__line w-50%"></span>
        <span class="template-card__button"></span>
      </span>
    </button>
    <div class="px-12px pb-10px pt-10px">
      <div class="flex items-center gap-6px">
        <span class="min-w-0 flex-1 truncate text-14px font-600" :title="template.name">
          {{ template.name }}
        </span>
        <ElTag v-if="!enabled" size="small" type="warning">已停用</ElTag>
      </div>
      <div
        class="mt-4px h-20px truncate text-12px leading-20px text-[var(--el-text-color-secondary)]"
        :title="template.description"
      >
        {{ template.description }}
      </div>
      <div
        class="mt-4px h-24px flex items-center gap-10px text-12px text-[var(--el-text-color-secondary)]"
      >
        <DictTag
          v-if="template.type === SurveyTemplateTypeEnum.SURVEY && template.category"
          :type="DICT_TYPE.SURVEY_TEMPLATE_CATEGORY"
          :value="template.category"
        />
        <span v-if="template.type !== SurveyTemplateTypeEnum.THEME">
          {{ template.questionCount }} 题
        </span>
      </div>
      <!-- 操作 -->
      <div class="mt-8px flex items-center">
        <ElButton
          v-if="usable"
          link
          type="primary"
          :disabled="!enabled"
          @click="emit('command', 'use')"
        >
          使用
        </ElButton>
        <ElButton link type="primary" @click="emit('command', 'preview')">预览</ElButton>
        <ElDropdown
          v-hasPermi="[
            'survey:template:create',
            'survey:template:update',
            'survey:template:delete'
          ]"
          class="ml-auto"
          trigger="click"
          @command="(command: SurveyTemplateCommand) => emit('command', command)"
        >
          <ElButton link title="更多操作" aria-label="更多操作">
            <Icon icon="ep:more-filled" />
          </ElButton>
          <template #dropdown>
            <ElDropdownMenu>
              <ElDropdownItem v-if="checkPermi(['survey:template:create'])" command="copy">
                复制
              </ElDropdownItem>
              <ElDropdownItem v-if="checkPermi(['survey:template:update'])" command="update">
                编辑
              </ElDropdownItem>
              <ElDropdownItem
                v-if="enabled && checkPermi(['survey:template:update'])"
                command="disable"
              >
                停用
              </ElDropdownItem>
              <ElDropdownItem
                v-if="!enabled && checkPermi(['survey:template:update'])"
                command="enable"
              >
                启用
              </ElDropdownItem>
              <ElDropdownItem v-if="checkPermi(['survey:template:delete'])" command="delete">
                <span class="text-[var(--el-color-danger)]">删除</span>
              </ElDropdownItem>
            </ElDropdownMenu>
          </template>
        </ElDropdown>
      </div>
    </div>
  </div>
</template>

<style lang="scss" scoped>
.template-card {
  min-width: 0;
  overflow: hidden;
  background-color: var(--el-bg-color);
  border: 1px solid var(--el-border-color-lighter);
  border-radius: 4px;

  &:hover {
    border-color: var(--el-color-primary-light-5);
  }

  &.is-disabled .template-card__cover {
    opacity: 0.5;
  }

  &__cover {
    display: flex;
    width: 100%;
    height: 130px;
    padding: 0;
    cursor: pointer;
    background-color: var(--survey-bg);
    background-image: var(--survey-bg-image);
    background-repeat: var(--survey-bg-repeat);
    background-size: var(--survey-bg-size);
    border: 0;
    align-items: center;
    justify-content: center;

    img {
      width: 100%;
      height: 100%;
      object-fit: cover;
    }
  }

  &__sample {
    display: flex;
    width: 58%;
    padding: 12px;
    background-color: var(--survey-surface);
    border-radius: 3px;
    flex-direction: column;
    gap: 8px;
  }

  &__bar {
    height: 4px;
    background-color: var(--survey-progress);
  }

  &__line {
    height: 6px;
    background-color: var(--survey-border);
  }

  &__button {
    width: 44px;
    height: 12px;
    background-color: var(--survey-primary);
    border-radius: 2px;
    align-self: center;
  }
}
</style>
