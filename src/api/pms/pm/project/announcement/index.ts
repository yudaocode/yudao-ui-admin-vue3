import request from '@/config/axios'

/** 项目公告保存 Request VO */
export interface PmsProjectAnnouncementSaveReqVO {
  id?: number // 公告编号
  projectId: number // 项目编号
  content: string // 公告内容
  fileUrls?: string[] // 附件地址列表
}

/** 项目公告 Response VO */
export interface PmsProjectAnnouncementRespVO {
  id: number // 公告编号
  projectId: number // 项目编号
  content: string // 公告内容
  fileUrls?: string[] // 附件地址列表
  creatorUserId: number // 创建者用户编号
  creatorUserName?: string // 创建者用户昵称
  createTime: number // 创建时间
  updateTime: number // 更新时间
}

/** 查询项目公告列表 */
export const getProjectAnnouncementList = async (projectId: number) => {
  return await request.get<PmsProjectAnnouncementRespVO[]>({
    url: '/pms/pm/project-announcement/list',
    params: { projectId }
  })
}

/** 查询项目公告详情 */
export const getProjectAnnouncement = async (id: number) => {
  return await request.get<PmsProjectAnnouncementRespVO>({
    url: '/pms/pm/project-announcement/get',
    params: { id }
  })
}

/** 新增项目公告 */
export const createProjectAnnouncement = async (data: PmsProjectAnnouncementSaveReqVO) => {
  return await request.post<number>({ url: '/pms/pm/project-announcement/create', data })
}

/** 修改项目公告 */
export const updateProjectAnnouncement = async (data: PmsProjectAnnouncementSaveReqVO) => {
  return await request.put<boolean>({ url: '/pms/pm/project-announcement/update', data })
}

/** 删除项目公告 */
export const deleteProjectAnnouncement = async (id: number) => {
  return await request.delete<boolean>({
    url: '/pms/pm/project-announcement/delete',
    params: { id }
  })
}
