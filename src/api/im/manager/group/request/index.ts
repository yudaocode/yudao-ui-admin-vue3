import request from '@/config/axios'

/** 管理后台 - IM 加群申请分页 Request VO */
export interface ImGroupRequestManagerPageReqVO extends PageParam {
  groupId?: number // 群编号
  userId?: number // 申请人 / 被邀请人用户编号
  inviterUserId?: number // 邀请人用户编号
  handleResult?: number // 处理结果，参见 ImGroupRequestHandleResultEnum 枚举类
  addSource?: number // 加入来源，参见 ImGroupAddSourceEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 加群申请 Response VO */
export interface ImGroupRequestManagerRespVO {
  id: number // 编号
  groupId: number // 群编号
  groupName?: string // 群名称
  userId: number // 申请人 / 被邀请人用户编号
  userNickname?: string // 申请人 / 被邀请人昵称
  inviterUserId?: number // 邀请人用户编号；NULL 表示用户主动申请
  inviterNickname?: string // 邀请人昵称
  applyContent?: string // 申请理由
  addSource?: number // 加入来源，参见 ImGroupAddSourceEnum 枚举类
  handleResult: number // 处理结果，参见 ImGroupRequestHandleResultEnum 枚举类
  handleUserId?: number // 处理人用户编号
  handleNickname?: string // 处理人昵称
  handleContent?: string // 处理理由
  handleTime?: Date // 处理时间
  createTime: Date // 创建时间
}

/** 获得加群申请分页 */
export const getManagerGroupRequestPage = async (params: ImGroupRequestManagerPageReqVO) => {
  return await request.get<PageResult<ImGroupRequestManagerRespVO[]>>({
    url: '/im/manager/group-request/page',
    params
  })
}
