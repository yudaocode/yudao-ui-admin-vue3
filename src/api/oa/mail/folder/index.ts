import request from '@/config/axios'

/** 邮件目录 Response VO */
export interface OaMailFolderRespVO {
  key: string // 目录查询标识
  name: string // 显示名称
  unreadCount: number // 未读数量
}

/** 查询文件夹列表 */
export const getMailFolderList = (accountId: number) => {
  return request.get<OaMailFolderRespVO[]>({ url: '/oa/mail-folder/list', params: { accountId } })
}
