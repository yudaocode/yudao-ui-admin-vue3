<!-- 外观面板：编辑问卷外观，可套用、删除租户主题 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { deleteSurveyTemplate, getSimpleSurveyTemplateList } from '@/api/survey/template'
import { SurveyTemplateTypeEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { isSameTheme, SURVEY_THEMES } from '@/views/survey/components/schema'
import { SurveyStyleForm, SurveyThemeOption } from '@/views/survey/components/style-form'

import { useDesigner } from '../composables/use-designer'

defineOptions({ name: 'SurveyDesignerStylePanel' })

const emit = defineEmits<{ saveTheme: [] }>()

const message = useMessage()
const { style, updateStyle } = useDesigner()

const loading = ref(false)
const themes = ref<SurveyTemplateRespVO[]>([]) // 租户主题，不含与内置主题相同的

/** 是否与内置主题相同；租户的预置模板包含一份内置主题，不重复展示 */
function isBuiltinTheme({ name, style: themeStyle }: SurveyTemplateRespVO) {
  return SURVEY_THEMES.some(
    (theme) => theme.name === name && !!themeStyle && isSameTheme(themeStyle, theme)
  )
}

/** 加载租户主题 */
async function loadThemes() {
  loading.value = true
  try {
    const list = await getSimpleSurveyTemplateList(SurveyTemplateTypeEnum.THEME)
    themes.value = list.filter((item) => item.style && !isBuiltinTheme(item))
  } finally {
    loading.value = false
  }
}

/** 套用租户主题；LOGO、页脚、显示项与分页方式属于问卷自身，不随主题变化 */
function handleApplyTheme(theme: SurveyStyleConfig) {
  updateStyle({
    theme: theme.theme,
    primaryColor: theme.primaryColor,
    progressColor: theme.progressColor,
    backgroundColor: theme.backgroundColor,
    backgroundImage: theme.backgroundImage || undefined,
    backgroundMode: theme.backgroundMode || undefined,
    headerImage: theme.headerImage || undefined,
    headerHeight: theme.headerHeight || undefined
  })
}

/** 删除租户主题；已套用的问卷不受影响 */
async function handleDeleteTheme(theme: SurveyTemplateRespVO) {
  try {
    await message.delConfirm(`确定删除主题「${theme.name}」吗？已套用的问卷不受影响。`)
  } catch {
    return
  }
  await deleteSurveyTemplate(theme.id)
  message.success('删除成功')
  await loadThemes()
}

/** 供父组件在新增主题后刷新 */
defineExpose({ reload: loadThemes })

onMounted(loadThemes)
</script>

<template>
  <ElForm v-loading="loading" label-position="top" class="style-panel" @submit.prevent>
    <SurveyStyleForm :model-value="style" @change="updateStyle">
      <template v-if="checkPermi(['survey:template:create'])" #theme-action>
        <ElButton link type="primary" @click="emit('saveTheme')">保存当前外观</ElButton>
      </template>
      <template #themes>
        <div v-for="theme in themes" :key="theme.id" class="group relative">
          <SurveyThemeOption
            :name="theme.name"
            :theme="theme.style!"
            :active="isSameTheme(style, theme.style!)"
            @click="handleApplyTheme(theme.style!)"
          />
          <button
            v-if="checkPermi(['survey:template:delete'])"
            type="button"
            class="absolute h-18px w-18px flex cursor-pointer items-center justify-center border-0 rounded-full bg-[var(--el-text-color-secondary)] p-0 text-[var(--el-color-white)] opacity-0 -right-6px -top-6px focus-visible:opacity-100 group-hover:opacity-100"
            :aria-label="`删除主题${theme.name}`"
            title="删除主题"
            @click="handleDeleteTheme(theme)"
          >
            <Icon icon="ep:close" :size="10" />
          </button>
        </div>
      </template>
    </SurveyStyleForm>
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
