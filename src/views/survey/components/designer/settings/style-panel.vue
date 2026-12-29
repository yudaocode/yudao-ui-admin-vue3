<!-- 外观面板：编辑问卷外观，可套用、删除租户主题 -->
<script lang="ts" setup>
import type { SurveyStyleConfig } from '@/api/survey/types'
import type { SurveyTemplateRespVO } from '@/api/survey/template'

import { deleteSurveyTemplate, getSimpleSurveyTemplateList } from '@/api/survey/template'
import { SurveyTemplateTypeEnum } from '@/utils/constants'
import { checkPermi } from '@/utils/permission'
import { isSameTheme, pickThemeFields, SURVEY_THEMES } from '@/views/survey/components/schema'
import { SurveyStyleForm, SurveyThemeOption } from '@/views/survey/components/style-form'

import { useDesigner } from '../composables/use-designer'

/** 租户主题，外观必填 */
interface ThemeTemplate extends SurveyTemplateRespVO {
  style: SurveyStyleConfig // 主题样式
}

defineOptions({ name: 'SurveyDesignerStylePanel' })

const emit = defineEmits<{ saveTheme: [] }>()

const message = useMessage()
const { style, updateStyle } = useDesigner()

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

/** 套用租户主题；LOGO、页脚、显示项与分页方式属于问卷自身，不随主题变化 */
function handleApplyTheme(theme: SurveyStyleConfig) {
  updateStyle({ theme: theme.theme || style.value.theme, ...pickThemeFields(theme) })
}

/** 删除租户主题；已套用的问卷不受影响 */
async function handleDeleteTheme(theme: SurveyTemplateRespVO) {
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
    <SurveyStyleForm :model-value="style" @change="updateStyle">
      <template v-if="checkPermi(['survey:template:create'])" #theme-action>
        <ElButton link type="primary" @click="emit('saveTheme')">保存当前外观</ElButton>
      </template>
      <template #themes>
        <div v-for="theme in themes" :key="theme.id" class="group relative">
          <SurveyThemeOption
            :name="theme.name"
            :theme="theme.style"
            :active="isSameTheme(style, theme.style)"
            @click="handleApplyTheme(theme.style)"
          />
          <button
            v-if="checkPermi(['survey:template:delete'])"
            type="button"
            class="absolute h-18px w-18px flex cursor-pointer items-center justify-center border-0 rounded-full bg-[var(--el-text-color-secondary)] p-0 text-[var(--el-color-white)] opacity-0 -right-6px -top-6px focus-visible:opacity-100 group-hover:opacity-100"
            :aria-label="`删除主题${theme.name}`"
            title="删除主题"
            :disabled="deleteLoading"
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
