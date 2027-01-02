<!-- 顶部工具：撤销重做、导入、AI 生成、多语言、存为模板、批量设置、保存状态、检查结果与画布宽度 -->
<script lang="ts" setup>
import type { DraftStatus } from './composables/use-draft'

import { SurveyTemplateTypeEnum } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import { useDesigner } from './composables/use-designer'

defineOptions({ name: 'SurveyDesignerToolbar' })

const props = defineProps<{
  status: DraftStatus // 保存状态
  savedTime?: Date | number // 最近保存时间
  titleError?: string // 标题不合法的原因，此时不能保存
}>()

const emit = defineEmits<{
  ai: []
  excelImport: []
  i18n: []
  save: []
  saveTemplate: [type: number]
  textImport: []
}>()

const mobile = defineModel<boolean>('mobile', { required: true })

const IMPORT_ITEMS = [
  { label: '文本导入', handleClick: () => emit('textImport') },
  { label: 'Excel 导入', handleClick: () => emit('excelImport') }
]
const TEMPLATE_TYPES = [
  { label: '问卷模板', value: SurveyTemplateTypeEnum.SURVEY },
  { label: '常用题组', value: SurveyTemplateTypeEnum.QUESTION },
  { label: '主题', value: SurveyTemplateTypeEnum.THEME }
]
const DEVICES = [
  { label: '电脑', value: false },
  { label: '手机', value: true }
]

const { checkItems, checkStatus, history, i18n, panel, setAllRequired } = useDesigner()
const { canRedo, canUndo } = history

const i18nText = computed(() => {
  const count = i18n.value?.locales.length ?? 0
  return count > 1 ? `多语言 (${count})` : '多语言'
}) // 启用两种及以上语言时展示数量

const checkResult = computed(() => {
  switch (checkStatus.value) {
    case 'checking':
      return {
        text: '检查中',
        icon: 'ep:refresh',
        color: undefined
      }
    case 'failed':
      return {
        text: '检查失败',
        icon: 'ep:circle-close',
        color: 'var(--el-color-danger)'
      }
    case 'pending':
      return {
        text: '待检查',
        icon: 'ep:clock',
        color: undefined
      }
  }
  const errorCount = checkItems.value.filter((item) => item.level === 'ERROR').length
  if (errorCount > 0) {
    return {
      text: `${errorCount} 个错误`,
      icon: 'ep:warning',
      color: 'var(--el-color-danger)'
    }
  }
  const warnCount = checkItems.value.length
  if (warnCount > 0) {
    return {
      text: `${warnCount} 个提醒`,
      icon: 'ep:warning',
      color: 'var(--el-color-warning)'
    }
  }
  return {
    text: '检查通过',
    icon: 'ep:circle-check',
    color: 'var(--el-color-success)'
  }
}) // 检查状态与结果，错误优先于提醒
const statusText = computed(() => {
  switch (props.status) {
    case 'conflict':
      return '草稿有冲突，已暂停自动保存'
    case 'dirty':
      return '有未保存的修改'
    case 'failed':
      return '保存失败，点击重试'
    case 'invalid':
      return `${props.titleError}，暂未保存`
    case 'saving':
      return '保存中'
    default:
      return props.savedTime ? `已保存于 ${formatDate(props.savedTime, 'HH:mm:ss')}` : '已保存'
  }
})
</script>

<template>
  <div
    class="h-44px flex flex-none items-center gap-8px border-b border-[var(--el-border-color-lighter)] px-12px"
  >
    <ElButton
      text
      title="撤销（Ctrl/⌘ + Z）"
      aria-label="撤销"
      class="!px-8px"
      :disabled="!canUndo"
      @click="history.undo()"
    >
      <Icon icon="ep:refresh-left" />
    </ElButton>
    <ElButton
      text
      title="重做（Shift + Ctrl/⌘ + Z）"
      aria-label="重做"
      class="!ml-0 !px-8px"
      :disabled="!canRedo"
      @click="history.redo()"
    >
      <Icon icon="ep:refresh-right" />
    </ElButton>
    <ElDivider direction="vertical" class="!mx-0" />
    <ElDropdown trigger="click">
      <ElButton text class="!px-8px">导入<Icon icon="ep:arrow-down" class="ml-4px" /></ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem v-for="item in IMPORT_ITEMS" :key="item.label" @click="item.handleClick">
            {{ item.label }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
    <ElButton text class="!ml-0 !px-8px" @click="emit('ai')">AI 生成</ElButton>
    <ElButton text class="!ml-0 !px-8px" @click="emit('i18n')">{{ i18nText }}</ElButton>
    <ElDropdown v-if="checkPermi(['survey:template:create'])" trigger="click">
      <ElButton text class="!px-8px">存为模板<Icon icon="ep:arrow-down" class="ml-4px" /></ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem
            v-for="item in TEMPLATE_TYPES"
            :key="item.value"
            @click="emit('saveTemplate', item.value)"
          >
            {{ item.label }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
    <ElDropdown trigger="click">
      <ElButton text class="!px-8px">批量设置<Icon icon="ep:arrow-down" class="ml-4px" /></ElButton>
      <template #dropdown>
        <ElDropdownMenu>
          <ElDropdownItem @click="setAllRequired(true)">全部设为必填</ElDropdownItem>
          <ElDropdownItem @click="setAllRequired(false)">全部取消必填</ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>

    <!-- 保存状态 -->
    <div class="min-w-0 flex-1 truncate text-right text-12px" aria-live="polite">
      <button
        v-if="status === 'failed'"
        type="button"
        class="cursor-pointer border-0 bg-transparent text-[var(--el-color-danger)]"
        @click="emit('save')"
      >
        {{ statusText }}
      </button>
      <span
        v-else
        :class="
          status === 'invalid' || status === 'conflict'
            ? 'text-[var(--el-color-warning)]'
            : 'text-[var(--el-text-color-secondary)]'
        "
      >
        {{ statusText }}
      </span>
    </div>
    <ElButton text class="!px-8px" @click="panel = 'check'">
      <Icon :icon="checkResult.icon" :color="checkResult.color" class="mr-4px" />
      {{ checkResult.text }}
    </ElButton>
    <ElRadioGroup v-model="mobile" aria-label="画布宽度">
      <ElRadioButton v-for="item in DEVICES" :key="item.label" :value="item.value">
        {{ item.label }}
      </ElRadioButton>
    </ElRadioGroup>
  </div>
</template>
