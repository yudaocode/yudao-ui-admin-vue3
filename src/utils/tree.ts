interface TreeHelperConfig {
  id: string
  children: string
  pid: string
}

interface TreeNode {
  [key: string]: any
  children?: TreeNode[]
}

const DEFAULT_CONFIG: TreeHelperConfig = {
  id: 'id',
  children: 'children',
  pid: 'pid'
}
export const defaultProps = {
  children: 'children',
  label: 'name',
  value: 'id',
  isLeaf: 'leaf',
  emitPath: false // 用于 cascader 组件：在选中节点改变时，是否返回由该节点所在的各级菜单的值所组成的数组，若设置 false，则只返回该节点的值
}

const getConfig = (config: Partial<TreeHelperConfig>) => Object.assign({}, DEFAULT_CONFIG, config)

export const treeToList = <T = any>(tree: any, config: Partial<TreeHelperConfig> = {}): T => {
  config = getConfig(config)
  const { children } = config
  const result: any = [...tree]
  for (let i = 0; i < result.length; i++) {
    if (!result[i][children!]) {
      continue
    }
    result.splice(i + 1, 0, ...result[i][children!])
  }
  return result
}

/** 查找首个满足条件的节点 */
export const findNode = <T = any>(
  tree: any,
  func: Fn,
  config: Partial<TreeHelperConfig> = {}
): T | null => {
  config = getConfig(config)
  const { children } = config
  const list = [...tree]
  for (const node of list) {
    if (func(node)) {
      return node
    }
    node[children!] && list.push(...node[children!])
  }
  return null
}

/** 查找首个满足条件节点的路径 */
export const findPath = <T = any>(
  tree: any,
  func: Fn,
  config: Partial<TreeHelperConfig> = {}
): T | T[] | null => {
  config = getConfig(config)
  const path: T[] = []
  const list = [...tree]
  const visitedSet = new Set()
  const { children } = config
  while (list.length) {
    const node = list[0]
    if (visitedSet.has(node)) {
      path.pop()
      list.shift()
    } else {
      visitedSet.add(node)
      node[children!] && list.unshift(...node[children!])
      path.push(node)
      if (func(node)) {
        return path
      }
    }
  }
  return null
}

/** 按条件过滤树节点 */
export const filter = <T = any>(
  tree: T[],
  func: (n: T) => boolean,
  config: Partial<TreeHelperConfig> = {}
): T[] => {
  config = getConfig(config)
  const children = config.children as string

  function listFilter(list: T[]) {
    return list
      .map((node: any) => ({ ...node }))
      .filter((node) => {
        node[children] = node[children] && listFilter(node[children])
        return func(node) || (node[children] && node[children].length)
      })
  }

  return listFilter(tree)
}

/**
 * 递归遍历树结构
 * @param treeDatas 树
 * @param callBack 回调
 * @param parentNode 父节点
 */
export const eachTree = (treeDatas: any[], callBack: Fn, parentNode = {}) => {
  treeDatas.forEach((element) => {
    const newNode = callBack(element, parentNode) || element
    if (element.children) {
      eachTree(element.children, callBack, newNode)
    }
  })
}

/**
 * 构造树型结构数据
 *
 * 父节点不在 data 里的节点即为根（如 parentId 为 0）；编号按原值建立关系，不转 Number。
 * 会改写传入节点的 children：有子节点时写入子节点数组，叶子节点写入 undefined，同一批节点可重复构树
 *
 * @param data 数据源
 * @param id id 字段，默认 'id'
 * @param parentId 父节点字段，默认 'parentId'
 * @param children 孩子节点字段，默认 'children'
 */
export function handleTree<T>(data: T[], id?: string, parentId?: string, children?: string): T[]
export function handleTree(
  data: TreeNode[],
  id = 'id',
  parentId = 'parentId',
  children = 'children'
): TreeNode[] {
  if (!Array.isArray(data)) {
    console.warn('data must be an array')
    return []
  }
  const childrenListMap: Record<number | string, TreeNode[]> = {}
  const nodeIds: Record<number | string, TreeNode> = {}
  const tree: TreeNode[] = []

  // 1. 数据预处理
  // 1.1 第一次遍历，生成 childrenListMap 和 nodeIds 映射
  for (const d of data) {
    const pId = d[parentId]
    if (childrenListMap[pId] === undefined) {
      childrenListMap[pId] = []
    }
    nodeIds[d[id]] = d
    childrenListMap[pId].push(d)
  }
  // 1.2 第二次遍历，找出根节点
  for (const d of data) {
    if (nodeIds[d[parentId]] === undefined) {
      tree.push(d)
    }
  }

  // 2. 构建树结构：递归构建子节点
  const adaptToChildrenList = (node: TreeNode): void => {
    // 叶子节点写入 undefined，清掉上次构树留下的 children
    node[children] = childrenListMap[node[id]]
    if (node[children]) {
      // 递归处理子节点
      for (const child of node[children]) {
        adaptToChildrenList(child)
      }
    }
  }

  // 3. 从根节点开始构建完整树
  for (const rootNode of tree) {
    adaptToChildrenList(rootNode)
  }
  return tree
}

/**
 * 获取节点的完整结构
 * @param tree 树数据
 * @param nodeId 节点 id
 */
export function treeToString(tree: any[], nodeId: number | string) {
  if (tree === undefined || !Array.isArray(tree) || tree.length === 0) {
    console.warn('tree must be an array')
    return ''
  }
  // 校验是否是一级节点
  const node = tree.find((item) => item.id === nodeId)
  if (node !== undefined) {
    return node.name
  }
  let str = ''

  function performAThoroughValidation(arr: any[]) {
    if (arr === undefined || !Array.isArray(arr) || arr.length === 0) {
      return false
    }
    for (const item of arr) {
      if (item.id === nodeId) {
        str += ` / ${item.name}`
        return true
      } else if (item.children !== undefined && item.children.length > 0) {
        // 记录进入分支前的路径，分支未命中时回溯
        const prevStr = str
        str += ` / ${item.name}`
        if (performAThoroughValidation(item.children)) {
          return true
        }
        str = prevStr
      }
    }
    return false
  }

  for (const item of tree) {
    str = `${item.name}`
    if (performAThoroughValidation(item.children)) {
      return str
    }
  }
  // 未找到节点
  return ''
}
