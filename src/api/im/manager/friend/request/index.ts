import request from '@/config/axios'

/** 管理后台 - IM 好友申请分页 Request VO */
export interface ImFriendRequestManagerPageReqVO extends PageParam {
  fromUserId?: number // 发起方用户编号
  toUserId?: number // 接收方用户编号
  handleResult?: number // 处理结果，参见 ImFriendRequestHandleResultEnum 枚举类
  addSource?: number // 添加来源，参见 ImFriendAddSourceEnum 枚举类
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 好友申请 Response VO */
export interface ImFriendRequestManagerRespVO {
  id: number // 编号
  fromUserId: number // 发起方用户编号
  fromNickname?: string // 发起方昵称
  toUserId: number // 接收方用户编号
  toNickname?: string // 接收方昵称
  applyContent?: string // 申请理由
  displayName?: string // 发起方对接收方的备注
  addSource?: number // 添加来源，参见 ImFriendAddSourceEnum 枚举类
  handleResult: number // 处理结果，参见 ImFriendRequestHandleResultEnum 枚举类
  handleContent?: string // 处理理由
  handleTime?: Date // 处理时间
  createTime: Date // 创建时间
}

/** 获得好友申请分页 */
export const getManagerFriendRequestPage = async (params: ImFriendRequestManagerPageReqVO) => {
  return await request.get<PageResult<ImFriendRequestManagerRespVO[]>>({
    url: '/im/manager/friend-request/page',
    params
  })
}
