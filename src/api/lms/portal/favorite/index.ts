import request from '@/config/axios'

/** 收藏课程 */
export const createFavorite = async (courseId: number) => {
  return await request.post<number>({ url: '/lms/portal/favorite/create', params: { courseId } })
}

/** 取消收藏课程 */
export const deleteFavorite = async (courseId: number) => {
  return await request.delete<boolean>({ url: '/lms/portal/favorite/delete', params: { courseId } })
}
