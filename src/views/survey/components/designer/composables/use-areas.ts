import type { SurveyAreaNode } from '@/views/survey/components/widgets'

import { getPublicAreaTree } from '@/api/survey/public'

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
  /** 加载省市区；接口已缓存结果，失败后下次调用时重试 */
  async function loadAreas() {
    try {
      areaTree.value = await getPublicAreaTree()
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
