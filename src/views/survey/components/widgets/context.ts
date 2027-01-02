import type { Component, ComputedRef, InjectionKey, Ref } from 'vue'

import type { SurveyDeptSimpleRespVO, SurveyUserSimpleRespVO } from '@/api/survey/portal/answer'
import type { SurveyQuestion } from '@/api/survey/types'
import type { SurveyTranslator } from '@/views/survey/utils/fill-i18n'
import type { SurveyOcrFillItem } from '@/views/survey/utils'
import type { SurveySlot } from '../schema'
import type {
  SurveyAreaLoader,
  SurveyAreaNode,
  SurveyDeptLoader,
  SurveyOptionSearcher,
  SurveyQuota,
  SurveyRendererMode,
  SurveySmsSender,
  SurveyUploadFile,
  SurveyUserLoader,
  SurveyVoteStats
} from './types'

import { toPlainText } from '@/utils'
import {
  SurveyOptionQuotaTypeEnum,
  SurveyQuestionTypeEnum,
  SurveyQuotaFullStrategyEnum
} from '@/utils/constants'
import { useSurveyText } from '@/views/survey/utils/fill-i18n'

import { getQuotaFullText, getSlotKey, splitCrossKey } from '../schema'

/** 按需加载的列表 */
export interface SurveyLazyList<T> {
  list: Ref<T[]>
  state: Ref<'failed' | 'idle' | 'loading' | 'ready'>
  available: ComputedRef<boolean> // 当前页面是否提供了加载方法
  load: () => Promise<void> // 加载列表；失败后可再次调用重试
}

/** 渲染上下文，由渲染器提供，题型组件读取 */
export interface SurveyRenderContext {
  t: SurveyTranslator // 获取填写端文案
  mode: ComputedRef<SurveyRendererMode>
  compact: ComputedRef<boolean> // 是否窄屏布局，按容器宽度判断
  popupContainer: Ref<HTMLElement | undefined> // 弹出层挂载点，保证主题变量对弹出层生效
  quotaMap: ComputedRef<Map<string, SurveyQuota>> // 槽位的索引键 → 余量
  heldSlotKeys: ComputedRef<Set<string>> // 修改答卷时原本已占用的槽位，满额后仍可保留
  crossFullSlotKeys: ComputedRef<Set<string>> // 与其它题目的当前选择组合后，交叉配额已满的选项槽位
  serverTime: ComputedRef<number> // 服务端时间，毫秒时间戳
  maxUploadMb: ComputedRef<number | undefined> // 单文件上限，单位 MB
  uploadFile: ComputedRef<SurveyUploadFile | undefined>
  pendingUploads: Ref<number> // 上传中的文件数，不为 0 时不能翻页和提交
  areaTree: Ref<SurveyAreaNode[]>
  areaNames: ComputedRef<Map<string, string>> // 行政码 → 地区名
  areaState: SurveyLazyList<SurveyAreaNode>['state']
  loadArea: () => Promise<void>
  users: SurveyLazyList<SurveyUserSimpleRespVO> // 可选成员，免登录页面不提供
  depts: SurveyLazyList<SurveyDeptSimpleRespVO> // 可选部门，免登录页面不提供
  voteStats: ComputedRef<SurveyVoteStats | undefined>
  searchOptions: ComputedRef<SurveyOptionSearcher | undefined> // 搜索外部选项，没有提供时只在已加载的选项中搜索
  sendSmsCode: ComputedRef<SurveySmsSender | undefined>
  smsCodes: Ref<Record<string, string>> // 已填写的短信验证码，题目 Key → 验证码
  smsSentTimes: Ref<Record<string, number>> // 短信验证码的发送时间，翻页后仍可继续倒计时
  ocrEnabled: ComputedRef<boolean> // 是否展示识图按钮
  recognizeOcr: (questionKey: string, file: File) => Promise<SurveyOcrFillItem[]> // 识别图片并回填，返回已回填的题目
  checkQuestion: (questionKey: string) => void // 立即校验单题并展示错误，用于扫码回填等不经过键盘输入的场景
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
  selectedKeys?: (questionKey: string) => string[] // 题目当前选中的选项，不可见时为空
  serverTime?: () => number | undefined
  maxUploadMb?: () => number | undefined
  uploadFile?: () => SurveyUploadFile | undefined
  loadAreaTree?: () => SurveyAreaLoader | undefined
  loadUserList?: () => SurveyUserLoader | undefined
  loadDeptList?: () => SurveyDeptLoader | undefined
  voteStats?: () => SurveyVoteStats | undefined
  searchOptions?: () => SurveyOptionSearcher | undefined
  sendSmsCode?: () => SurveySmsSender | undefined
  smsCodes?: Ref<Record<string, string>>
  ocrEnabled?: () => boolean
  recognizeOcr?: (questionKey: string, file: File) => Promise<SurveyOcrFillItem[]>
  checkQuestion?: (questionKey: string) => void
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

/** 创建按需加载的列表，同一渲染器内只加载一次 */
function createLazyList<T>(getLoader: () => (() => Promise<T[]>) | undefined): SurveyLazyList<T> {
  const list: Ref<T[]> = shallowRef([])
  const state = ref<'failed' | 'idle' | 'loading' | 'ready'>('idle')

  /** 加载列表；失败后可再次调用重试 */
  async function load() {
    const loader = getLoader()
    if (!loader || state.value === 'loading' || state.value === 'ready') {
      return
    }
    state.value = 'loading'
    try {
      list.value = await loader()
      state.value = 'ready'
    } catch {
      // 由使用该列表的题目展示重试入口
      state.value = 'failed'
    }
  }

  return {
    list,
    state,
    available: computed(() => !!getLoader()),
    load
  }
}

/** 获取交叉配额已满的选项槽位：一道题已选中组合中的选项时，另一道题对应的选项不可再选；修改答卷时原本占用的组合除外 */
function getCrossFullSlotKeys(
  quotas: SurveyQuota[],
  heldSlotKeys: Set<string>,
  getSelectedKeys: (questionKey: string) => string[]
): Set<string> {
  const result = new Set<string>()
  for (const quota of quotas) {
    if (
      quota.type !== SurveyOptionQuotaTypeEnum.CROSS ||
      !quota.full ||
      quota.fullStrategy !== SurveyQuotaFullStrategyEnum.DISABLE_OPTION
    ) {
      continue
    }
    const questionKeys = splitCrossKey(quota.questionKey)
    const optionKeys = splitCrossKey(quota.itemKey)
    if (!questionKeys || !optionKeys) {
      continue
    }
    const slotKeys = questionKeys.map((questionKey, index) =>
      getSlotKey({ questionKey, itemKey: optionKeys[index] })
    )
    if (slotKeys.every((slotKey) => heldSlotKeys.has(slotKey))) {
      continue
    }
    questionKeys.forEach((questionKey, index) => {
      if (getSelectedKeys(questionKey).includes(optionKeys[index])) {
        result.add(slotKeys[1 - index])
      }
    })
  }
  return result
}

/** 创建渲染上下文 */
export function createRenderContext(options: SurveyRenderContextOptions = {}): SurveyRenderContext {
  const area = createLazyList<SurveyAreaNode>(() => options.loadAreaTree?.())
  const heldSlotKeys = computed(() => new Set((options.heldSlots?.() ?? []).map(getSlotKey)))

  return {
    t: useSurveyText(),
    mode: computed(() => options.mode?.() ?? 'preview'),
    compact: computed(() => options.compact?.() ?? false),
    popupContainer: options.popupContainer ?? shallowRef(),
    quotaMap: computed(
      () => new Map((options.quotas?.() ?? []).map((item) => [getSlotKey(item), item]))
    ),
    heldSlotKeys,
    crossFullSlotKeys: computed(() =>
      getCrossFullSlotKeys(
        options.quotas?.() ?? [],
        heldSlotKeys.value,
        (questionKey) => options.selectedKeys?.(questionKey) ?? []
      )
    ),
    serverTime: computed(() => options.serverTime?.() ?? Date.now()),
    maxUploadMb: computed(() => options.maxUploadMb?.()),
    uploadFile: computed(() => options.uploadFile?.()),
    pendingUploads: ref(0),
    areaTree: area.list,
    areaNames: computed(() => collectAreaNames(area.list.value, new Map())),
    areaState: area.state,
    loadArea: area.load,
    users: createLazyList(() => options.loadUserList?.()),
    depts: createLazyList(() => options.loadDeptList?.()),
    voteStats: computed(() => options.voteStats?.()),
    searchOptions: computed(() => options.searchOptions?.()),
    sendSmsCode: computed(() => options.sendSmsCode?.()),
    smsCodes: options.smsCodes ?? shallowRef({}),
    smsSentTimes: shallowRef({}),
    ocrEnabled: computed(() => options.ocrEnabled?.() ?? false),
    recognizeOcr: async (questionKey, file) =>
      (await options.recognizeOcr?.(questionKey, file)) ?? [],
    checkQuestion: (questionKey) => options.checkQuestion?.(questionKey),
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

/** 选项与其它题目当前选择的组合名额是否已满 */
export function isCrossFull(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): boolean {
  return context.crossFullSlotKeys.value.has(getSlotKey({ questionKey: question.key, itemKey }))
}

/** 名额是否不可再选；修改答卷时原本占用的名额除外 */
export function isSlotUnavailable(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): boolean {
  if (isCrossFull(context, question, itemKey)) {
    return true
  }
  if (context.heldSlotKeys.value.has(getSlotKey({ questionKey: question.key, itemKey }))) {
    return false
  }
  const quota = getQuota(context, question, itemKey)
  // 预约没有名额配置即不可预约，选项和矩阵没有配置表示不限
  return quota ? quota.full || quota.expired : question.type === SurveyQuestionTypeEnum.BOOKING
}

/** 名额提示：已失效、满额提示、已截止或余量 */
export function getSlotTip(
  context: SurveyRenderContext,
  question: SurveyQuestion,
  itemKey: string
): string {
  if (isCrossFull(context, question, itemKey)) {
    return getQuotaFullText(question) || context.t('slotFull')
  }
  const quota = getQuota(context, question, itemKey)
  if (!quota) {
    return question.type === SurveyQuestionTypeEnum.BOOKING ? context.t('slotInvalid') : ''
  }
  if (quota.expired) {
    return context.t('slotExpired')
  }
  if (quota.full) {
    return getQuotaFullText(question) || context.t('slotFull')
  }
  return quota.remain === null || quota.remain === undefined
    ? ''
    : context.t('slotRemain', { count: quota.remain })
}
