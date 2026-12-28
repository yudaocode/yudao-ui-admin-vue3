/*
 * @Author: chengsl
 * @Date: 2023-02-24 09:40:13
 * @LastEditors: qianlishi qianlishi@anji-plus.com
 * @LastEditTime: 2023-03-24 14:01:08
 * @Description: 各联动组件的参数配置 参数paramsKey的值具体封装时再改
 */
import type { ComponentLinkage, LinkageParam, LinkageTarget } from './linkage-state'

import { useEventBus } from '@/hooks/event/useEventBus'

// 联动事件走宿主的事件总线；事件名 bus_源编号_目标编号，只带一个负载
const bus = useEventBus()

/** 联动消息：源组件按 paramsKey 取出的值，或按钮、表单类组件主动发送的当前数据 */
export type LinkageMessage = Record<string, any> | undefined

/** 组件作为联动目标时，接收消息的两个方法（按需提供） */
export interface LinkageTargetHandlers {
  setOptionsData?: (e: LinkageMessage, paramsConfig: LinkageParam[]) => void
  setFormData?: (paramsConfig: LinkageParam[]) => void
}

/** 可作联动源的组件及其发送的参数键（code 对应组件 widgetCode） */
interface LinkageParamsConfigItem {
  name: string
  code: string
  paramsKey: string[]
}

const linkageParamsConfig: LinkageParamsConfigItem[] = [
  { name: '下拉框', code: 'widget-select', paramsKey: ['label', 'value'] },
  { name: '输入框', code: 'widget-input', paramsKey: ['value'] },
  { name: '时间筛选器', code: 'widget-form-time', paramsKey: ['startTime', 'endTime'] },
  { name: '日历', code: 'widget-calendar', paramsKey: ['date'] },
  { name: '柱图', code: 'widget-barchart', paramsKey: ['name', 'value'] },
  { name: '柱图-渐变色', code: 'widget-gradient-color-barchart', paramsKey: ['name', 'value'] },
  { name: '折线图', code: 'widget-linechart', paramsKey: ['name', 'value'] },
  { name: '百分比图', code: 'widgetPiePercentageChart', paramsKey: ['value'] },
  { name: '饼图', code: 'widget-piechart', paramsKey: ['name', 'value'] },
  { name: '南丁格尔玫瑰图', code: 'WidgetPieNightingaleRoseArea', paramsKey: ['name', 'value'] },
  // 按钮发送的键来自它要联动的组件所需的参数
  { name: '按钮', code: 'widget-button', paramsKey: [] }
]

/** 按组件编码取联动参数配置 */
export const getOneConfigByCode = (code: string) => {
  return linkageParamsConfig.find((item) => item.code === code)
}

/**
 * 源组件主动发送（下拉框、输入框、时间筛选器、日历、按钮）：同一份数据发给每个联动目标
 *
 * @param linkageArr 本组件的联动目标
 * @param currentData 发送的数据
 */
export const sendLinkageMessage = (linkageArr: LinkageTarget[], currentData: LinkageMessage) => {
  linkageArr.forEach((item) => {
    bus.emit(`bus_${item.originId}_${item.targetId}`, currentData)
  })
}

/**
 * 源组件（图表）被点击：按组件编码配置的 paramsKey 从点击参数里取值，没配置的发 name、value
 *
 * @param linkageArr 本组件的联动目标
 * @param widgetCode 本组件的 widgetCode
 * @param params ECharts 点击事件参数
 */
export const sendChartLinkageMessage = (
  linkageArr: LinkageTarget[],
  widgetCode: string,
  params: Record<string, any>
) => {
  linkageArr.forEach((item) => {
    let message: Record<string, any> = {}
    const widgetConfig = getOneConfigByCode(widgetCode)
    if (widgetConfig && widgetConfig.paramsKey.length) {
      // 动态加载各组件的参数来封装
      widgetConfig.paramsKey.forEach((key) => {
        message[key] = params[key]
      })
    } else {
      message = {
        name: params.name,
        value: params.value
      }
    }
    bus.emit(`bus_${item.originId}_${item.targetId}`, message)
  })
}

/**
 * 图表点击动作（setup.clickAction）：除联动外，点击时可跳转链接或在弹窗中打开链接，只在预览（后台预览、匿名分享）中执行。
 * 没配置或为 none 时不执行，原有联动不变
 */
export const CLICK_ACTION = {
  NONE: 'none', // 不执行
  LINK: 'link', // 跳转链接
  DIALOG: 'dialog' // 弹窗中打开链接
} as const

/** 点击动作的目标地址里可代入的点击值：{name} 名称（类目）、{value} 数值、{seriesName} 系列名 */
const CLICK_URL_PARAM_PATTERN = /\{(name|value|seriesName)\}/g

/**
 * 按配置的目标地址和点击参数生成要打开的地址。
 * 占位符替换为编码后的点击值（没有值时为空）；相对地址按当前页面解析。
 * 只允许 http、https（含同站的相对路径），其余协议（javascript:、data: 等）或无法解析时返回空串，不打开
 *
 * @param template 目标地址，如 /report/aj/share-link/xxx?region={name}
 * @param params ECharts 点击事件参数
 */
export const buildClickActionUrl = (template: unknown, params: Record<string, any>) => {
  if (typeof template !== 'string' || !template.trim()) {
    return ''
  }
  const text = template.trim().replace(CLICK_URL_PARAM_PATTERN, (_, key) => {
    const value = params[key]
    return value === null || value === undefined ? '' : encodeURIComponent(String(value))
  })
  let url: URL
  try {
    url = new URL(text, window.location.href)
  } catch {
    return ''
  }
  return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : ''
}

/**
 * 目标组件监听发给本组件的联动消息（每个源只取第一条指向本组件的联动）
 *
 * 须在组件的 setup 或 mounted 里同步调用：监听经 useEventBus 登记在组件自己的作用域上，组件卸载时只移除本组件的回调
 *
 * @param setup 本组件的 setup（读 widgetId、widgetCode）
 * @param allComponentLinkage 所有组件的联动配置
 * @param handlers 本组件接收消息的方法；按钮还要用 setFormData 接收要校验的参数
 */
export const listenLinkageMessage = (
  setup: Record<string, any>,
  allComponentLinkage: ComponentLinkage[],
  handlers: LinkageTargetHandlers
) => {
  if (!allComponentLinkage || !allComponentLinkage.length) {
    return
  }
  // 逐个源组件，找指向本组件的联动
  allComponentLinkage.forEach((item) => {
    if (item.index === -1 || !item.linkageArr.length) {
      return
    }
    const target = item.linkageArr.find((obj) => obj.targetId === setup.widgetId)
    if (!target) {
      return
    }
    // 按钮要拿到联动参数，点击时校验对应的表单是否已填
    if (setup.widgetCode === 'widget-button') {
      handlers.setFormData!(target.paramsConfig)
    }
    const eventName = `bus_${target.originId}_${target.targetId}`
    useEventBus({
      name: eventName,
      callback: (e) => {
        // 宿主的事件总线（mitt）逐个同步调用处理函数，一个目标抛错会让同一源的后续目标收不到消息，所以每个目标自己兜底
        try {
          if (typeof handlers.setOptionsData === 'function') {
            handlers.setOptionsData(e, target.paramsConfig)
          }
        } catch (err) {
          console.error('联动目标处理消息失败', eventName, err)
        }
      }
    })
  })
}
