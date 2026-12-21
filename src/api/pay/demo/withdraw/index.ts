import request from '@/config/axios'

/** 示例提现单创建 Request VO */
export interface PayDemoWithdrawCreateReqVO {
  subject: string // 提现标题
  price: number // 提现金额，单位：分
  userAccount: string // 收款人账号
  userName?: string // 收款人姓名
  type: number // 提现方式，参见 PayDemoWithdrawTypeEnum 枚举
}

/** 示例提现单 Response VO */
export interface PayDemoWithdrawRespVO {
  id: number // 转账单编号
  subject: string // 提现标题
  price: number // 提现金额，单位：分
  userName?: string // 收款人姓名
  userAccount?: string // 收款人账号
  type: number // 提现类型，参见 PayDemoWithdrawTypeEnum 枚举
  status: number // 提现状态，参见 PayDemoWithdrawStatusEnum 枚举
  payTransferId?: number // 转账单编号
  transferChannelCode?: string // 转账渠道，参见 PayChannelEnum 枚举
  transferTime?: Date // 转账成功时间
  transferErrorMsg?: string // 转账失败原因
}

/** 查询示例提现单分页 */
export const getDemoWithdrawPage = async (params: PageParam) => {
  return await request.get<PageResult<PayDemoWithdrawRespVO>>({
    url: '/pay/demo-withdraw/page',
    params
  })
}

/** 新增示例提现单 */
export const createDemoWithdraw = async (data: PayDemoWithdrawCreateReqVO) => {
  return await request.post<number>({ url: '/pay/demo-withdraw/create', data })
}

/** 提现单转账 */
export const transferDemoWithdraw = async (id: number) => {
  return await request.post<number>({ url: '/pay/demo-withdraw/transfer', params: { id } })
}
