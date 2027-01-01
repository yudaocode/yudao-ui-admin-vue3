import { getSimpleDictTypeList } from '@/api/system/dict/type'

const dictTypeNames = shallowRef(new Map<string, string>()) // 字典类型 → 名称，设计器内共用
let loadingTask: Promise<void> | undefined

/** 系统字典类型的名称，用于展示选项来源 */
export function useDictTypes() {
  /** 请求字典类型 */
  async function requestDictTypes() {
    try {
      const list = await getSimpleDictTypeList()
      dictTypeNames.value = new Map(list.map(({ name, type }) => [type, name]))
    } catch {
      // 加载失败时展示字典类型标识，下次需要时重试
    } finally {
      loadingTask = undefined
    }
  }

  /** 加载字典类型；已有该类型的名称时跳过，多道题同时需要时只请求一次 */
  async function loadDictTypes(type?: string) {
    if (type && !dictTypeNames.value.has(type)) {
      loadingTask ??= requestDictTypes()
      await loadingTask
    }
  }

  return {
    dictTypeNames,
    loadDictTypes
  }
}
