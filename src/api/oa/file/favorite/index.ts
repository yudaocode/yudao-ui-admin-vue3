import request from '@/config/axios'

/** 收藏文件 */
export const createFileFavorite = (nodeId: number) => {
  return request.post<boolean>({ url: '/oa/file-favorite/create', params: { nodeId } })
}

/** 取消收藏 */
export const deleteFileFavorite = (nodeId: number) => {
  return request.delete<boolean>({ url: '/oa/file-favorite/delete', params: { nodeId } })
}
