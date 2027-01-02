import type { ComputedRef, InjectionKey, Ref } from 'vue'

import type { SurveyRespVO, SurveySettingCollectVO } from '@/api/survey/survey'
import type { SurveyAnswerColumnRespVO } from '@/api/survey/answer'
import type { SurveyDeptSimpleRespVO, SurveyUserSimpleRespVO } from '@/api/survey/portal/answer'
import type { SurveyQuestion, SurveySchema } from '@/api/survey/types'
import type { SurveyStatisticsOverviewRespVO } from '@/api/survey/statistics'
import type { AreaNodeRespVO } from '@/api/system/area'

import type { DataView, AnswerPreset } from './utils'

import { getSurveyAnswerColumnList } from '@/api/survey/answer'
import {
  getPortalAnswerDeptSimpleList,
  getPortalAnswerUserSimpleList
} from '@/api/survey/portal/answer'
import { getSurveyStatisticsOverview } from '@/api/survey/statistics'
import { getSurveySetting, getSurveyVersion } from '@/api/survey/survey'
import { getAreaTree } from '@/api/system/area'
import { toPlainText } from '@/utils'
import { parseSchema } from '@/views/survey/components/schema'
import { mergeHistoryOptions } from '@/views/survey/utils'

const SCHEMA_BATCH_SIZE = 6 // 同时加载的版本内容数

/** 历次版本合并后的题目 */
export interface DataQuestion {
  key: string // 题目 Key
  title: string // 标题
  removed: boolean // 当前版本是否已移除
  question: SurveyQuestion // 合并后的定义，含历史版本已删除的选项、行与列
}

/** 数据页签的共享状态 */
interface DataContext {
  surveyId: ComputedRef<number> // 问卷编号
  survey: ComputedRef<SurveyRespVO> // 问卷
  overview: Ref<SurveyStatisticsOverviewRespVO | undefined> // 概览
  collectSetting: Ref<SurveySettingCollectVO | undefined> // 收集设置，决定审核、核销与切屏次数是否展示
  anonymous: ComputedRef<boolean> // 答卷是否按匿名处理，决定小时、渠道、设备与部门维度是否可用
  evaluationEnabled: ComputedRef<boolean> // 是否有版本启用了测评
  columns: Ref<SurveyAnswerColumnRespVO[]> // 答卷题目列
  exportColumns: Ref<SurveyAnswerColumnRespVO[]> // 只用于导出的列，例如微信 OpenID
  questions: ComputedRef<DataQuestion[]> // 历次版本合并后的题目
  preset: Ref<AnswerPreset | undefined> // 从其它视图带到答卷列表的筛选
  loadOverview: () => Promise<void> // 刷新概览
  loadSchemas: (versions: number[]) => Promise<void> // 加载版本内容，已加载的跳过
  getSchema: (version: number) => SurveySchema | undefined // 获取已加载的版本内容，用于展示答卷
  getChannelName: (code: string | null) => string // 渠道名称，找不到时返回渠道码；匿名答卷没有渠道，返回空串
  areas: Ref<AreaNodeRespVO[]> // 地区树，调用 loadAreas 后可用
  loadAreas: () => Promise<void> // 加载地区树，已加载时跳过
  resolveArea: (code: string) => string | undefined // 行政码转地区名
  users: Ref<SurveyUserSimpleRespVO[]> // 成员列表，调用 loadUsers 后可用
  loadUsers: () => Promise<void> // 加载成员列表，已加载时跳过
  depts: Ref<SurveyDeptSimpleRespVO[]> // 部门列表，调用 loadDepts 后可用
  loadDepts: () => Promise<void> // 加载部门列表，已加载时跳过
  navigate: (view: DataView, preset?: AnswerPreset) => void // 切换视图
}

const DATA_CONTEXT_KEY: InjectionKey<DataContext> = Symbol('survey-data-context')

/** 创建数据页签的共享状态 */
export function useDataProvider(
  props: { survey: SurveyRespVO; surveyId: number },
  onNavigate: (view: DataView) => void
) {
  const loading = ref(true) // 首次加载完成前不渲染视图
  const failed = ref(false)
  const overview = ref<SurveyStatisticsOverviewRespVO>()
  const collectSetting = shallowRef<SurveySettingCollectVO>()
  const columns = shallowRef<SurveyAnswerColumnRespVO[]>([])
  const exportColumns = shallowRef<SurveyAnswerColumnRespVO[]>([])
  const schemas = shallowReactive(new Map<number, SurveySchema>()) // 版本号 → 内容
  const areas = shallowRef<AreaNodeRespVO[]>([])
  const users = shallowRef<SurveyUserSimpleRespVO[]>([])
  const depts = shallowRef<SurveyDeptSimpleRespVO[]>([])
  const preset = ref<AnswerPreset>()

  const anonymous = computed(() => !!overview.value?.anonymous)
  const evaluationEnabled = computed(() => columns.value.some((item) => item.evaluationEnabled))
  const areaNames = computed(() => {
    const names = new Map<string, string>()
    const nodes = [...areas.value]
    while (nodes.length > 0) {
      const node = nodes.pop()!
      names.set(String(node.id), node.name)
      nodes.push(...(node.children ?? []))
    }
    return names
  })
  // 矩阵按行拆列，只有第一列带题目；当前版本的行排在前面，因此第一列的 removed 就是整道题是否已移除
  const questions = computed<DataQuestion[]>(() =>
    columns.value.flatMap(({ key, question, removed }) =>
      question ? { key, title: toPlainText(question.title), removed, question } : []
    )
  )

  const displaySchemas = computed(() => {
    const questionMap = new Map(questions.value.map((item) => [item.key, item.question]))
    return new Map(
      [...schemas].map(([version, schema]) => [
        version,
        {
          ...schema,
          questions: schema.questions.map((question) =>
            mergeHistoryOptions(question, questionMap.get(question.key))
          )
        }
      ])
    )
  }) // 版本号 → 补齐历史选项后的内容

  /** 刷新概览 */
  async function loadOverview() {
    overview.value = await getSurveyStatisticsOverview({ surveyId: props.surveyId })
  }

  /** 加载版本内容，分批请求 */
  async function loadSchemas(versionNumbers: number[]) {
    const missing = [...new Set(versionNumbers)].filter((version) => !schemas.has(version))
    for (let i = 0; i < missing.length; i += SCHEMA_BATCH_SIZE) {
      const list = await Promise.all(
        missing
          .slice(i, i + SCHEMA_BATCH_SIZE)
          .map((version) => getSurveyVersion(props.surveyId, version))
      )
      list.forEach((item) => {
        if (item) {
          schemas.set(item.version, parseSchema(item.content))
        }
      })
    }
  }

  /** 加载题目列、收集设置与概览 */
  async function load() {
    loading.value = true
    failed.value = false
    try {
      const [columnList, setting] = await Promise.all([
        getSurveyAnswerColumnList(props.surveyId),
        getSurveySetting(props.surveyId),
        loadOverview()
      ])
      collectSetting.value = setting.collect
      // 没有题型的列不是题目，只用于导出
      columns.value = columnList.filter((item) => !!item.type)
      exportColumns.value = columnList.filter((item) => !item.type)
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  /** 加载地区树 */
  async function loadAreas() {
    if (areas.value.length === 0) {
      areas.value = await getAreaTree()
    }
  }

  /** 加载成员列表 */
  async function loadUsers() {
    if (users.value.length === 0) {
      users.value = await getPortalAnswerUserSimpleList()
    }
  }

  /** 加载部门列表 */
  async function loadDepts() {
    if (depts.value.length === 0) {
      depts.value = await getPortalAnswerDeptSimpleList()
    }
  }

  /** 切换视图 */
  function navigate(view: DataView, value?: AnswerPreset) {
    preset.value = value
    onNavigate(view)
  }

  provide(DATA_CONTEXT_KEY, {
    surveyId: computed(() => props.surveyId),
    survey: computed(() => props.survey),
    overview,
    collectSetting,
    anonymous,
    evaluationEnabled,
    columns,
    exportColumns,
    questions,
    preset,
    loadOverview,
    loadSchemas,
    getSchema: (version) => displaySchemas.value.get(version),
    getChannelName: (code) =>
      overview.value?.channels.find((item) => item.code === code)?.name ?? code ?? '',
    areas,
    loadAreas,
    resolveArea: (code) => areaNames.value.get(code),
    users,
    loadUsers,
    depts,
    loadDepts,
    navigate
  })
  return {
    failed,
    load,
    loading
  }
}

/** 使用数据页签的共享状态 */
export function useDataContext(): DataContext {
  const context = inject(DATA_CONTEXT_KEY)
  if (!context) {
    throw new Error('useDataContext 必须在数据页签内使用')
  }
  return context
}
