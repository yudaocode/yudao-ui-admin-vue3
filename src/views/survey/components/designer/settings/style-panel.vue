<!-- 外观面板：编辑问卷外观，可套用、删除租户主题 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { deleteSurveyTemplate, getSimpleSurveyTemplateList } from '@/api/survey/template'
import { ImageUpload } from '@/components/upload'
import {
  SurveyLogoPositionEnum,
  SurveyPaginationModeEnum,
  SurveyTemplateTypeEnum
} from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { isSameTheme, SURVEY_THEMES } from '@/views/survey/components/schema'
import { SurveyThemeFields } from '@/views/survey/components/theme-fields'

import { useDesigner } from '../composables/use-designer'

/** 租户主题，外观必填 */
interface ThemeTemplate extends SurveyTemplateRespVO {
  style: SurveyStyleConfig // 主题样式
}

defineOptions({ name: 'SurveyDesignerStylePanel' })

const emit = defineEmits<{ saveTheme: [] }>()

const message = useMessage()
const { style, updateStyle } = useDesigner()

const SWITCH_FIELDS = [
  { key: 'showNumber', label: '题号' },
  { key: 'showProgress', label: '进度条' },
  { key: 'showTypeLabel', label: '题型标签' },
  { key: 'showDescription', label: '说明' }
] as const
const LOGO_POSITIONS: { value: string; label: string }[] = [
  { value: SurveyLogoPositionEnum.HEADER_LEFT, label: '页眉左侧' },
  { value: SurveyLogoPositionEnum.HEADER_CENTER, label: '页眉居中' },
  { value: SurveyLogoPositionEnum.HEADER_RIGHT, label: '页眉右侧' },
  { value: SurveyLogoPositionEnum.TITLE_TOP, label: '标题上方' },
  { value: SurveyLogoPositionEnum.FOOTER, label: '页脚' }
]
const PAGINATION_MODES: { value: string; label: string }[] = [
  { value: SurveyPaginationModeEnum.SINGLE, label: '不分页' },
  { value: SurveyPaginationModeEnum.PAGE, label: '按分页符' },
  { value: SurveyPaginationModeEnum.ONE_BY_ONE, label: '一题一页' }
]

let disposed = false // 组件是否已经卸载
const loading = ref(false)
const deleteLoading = ref(false)
const themes = ref<ThemeTemplate[]>([]) // 租户主题，不含与内置主题相同的

/** 是否为租户主题；预置模板中与内置主题相同的不重复展示 */
function isTenantTheme(item: SurveyTemplateRespVO): item is ThemeTemplate {
  const { name, style: themeStyle } = item
  return (
    !!themeStyle &&
    !SURVEY_THEMES.some((theme) => theme.name === name && isSameTheme(themeStyle, theme))
  )
}

/** 加载租户主题 */
async function loadThemes() {
  loading.value = true
  try {
    const list = await getSimpleSurveyTemplateList(SurveyTemplateTypeEnum.THEME)
    if (disposed) {
      return
    }
    themes.value = list.filter(isTenantTheme)
  } finally {
    loading.value = false
  }
}

/** 修改 LOGO，删除后一并移除位置设置 */
function handleLogo(value: string | string[]) {
  const url = typeof value === 'string' ? value : ''
  updateStyle(url ? { logoUrl: url } : { logoUrl: undefined, logoPosition: undefined })
}

/** 删除租户主题；已套用的问卷不受影响 */
async function handleDeleteTheme(theme: { id: number; name: string }) {
  if (deleteLoading.value) {
    return
  }
  try {
    await message.delConfirm(`确定删除主题「${theme.name}」吗？已套用的问卷不受影响。`)
  } catch {
    return
  }
  deleteLoading.value = true
  try {
    await deleteSurveyTemplate(theme.id)
    if (disposed) {
      return
    }
    message.success('删除成功')
    await loadThemes()
  } finally {
    deleteLoading.value = false
  }
}

/** 初始化 */
onMounted(loadThemes)

/** 组件卸载时，丢弃未完成的加载 */
onBeforeUnmount(() => {
  disposed = true
})

/** 供父组件在新增主题后刷新 */
defineExpose({ reload: loadThemes })
</script>

<template>
  <ElForm
    v-loading="loading || deleteLoading"
    label-position="top"
    class="style-panel"
    @submit.prevent
  >
    <SurveyThemeFields :model-value="style" :themes="themes" @change="updateStyle">
      <template v-if="checkPermi(['survey:template:create'])" #theme-action>
        <ElButton link type="primary" @click="emit('saveTheme')">保存当前外观</ElButton>
      </template>
      <template v-if="checkPermi(['survey:template:delete'])" #theme-extra="{ theme }">
        <button
          type="button"
          class="absolute h-18px w-18px flex cursor-pointer items-center justify-center border-0 rounded-full bg-[var(--el-text-color-secondary)] p-0 text-[var(--el-color-white)] opacity-0 -right-6px -top-6px focus-visible:opacity-100 group-hover:opacity-100"
          :aria-label="`删除主题${theme.name}`"
          title="删除主题"
          :disabled="deleteLoading"
          @click="handleDeleteTheme(theme)"
        >
          <Icon icon="ep:close" :size="10" />
        </button>
      </template>
    </SurveyThemeFields>
    <ElFormItem label="LOGO">
      <ImageUpload
        :model-value="style.logoUrl"
        height="60px"
        width="140px"
        directory="survey-design"
        @update:model-value="handleLogo"
      />
      <ElSelect
        v-if="style.logoUrl"
        :model-value="style.logoPosition ?? SurveyLogoPositionEnum.HEADER_LEFT"
        aria-label="LOGO 位置"
        class="mt-6px !w-140px"
        @change="(value) => updateStyle({ logoPosition: value })"
      >
        <ElOption
          v-for="item in LOGO_POSITIONS"
          :key="item.value"
          :label="item.label"
          :value="item.value"
        />
      </ElSelect>
    </ElFormItem>
    <ElFormItem label="页脚文字">
      <ElInput
        :model-value="style.footerText"
        maxlength="100"
        show-word-limit
        placeholder="选填"
        @update:model-value="(value) => updateStyle({ footerText: value || undefined }, true)"
      />
    </ElFormItem>
    <ElFormItem label="提交按钮文案">
      <ElInput
        :model-value="style.submitButtonText"
        maxlength="20"
        show-word-limit
        placeholder="默认：提交"
        @update:model-value="(value) => updateStyle({ submitButtonText: value || undefined }, true)"
      />
    </ElFormItem>
    <ElFormItem label="显示">
      <ElCheckbox
        v-for="item in SWITCH_FIELDS"
        :key="item.key"
        :model-value="style[item.key]"
        @change="(value) => updateStyle({ [item.key]: !!value })"
      >
        {{ item.label }}
      </ElCheckbox>
    </ElFormItem>
    <ElFormItem label="分页方式">
      <ElRadioGroup
        :model-value="style.paginationMode"
        @change="(value) => updateStyle({ paginationMode: value as string })"
      >
        <ElRadio v-for="item in PAGINATION_MODES" :key="item.value" :value="item.value">
          {{ item.label }}
        </ElRadio>
      </ElRadioGroup>
    </ElFormItem>
    <ElFormItem label="显示答题卡（题目导航）">
      <template #label>
        <Tooltip
          title="显示答题卡（题目导航）"
          message="开启后在分页或一题一页模式展示题号导航，方便长卷跳转"
        />
      </template>
      <ElSwitch
        :model-value="!!style.answerSheetVisible"
        @change="(value) => updateStyle({ answerSheetVisible: !!value })"
      />
    </ElFormItem>
    <ElFormItem label="题目随机排序">
      <template #label>
        <Tooltip
          title="题目随机排序"
          message="仅在正式填答和预览时生效；按分页段内乱序，分页符与图文说明的位置不变"
        />
      </template>
      <ElSwitch
        :model-value="!!style.shuffleQuestions"
        @change="(value) => updateStyle({ shuffleQuestions: !!value })"
      />
    </ElFormItem>
  </ElForm>
</template>

<style lang="scss" scoped>
.style-panel {
  :deep(.el-form-item) {
    margin-bottom: 16px;
  }

  :deep(.el-form-item__label) {
    display: block;
    width: 100%;
    padding-right: 0;
  }
}
</style>
