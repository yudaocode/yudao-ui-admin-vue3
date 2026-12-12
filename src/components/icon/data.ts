import type { IconifyJSON } from '@iconify/vue'

import { _api } from '@iconify/vue'
import epIcons from '@iconify/json/json/ep.json'
import faIcons from '@iconify/json/json/fa.json'
import faSolidIcons from '@iconify/json/json/fa-solid.json'

/** IconSelect 可浏览的图标集 */
export interface IconSet {
  label: string // 分类标题
  prefix: string // 图标集前缀，如 ep
  icons: string[] // 完整图标名，如 ep:edit
}

/** 读取图标集中的图标名（不含别名），拼成与绑定值一致的 `prefix:name` */
function getIconNames(collection: IconifyJSON) {
  return Object.keys(collection.icons).map((name) => `${collection.prefix}:${name}`)
}

/** 与 src/plugins/svgIcon 全量注册的图标集一致，列出的图标都能离线渲染 */
export const ICON_SETS: IconSet[] = [
  { label: 'Element Plus', prefix: 'ep', icons: getIconNames(epIcons) },
  { label: 'Font Awesome 4', prefix: 'fa', icons: getIconNames(faIcons) },
  { label: 'Font Awesome 5 Solid', prefix: 'fa-solid', icons: getIconNames(faSolidIcons) }
]

/** Iconify API `/collection` 的响应，只列用到的字段 */
interface IconifyCollectionResponse {
  prefix: string
  title?: string
  uncategorized?: string[]
  categories?: Record<string, string[]>
}

/** 在线图标集 */
export interface OnlineIconSet {
  title: string // 图标集名称，如 Carbon
  icons: string[] // 完整图标名，如 carbon:add
}

const onlineIconSets = new Map<string, Promise<OnlineIconSet>>() // 图标集前缀 → 请求结果；同一图标集只请求一次，失败后移除以便重试

/**
 * 通过 Iconify API 获取图标集的全部图标名（不含别名、隐藏图标）
 *
 * 与 Icon 在线渲染共用 @iconify/vue 的 API 地址、备用节点和超时；调用方负责离线模式下不调用
 */
export function fetchOnlineIconSet(prefix: string) {
  let task = onlineIconSets.get(prefix)
  if (task) {
    return task
  }
  task = new Promise<OnlineIconSet>((resolve, reject) => {
    const uri = `/collection?prefix=${encodeURIComponent(prefix)}`
    _api.sendAPIQuery('', { type: 'custom', uri }, (data, error) => {
      const collection = data as IconifyCollectionResponse | undefined
      if (!collection?.prefix) {
        reject(new Error(`[IconSelect] 在线图标集 ${prefix} 加载失败：${String(error)}`))
        return
      }
      // 同一图标可能属于多个分类，去重后作为列表 key
      const names = new Set([
        ...(collection.uncategorized ?? []),
        ...Object.values(collection.categories ?? {}).flat()
      ])
      resolve({
        title: collection.title || prefix,
        icons: [...names].map((name) => `${prefix}:${name}`)
      })
    })
  })
  task.catch(() => onlineIconSets.delete(prefix))
  onlineIconSets.set(prefix, task)
  return task
}
