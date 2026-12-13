/** 默认每页条数，等于后端 PageParam 的上限 200，调用方不要传更大的值 */
const DEFAULT_PAGE_SIZE = 200

/**
 * 自动翻页加载完整列表
 *
 * 与 Vben 不同：分页结果沿用全局 PageResult（list 为 T），所以写成 PageResult<T[]>
 */
export async function getAllPageItems<T>(
  requestPage: (pageNo: number, pageSize: number) => Promise<PageResult<T[]>>,
  pageSize = DEFAULT_PAGE_SIZE
): Promise<T[]> {
  const result: T[] = []
  let pageNo = 1
  let total: number

  do {
    const page = await requestPage(pageNo, pageSize)
    result.push(...page.list)
    total = page.total
    if (page.list.length === 0) {
      break
    }
    pageNo++
  } while (result.length < total)

  return result
}
