import type { SurveyAreaNode } from '@/views/survey/components/widgets'

import { getAreaTree } from '@/api/system/area'

const areaTree = shallowRef<SurveyAreaNode[]>([]) // 设计器内共用

const areaNames = computed(() => {
  const names = new Map<string, string>()
  /** 收集行政码与名称 */
  const collect = (nodes: SurveyAreaNode[], parent = '') => {
    for (const { id, name, children } of nodes) {
      const fullName = parent ? `${parent}/${name}` : name
      names.set(String(id), fullName)
      collect(children ?? [], fullName)
    }
  }
  collect(areaTree.value)
  return names
}) // 行政码 → 完整地区名

/** 省市区数据，用于省市区题的逻辑条件 */
export function useAreas() {
  /** 加载省市区，已加载时跳过；失败后下次调用时重试 */
  async function loadAreas() {
    if (areaTree.value.length > 0) {
      return
    }
    try {
      areaTree.value = await getAreaTree()
    } catch {
      // 加载失败时没有地区选项，再次打开条件时重试
    }
  }

  return {
    areaTree,
    areaNames,
    loadAreas
  }
}
