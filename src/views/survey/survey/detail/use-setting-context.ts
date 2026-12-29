import type { ComputedRef, InjectionKey, Ref } from 'vue'

import type { SurveyRespVO, SurveySettingRespVO } from '@/api/survey/survey'
import type { SurveySchema } from '@/api/survey/types'
import type { SurveyQuestionOption } from '@/views/survey/utils'

import { getSurveyDraft, getSurveySetting } from '@/api/survey/survey'
import { cloneDeep, isEqual } from '@/utils'
import { checkPermi } from '@/utils/permission'
import { parseSchema } from '@/views/survey/components/schema'
import { canWriteSurvey, getQuestionOptions } from '@/views/survey/utils'

/** 设置、投放页签共用的上下文；面板只在加载成功后渲染 */
export interface SurveySettingContext {
  dirty: Ref<boolean> // 当前面板是否有未保存的修改
  survey: ComputedRef<SurveyRespVO>
  questions: ComputedRef<SurveyQuestionOption[]> // 草稿中的可答题，投放页不加载草稿，始终为空
  readonly: ComputedRef<boolean>
  save: (action: () => Promise<unknown>, draftChanged?: boolean) => Promise<void>
  saving: Ref<boolean>
  schema: ComputedRef<SurveySchema> // 草稿内容，仅设置页可用
  setting: ComputedRef<SurveySettingRespVO>
  writable: ComputedRef<boolean> // 是否有问卷的读写权限，不含菜单权限
}

const contextKey: InjectionKey<SurveySettingContext> = Symbol('survey-setting-context')

/**
 * 提供设置上下文，加载投放设置，按需加载草稿题目
 *
 * @param getSurvey 当前问卷
 * @param onSaved 保存成功后的处理，draftChanged 表示草稿内容是否一并修改
 * @param options 选项，loadDraft 表示是否加载草稿
 */
export function useSettingProvider(
  getSurvey: () => SurveyRespVO,
  onSaved: (draftChanged: boolean) => void,
  options: { loadDraft?: boolean } = {}
) {
  const message = useMessage()

  const loading = ref(false)
  const failed = ref(false)
  const saving = ref(false)
  const dirty = ref(false)
  const setting = ref<SurveySettingRespVO>()
  const schema = ref<SurveySchema>()
  const survey = computed(getSurvey)
  const writable = computed(() => canWriteSurvey(survey.value.permissionLevel))
  const readonly = computed(() => !writable.value || !checkPermi(['survey:survey:update']))

  /** 重新加载设置，按需加载草稿 */
  async function reload() {
    const data = await getSurveySetting(survey.value.id)
    if (options.loadDraft) {
      const draft = await getSurveyDraft(survey.value.id)
      schema.value = parseSchema(draft.content)
    }
    setting.value = data
  }

  /** 首次加载 */
  async function load() {
    loading.value = true
    failed.value = false
    try {
      await reload()
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  /**
   * 保存设置，成功后重新加载
   *
   * @param draftChanged 是否一并修改了草稿内容，测评规则保存在草稿中
   */
  async function save(action: () => Promise<unknown>, draftChanged = false) {
    saving.value = true
    try {
      await action()
      message.success('操作成功')
      await reload()
      onSaved(draftChanged)
    } finally {
      saving.value = false
    }
  }

  provide(contextKey, {
    dirty,
    survey,
    questions: computed(() => (schema.value ? getQuestionOptions(schema.value) : [])),
    readonly,
    save,
    saving,
    schema: computed(() => schema.value as SurveySchema),
    setting: computed(() => setting.value as SurveySettingRespVO),
    writable
  })
  return {
    dirty,
    failed,
    load,
    loading,
    readonly,
    setting
  }
}

/** 获取设置上下文 */
export function useSettingContext(): SurveySettingContext {
  const context = inject(contextKey)
  if (!context) {
    throw new Error('缺少问卷设置上下文')
  }
  return context
}

/**
 * 面板表单：跟踪是否修改，设置重新加载后重置
 *
 * @param build 从设置构造表单数据
 */
export function useSettingForm<T>(build: (setting: SurveySettingRespVO) => T) {
  const { dirty, setting } = useSettingContext()
  const formData = ref(cloneDeep(build(setting.value))) as Ref<T>
  const origin = ref(cloneDeep(formData.value)) as Ref<T>

  /** 放弃修改 */
  function resetForm() {
    formData.value = cloneDeep(build(setting.value))
    origin.value = cloneDeep(formData.value)
  }

  watch(setting, resetForm)
  watch(
    [formData, origin],
    () => {
      dirty.value = !isEqual(formData.value, origin.value)
    },
    { deep: true }
  )
  onBeforeUnmount(() => {
    dirty.value = false
  })
  return {
    formData,
    resetForm
  }
}
