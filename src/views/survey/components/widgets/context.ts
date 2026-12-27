import type { Component, ComputedRef, InjectionKey, Ref } from 'vue'

import type { SurveyQuestion } from '@/api/survey/schema'
import type { SurveySlot } from '../schema'
import type {
  SurveyAreaLoader,
  SurveyAreaNode,
  SurveyQuota,
  SurveyRendererMode,
  SurveyUploadFile
} from './types'

import { toPlainText } from '@/utils'
import { SurveyQuestionTypeEnum } from '@/utils/constants'

import { getSlotKey } from '../schema'

/** 渲染上下文，由渲染器提供，题型组件读取 */
export interface SurveyRenderContext {
  mode: ComputedRef<SurveyRendererMode>
  compact: ComputedRef<boolean> // 是否窄屏布局，按容器宽度判断
  popupContainer: Ref<HTMLElement | undefined> // 弹出层挂载点，保证主题变量对弹出层生效
  quotaMap: ComputedRef<Map<string, SurveyQuota>> // 槽位的索引键 → 余量
  heldSlotKeys: ComputedRef<Set<string>> // 修改答卷时原本已占用的槽位，满额后仍可保留
  serverTime: ComputedRef<number> // 服务端时间，毫秒时间戳
  maxUploadMb: ComputedRef<number | undefined> // 单文件上限，单位 MB
  uploadFile: ComputedRef<SurveyUploadFile | undefined>
  pendingUploads: Ref<number> // 上传中的文件数，不为 0 时不能翻页和提交
  areaTree: Ref<SurveyAreaNode[]>
  areaNames: ComputedRef<Map<string, string>> // 行政码 → 地区名
  areaState: Ref<'failed' | 'idle' | 'loading' | 'ready'>
  loadArea: () => Promise<void>
  getWidget: (type: string) => Component | undefined // 获取题型对应的组件，供子表单渲染子题
  renderHtml: (html?: string) => string // 替换引用后的富文本，答案已转义
  renderLabel: (label?: string) => string // 替换引用后的纯文本
}

/** 上下文的可选来源 */
export interface SurveyRenderContextOptions {
  mode?: () => SurveyRendererMode
  compact?: () => boolean
  popupContainer?: Ref<HTMLElement | undefined>
  quotas?: () => SurveyQuota[] | undefined
  heldSlots?: () => SurveySlot[]
  serverTime?: () => number | undefined
  maxUploadMb?: () => number | undefined
  uploadFile?: () => SurveyUploadFile | undefined
  loadAreaTree?: () => SurveyAreaLoader | undefined
}

export const SURVEY_RENDER_CONTEXT: InjectionKey<SurveyRenderContext> =
  Symbol('survey-render-context')

/** 收集地区名 */
function collectAreaNames(nodes: SurveyAreaNode[], names: Map<string, string>) {
  for (const node of nodes) {
    names.set(String(node.id), node.name)
    collectAreaNames(node.children ?? [], names)
  }
  return names
}

/** 创建渲染上下文 */
export function createRenderContext(options: SurveyRenderContextOptions = {}): SurveyRenderContext {
  const areaTree = shallowRef<SurveyAreaNode[]>([])
  const areaState = ref<'failed' | 'idle' | 'loading' | 'ready'>('idle')

  /** 加载省市区；失败后可再次调用重试 */
  async function loadArea() {
    const loader = options.loadAreaTree?.()
    if (!loader || areaState.value === 'loading' || areaState.value === 'ready') {
      return
    }
    areaState.value = 'loading'
    try {
      areaTree.value = await loader()
      areaState.value = 'ready'
    } catch {
      // 由省市区题目展示重试入口
      areaState.value = 'failed'
    }
  }

  return {
    mode: computed(() => options.mode?.() ?? 'preview'),
    compact: computed(() => options.compact?.() ?? false),
    popupContainer: options.popupContainer ?? shallowRef(),
    quotaMap: computed(
      () => new Map((options.quotas?.() ?? []).map((item) => [getSlotKey(item), item]))
    ),
    heldSlotKeys: computed(() => new Set((options.heldSlots?.() ?? []).map(getSlotKey))),
    serverTime: computed(() => options.serverTime?.() ?? Date.now()),
    maxUploadMb: computed(() => options.maxUploadMb?.()),
    uploadFile: computed(() => options.uploadFile?.()),
    pendingUploads: ref(0),
    areaTree,
    areaNames: computed(() => collectAreaNames(areaTree.value, new Map())),
    areaState,
    loadArea,
    getWidget: () => undefined,
    renderHtml: (html) => html ?? '',
    renderLabel: (label) => toPlainText(label)
  }
}

/** 获取渲染上下文；脱离渲染器单独使用时返回默认值 */
export function useRenderContext(): SurveyRenderContext {
  return inject(SURVEY_RENDER_CONTEXT, () => createRenderContext(), true)
}

/** 获取名额项的余量 */
export function getQuota(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): SurveyQuota | undefined {
  return context.quotaMap.value.get(getSlotKey({ questionKey: question.key, itemKey }))
}

/** 名额是否不可再选；修改答卷时原本占用的名额除外 */
export function isSlotUnavailable(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): boolean {
  if (context.heldSlotKeys.value.has(getSlotKey({ questionKey: question.key, itemKey }))) {
    return false
  }
  const quota = getQuota(context, question, itemKey)
  // 预约没有名额配置即不可预约，选项和矩阵没有配置表示不限
  return quota ? quota.full || quota.expired : question.type === SurveyQuestionTypeEnum.BOOKING
}

/** 名额提示：已失效、已满、已截止或余量 */
export function getSlotTip(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): string {
  const quota = getQuota(context, question, itemKey)
  if (!quota) {
    return question.type === SurveyQuestionTypeEnum.BOOKING ? '已失效' : ''
  }
  if (quota.expired) {
    return '已截止'
  }
  if (quota.full) {
    return '已满'
  }
  return quota.remain === null || quota.remain === undefined ? '' : `剩余 ${quota.remain}`
}
