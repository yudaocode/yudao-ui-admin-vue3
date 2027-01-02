<!-- 多语言：选择问卷启用的语言，并对照原文填写译文 -->
<script lang="ts" setup>
import type { SurveyI18nConfig } from '@/api/survey/types'

import type { TranslationField, TranslationGroup } from '../utils'

import { toPlainText } from '@/utils'
import {
  getSurveyLocaleName,
  isSameLocale,
  SURVEY_DEFAULT_LOCALE,
  SURVEY_LOCALE_OPTIONS,
  SURVEY_LOCALE_REGEX,
  SURVEY_MAX_LOCALES
} from '@/views/survey/components/schema'

import PlainInput from '../common/plain-input.vue'
import { useDesigner } from '../composables/use-designer'
import { useRichText } from '../composables/use-rich-text'
import {
  buildTranslation,
  getTranslationGroups,
  isRichText,
  isTranslated,
  readTranslations
} from '../utils'

defineOptions({ name: 'SurveyDesignerI18nDialog' })

const PAGE_SIZE = 20 // 每页展示的题目数，避免题目较多时一次渲染过多输入框

const message = useMessage()
const { document, i18n, updateI18n } = useDesigner()
const openRichText = useRichText()

const dialogVisible = ref(false)
const defaultLocale = ref(SURVEY_DEFAULT_LOCALE)
const targetLocales = ref<string[]>([]) // 需要翻译的语言，不含默认语言
const newLocale = ref('') // 待添加的语言
const activeLocale = ref('') // 正在翻译的语言
const translations = ref<Record<string, Record<string, string>>>({}) // 语言代码 → 文案标识 → 译文
const groups = shallowRef<TranslationGroup[]>([])
const pageNo = ref(1)

const fields = computed(() => groups.value.flatMap((group) => group.fields))
const pageGroups = computed(() =>
  groups.value.slice((pageNo.value - 1) * PAGE_SIZE, pageNo.value * PAGE_SIZE)
)
const values = computed(() => translations.value[activeLocale.value] ?? {}) // 当前语言的译文
const translatedCount = computed(
  () => fields.value.filter(({ id }) => isTranslated(values.value[id])).length
)
const full = computed(() => targetLocales.value.length + 1 >= SURVEY_MAX_LOCALES) // 语言数量是否已达上限
const defaultOptions = computed(() => getLocaleOptions(defaultLocale.value, targetLocales.value))
const targetOptions = computed(() =>
  getLocaleOptions('', [defaultLocale.value, ...targetLocales.value])
)

/** 获取可选的内置语言，排除已使用的；当前值不是内置语言时补充到列表 */
function getLocaleOptions(current: string, usedLocales: string[]) {
  const options = SURVEY_LOCALE_OPTIONS.filter(
    ({ value }) => !usedLocales.some((locale) => isSameLocale(locale, value))
  )
  return current && !options.some(({ value }) => value === current)
    ? [{ label: getSurveyLocaleName(current), value: current }, ...options]
    : options
}

/** 统一语言代码的写法：语言小写，两位的地区大写；内置语言使用内置的写法 */
function normalizeLocale(value: string): string {
  const option = SURVEY_LOCALE_OPTIONS.find((item) => isSameLocale(item.value, value))
  if (option) {
    return option.value
  }
  const [language, region] = value.split('-')
  const regionText = region?.length === 2 ? region.toUpperCase() : region
  return [language.toLowerCase(), regionText].filter(Boolean).join('-')
}

/** 校验新选择的语言，返回统一写法后的代码；不合法时提示并返回空 */
function parseLocale(value: string, usedLocales: string[]): string {
  const text = value.trim()
  if (!SURVEY_LOCALE_REGEX.test(text)) {
    message.warning('语言代码格式不正确，例如：en-US、pt-BR、th')
    return ''
  }
  if (usedLocales.some((locale) => isSameLocale(locale, text))) {
    message.warning('该语言已添加')
    return ''
  }
  return normalizeLocale(text)
}

/** 打开弹窗，载入当前问卷的文案与译文 */
function open() {
  const locale = i18n.value?.defaultLocale || SURVEY_DEFAULT_LOCALE
  groups.value = getTranslationGroups(document.value)
  defaultLocale.value = locale
  targetLocales.value = (i18n.value?.locales ?? []).filter((item) => !isSameLocale(item, locale))
  translations.value = Object.fromEntries(
    targetLocales.value.map((item) => [item, readTranslations(i18n.value, item, fields.value)])
  )
  activeLocale.value = targetLocales.value[0] ?? ''
  newLocale.value = ''
  pageNo.value = 1
  dialogVisible.value = true
}

/** 修改默认语言，即问卷原文的语言 */
function handleDefaultChange(value: string) {
  const locale = parseLocale(value, targetLocales.value)
  if (locale) {
    defaultLocale.value = locale
  }
}

/** 添加目标语言 */
function handleAdd(value: string) {
  newLocale.value = ''
  if (!value) {
    return
  }
  const locale = parseLocale(value, [defaultLocale.value, ...targetLocales.value])
  if (locale) {
    targetLocales.value.push(locale)
    translations.value[locale] = {}
    activeLocale.value = locale
  }
}

/** 移除目标语言；已有译文时先确认 */
async function handleRemove(locale: string) {
  if (Object.values(translations.value[locale] ?? {}).some(isTranslated)) {
    try {
      await message.confirm(
        `移除「${getSurveyLocaleName(locale)}」会一并删除已填写的译文，确定移除吗？`
      )
    } catch {
      return
    }
  }
  targetLocales.value = targetLocales.value.filter((item) => item !== locale)
  delete translations.value[locale]
  if (activeLocale.value === locale) {
    activeLocale.value = targetLocales.value[0] ?? ''
  }
}

/** 更新译文 */
function handleInput(field: TranslationField, value: string) {
  translations.value[activeLocale.value] = { ...values.value, [field.id]: value }
}

/** 使用富文本编辑译文；没有译文时从原文开始，便于保留排版 */
function handleRichEdit(field: TranslationField) {
  const locale = activeLocale.value
  openRichText({
    title: `${field.name}（${getSurveyLocaleName(locale)}）`,
    value: values.value[field.id] || field.source,
    maxLength: field.maxLength,
    onConfirm: (html) => {
      translations.value[locale] = { ...translations.value[locale], [field.id]: html }
    }
  })
}

/** 校验译文长度，不合法时切换到对应语言并提示 */
function validateLength(): boolean {
  for (const locale of targetLocales.value) {
    const field = fields.value.find(
      ({ id, maxLength }) => maxLength && (translations.value[locale][id] ?? '').length > maxLength
    )
    if (field) {
      activeLocale.value = locale
      pageNo.value = 1 // 只有问卷信息限制长度，固定在第一页
      message.warning(`${field.name}的译文不能超过 ${field.maxLength} 个字符`)
      return false
    }
  }
  return true
}

/** 确定，写回草稿；只有简体中文原文时不保存多语言配置 */
function handleConfirm() {
  if (!validateLength()) {
    return
  }
  dialogVisible.value = false
  if (targetLocales.value.length === 0 && defaultLocale.value === SURVEY_DEFAULT_LOCALE) {
    updateI18n(undefined)
    return
  }
  const config: SurveyI18nConfig = {
    defaultLocale: defaultLocale.value,
    locales: [defaultLocale.value, ...targetLocales.value],
    translations: Object.fromEntries(
      targetLocales.value.map((locale) => [
        locale,
        buildTranslation(translations.value[locale], fields.value)
      ])
    )
  }
  updateI18n(config)
}

/** 供父组件打开多语言弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="多语言" width="960">
    <!-- 语言设置 -->
    <div class="flex flex-wrap items-center gap-x-24px gap-y-12px">
      <div class="flex items-center gap-8px">
        <span class="flex-none">默认语言</span>
        <ElSelect
          :model-value="defaultLocale"
          filterable
          allow-create
          default-first-option
          class="!w-200px"
          aria-label="默认语言"
          @update:model-value="handleDefaultChange"
        >
          <ElOption
            v-for="item in defaultOptions"
            :key="item.value"
            :label="`${item.label}（${item.value}）`"
            :value="item.value"
          />
        </ElSelect>
      </div>
      <div class="flex items-center gap-8px">
        <span class="flex-none">添加语言</span>
        <ElSelect
          :model-value="newLocale"
          filterable
          allow-create
          default-first-option
          :disabled="full"
          :placeholder="full ? `最多启用 ${SURVEY_MAX_LOCALES} 种语言` : '选择或输入语言代码'"
          class="!w-220px"
          aria-label="添加语言"
          @update:model-value="handleAdd"
        >
          <ElOption
            v-for="item in targetOptions"
            :key="item.value"
            :label="`${item.label}（${item.value}）`"
            :value="item.value"
          />
        </ElSelect>
      </div>
    </div>
    <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
      默认语言是问卷原文使用的语言。答卷、统计与导出始终使用原文，不受填写者选择的语言影响。
    </div>

    <ElEmpty v-if="!activeLocale" :image-size="80" description="添加语言后在这里填写译文" />
    <template v-else>
      <ElTabs
        v-model="activeLocale"
        closable
        class="mt-8px"
        @tab-remove="(name) => handleRemove(String(name))"
      >
        <ElTabPane
          v-for="locale in targetLocales"
          :key="locale"
          :label="getSurveyLocaleName(locale)"
          :name="locale"
        />
      </ElTabs>
      <div class="mb-8px text-13px text-[var(--el-text-color-secondary)]" aria-live="polite">
        已填 {{ translatedCount }} / {{ fields.length }} 项，留空项将自动显示默认语言
      </div>

      <!-- 译文对照 -->
      <div
        class="grid grid-cols-2 gap-16px border-b border-[var(--el-border-color-lighter)] pb-8px pr-12px font-600"
      >
        <span>{{ getSurveyLocaleName(defaultLocale) }}（原文）</span>
        <span>{{ getSurveyLocaleName(activeLocale) }}</span>
      </div>
      <ElScrollbar max-height="50vh">
        <section v-for="group in pageGroups" :key="group.key" class="pt-12px">
          <h4 class="m-0 mb-8px truncate text-14px font-600">{{ group.title }}</h4>
          <div
            v-for="field in group.fields"
            :key="`${activeLocale}/${field.id}`"
            class="grid grid-cols-2 gap-16px py-6px pr-12px"
          >
            <div class="min-w-0">
              <div class="text-12px text-[var(--el-text-color-secondary)]">{{ field.name }}</div>
              <div class="whitespace-pre-wrap break-words leading-20px">
                {{ field.html ? toPlainText(field.source) || '图片或表格' : field.source }}
              </div>
            </div>
            <div class="min-w-0 flex items-center gap-8px">
              <ElInput
                v-if="!field.html"
                :model-value="values[field.id] ?? ''"
                :maxlength="field.maxLength"
                :aria-label="field.name"
                @update:model-value="handleInput(field, $event)"
              />
              <!-- 带排版的文案只能用富文本编辑，避免丢失格式 -->
              <div
                v-else-if="isRichText(values[field.id]) || isRichText(field.source)"
                class="min-w-0 flex-1 truncate"
                :class="{ 'text-[var(--el-text-color-placeholder)]': !values[field.id] }"
              >
                {{
                  toPlainText(values[field.id]) ||
                  (isTranslated(values[field.id]) ? '图片或表格' : '未翻译')
                }}
              </div>
              <PlainInput
                v-else
                class="flex-1"
                :model-value="values[field.id]"
                multiline
                :aria-label="field.name"
                @update:model-value="handleInput(field, $event)"
              />
              <ElButton
                v-if="field.html"
                link
                type="primary"
                class="flex-none"
                @click="handleRichEdit(field)"
              >
                富文本
              </ElButton>
            </div>
          </div>
        </section>
      </ElScrollbar>
      <ElPagination
        v-if="groups.length > PAGE_SIZE"
        v-model:current-page="pageNo"
        :page-size="PAGE_SIZE"
        :total="groups.length"
        layout="prev, pager, next"
        class="mt-12px justify-end"
      />
    </template>
    <template #footer>
      <ElButton type="primary" @click="handleConfirm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
