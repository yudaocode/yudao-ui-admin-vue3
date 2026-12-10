import request from '@/config/axios'
import type { PmsKnowledgeInteractionItemRespVO } from '../types'

/** 知识收藏（关注）分页 Request VO */
export interface PmsKnowledgeFavoritePageReqVO extends PageParam {
  type?: number // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
}

/** 知识收藏（关注）保存 Request VO */
export interface PmsKnowledgeFavoriteSaveReqVO {
  type: number // 对象类型，参见 PmsKnowledgeObjectTypeEnum 枚举
  entityId: number // 对象编号
}

/** 关注知识对象 */
export const createKnowledgeFavorite = async (data: PmsKnowledgeFavoriteSaveReqVO) => {
  return await request.post<boolean>({ url: '/pms/kb/favorite/create', data })
}

/** 取消关注知识对象 */
export const deleteKnowledgeFavorite = async (type: number, entityId: number) => {
  return await request.delete<boolean>({
    url: '/pms/kb/favorite/delete',
    params: { type, entityId }
  })
}

/** 查询我的关注分页 */
export const getKnowledgeFavoritePage = async (params: PmsKnowledgeFavoritePageReqVO) => {
  return await request.get<PageResult<PmsKnowledgeInteractionItemRespVO[]>>({
    url: '/pms/kb/favorite/page',
    params
  })
}

/** 查询知识库内我的关注列表 */
export const getKnowledgeFavoriteList = async (libraryId: number) => {
  return await request.get<PmsKnowledgeInteractionItemRespVO[]>({
    url: '/pms/kb/favorite/list',
    params: { libraryId }
  })
}
