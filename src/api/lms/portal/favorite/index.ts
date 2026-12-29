import type { LmsPortalCourseRespVO } from '@/api/lms/portal/catalog'

import request from '@/config/axios'

/** 查询我收藏的课程分页 */
export const getFavoritePage = async (params: PageParam) => {
  return await request.get<PageResult<LmsPortalCourseRespVO>>({
    url: '/lms/portal/favorite/page',
    params
  })
}

/** 收藏课程 */
export const createFavorite = async (courseId: number) => {
  return await request.post<number>({ url: '/lms/portal/favorite/create', params: { courseId } })
}

/** 取消收藏课程 */
export const deleteFavorite = async (courseId: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/favorite/delete', params: { courseId } })
}
