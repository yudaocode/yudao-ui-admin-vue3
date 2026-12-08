import request from '@/config/axios'
import type { PmsKnowledgeInteractionItemRespVO } from '../types'

/** 知识最近浏览 Response VO */
export interface PmsKnowledgeRecentListRespVO {
  todayItems: PmsKnowledgeInteractionItemRespVO[] // 今天浏览列表
  yesterdayItems: PmsKnowledgeInteractionItemRespVO[] // 昨天浏览列表
  recent30DayItems: PmsKnowledgeInteractionItemRespVO[] // 更早 30 天浏览列表
}

/** 查询最近浏览列表 */
export const getKnowledgeRecentViewRecordList = async (libraryId?: number) => {
  return await request.get<PmsKnowledgeRecentListRespVO>({
    url: '/pms/kb/view-record/recent-list',
    params: { libraryId }
  })
}
