import type { SurveyTemplatePageReqVO, SurveyTemplateRespVO } from '@/api/survey/template'

const PAGE_SIZE = 20

/**
 * 常用题组的分页与搜索
 *
 * @param type 模板类型
 * @param query 查询模板分页
 */
export function useQuestionGroup(
  type: number,
  query: (params: SurveyTemplatePageReqVO) => Promise<PageResult<SurveyTemplateRespVO>>
) {
  const loading = ref(false)
  const failed = ref(false)
  const total = ref(0)
  const list = ref<SurveyTemplateRespVO[]>([])
  const queryParams = reactive<SurveyTemplatePageReqVO>({
    pageNo: 1,
    pageSize: PAGE_SIZE,
    type,
    name: undefined
  })

  /** 按当前条件查询一页 */
  function queryPage() {
    return query({ ...queryParams, name: queryParams.name?.trim() || undefined })
  }

  /** 查询题组列表 */
  async function getList() {
    loading.value = true
    failed.value = false
    try {
      let data = await queryPage()
      // 末页的题组删完后，回到仍有数据的最后一页
      const lastPageNo = Math.max(1, Math.ceil(data.total / PAGE_SIZE))
      if (queryParams.pageNo! > lastPageNo) {
        queryParams.pageNo = lastPageNo
        data = await queryPage()
      }
      list.value = data.list
      total.value = data.total
    } catch {
      failed.value = true
    } finally {
      loading.value = false
    }
  }

  /** 搜索题组 */
  async function handleQuery() {
    queryParams.pageNo = 1
    await getList()
  }

  return {
    loading,
    failed,
    total,
    list,
    queryParams,
    getList,
    handleQuery
  }
}
