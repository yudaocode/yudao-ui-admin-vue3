<!-- 语言切换：启用两种及以上语言时，展示在问卷右上方 -->
<script lang="ts" setup>
import { getSurveyLocaleName } from '@/views/survey/components/schema'
import { useSurveyText } from '@/views/survey/utils'

defineOptions({ name: 'SurveyLocaleSwitch' })

defineProps<{
  locales: string[] // 可选的语言
}>()

const locale = defineModel<string>({ required: true })

const message = useMessage()
const t = useSurveyText()

/** 切换语言 */
function handleChange(value: string) {
  if (value === locale.value) {
    return
  }
  locale.value = value
  message.success(t('languageSwitched'))
}
</script>

<template>
  <div
    v-if="locales.length > 1"
    class="mx-auto box-border max-w-800px flex justify-end px-16px py-8px print:hidden"
  >
    <ElDropdown trigger="click" @command="handleChange">
      <button
        type="button"
        class="flex cursor-pointer items-center gap-4px border-0 bg-transparent p-4px text-14px text-[var(--survey-text)] leading-20px"
        :title="t('switchLanguage')"
        :aria-label="`${t('switchLanguage')}${t('comma')}${getSurveyLocaleName(locale)}`"
      >
        <Icon icon="ion:language-sharp" :size="16" />
        {{ getSurveyLocaleName(locale) }}
        <Icon icon="ep:arrow-down" :size="12" />
      </button>
      <template #dropdown>
        <ElDropdownMenu :aria-label="t('language')">
          <ElDropdownItem
            v-for="item in locales"
            :key="item"
            :command="item"
            :class="{ 'font-600': item === locale }"
            :lang="item"
          >
            {{ getSurveyLocaleName(item) }}
          </ElDropdownItem>
        </ElDropdownMenu>
      </template>
    </ElDropdown>
  </div>
</template>
