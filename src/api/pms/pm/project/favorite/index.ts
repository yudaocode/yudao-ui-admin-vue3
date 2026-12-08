import request from '@/config/axios'

/** 收藏项目 */
export const createProjectFavorite = async (projectId: number) => {
  return await request.post<boolean>({
    url: '/pms/pm/project-favorite/create',
    params: { projectId }
  })
}

/** 取消收藏项目 */
export const deleteProjectFavorite = async (projectId: number) => {
  return await request.delete<boolean>({
    url: '/pms/pm/project-favorite/delete',
    params: { projectId }
  })
}
