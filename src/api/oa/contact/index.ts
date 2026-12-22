import request from '@/config/axios'

/** OA 外部联系人 Response VO */
export interface OaContactRespVO {
  id?: number // 联系人编号
  ownerUserId?: number // 创建人用户编号
  ownerUserName?: string // 创建人用户昵称
  categoryId?: number // 分类编号
  categoryName?: string // 分类名称
  name: string // 姓名
  pinyin?: string // 姓名拼音
  sex?: number // 性别
  mobile?: string // 手机号码
  email?: string // 邮箱
  address?: string // 地址
  companyName?: string // 公司名称
  companyPhone?: string // 公司电话
  avatar?: string // 头像地址
  remark?: string // 备注
  shares?: OaContactShareVO[] // 共享记录列表
  share?: OaContactShareVO // 当前行的共享关系，仅我共享的列表返回
  sharerName?: string // 分享给当前用户的共享人昵称
  handleStatus?: boolean // 当前接收人的处理状态
  sharedCategoryId?: number // 当前接收人的分类编号
  sharedCategoryName?: string // 当前接收人的分类名称
  createTime?: Date // 创建时间
}

/** OA 外部联系人新增/修改 Request VO */
export interface OaContactSaveReqVO {
  id?: number // 联系人编号
  categoryId?: number // 分类编号
  name: string // 姓名
  sex?: number // 性别
  mobile?: string // 手机号码
  email?: string // 邮箱
  address?: string // 地址
  companyName?: string // 公司名称
  companyPhone?: string // 公司电话
  avatar?: string // 头像地址
  remark?: string // 备注
}

/** OA 联系人共享 Response VO */
export interface OaContactShareVO {
  creatorName?: string // 实际共享人昵称
  id: number // 共享记录编号
  userId: number // 共享接收人用户编号
  userName?: string // 共享接收人用户昵称
  userAvatar?: string // 共享接收人用户头像
  categoryId?: number // 接收人的分类编号
  categoryName?: string // 接收人的分类名称
  handleStatus: boolean // 处理状态
  createTime: Date // 共享时间
}

/** OA 外部联系人分页 Request VO */
export interface OaContactPageReqVO extends PageParam {
  keyword?: string // 姓名、拼音、手机或公司名称关键字
  categoryId?: number // 分类编号
  handleStatus?: boolean // 是否已处理
  alphabet?: string // 姓名拼音首字母，空字符串表示全部
}

/** 查询我的联系人分页 */
export const getMyContactPage = (params: OaContactPageReqVO) => {
  return request.get<PageResult<OaContactRespVO>>({ url: '/oa/contact/my-page', params })
}

/** 查询共享给我的联系人分页 */
export const getReceivedContactPage = (params: OaContactPageReqVO) => {
  return request.get<PageResult<OaContactRespVO>>({ url: '/oa/contact/received-page', params })
}

/** 查询我共享的联系人分页 */
export const getSharedContactPage = (params: OaContactPageReqVO) => {
  return request.get<PageResult<OaContactRespVO>>({ url: '/oa/contact/shared-page', params })
}

/** 查询联系人详情 */
export const getContact = (id: number) => {
  return request.get<OaContactRespVO>({ url: '/oa/contact/get', params: { id } })
}

/** 新增联系人 */
export const createContact = (data: OaContactSaveReqVO) => {
  return request.post<number>({ url: '/oa/contact/create', data })
}

/** 更新联系人 */
export const updateContact = (data: OaContactSaveReqVO) => {
  return request.put<boolean>({ url: '/oa/contact/update', data })
}

/** 删除联系人 */
export const deleteContact = (id: number) => {
  return request.delete<boolean>({ url: '/oa/contact/delete', params: { id } })
}

/** 删除接收到的共享联系人 */
export const deleteReceivedContact = (contactId: number) => {
  return request.delete<boolean>({ url: '/oa/contact/delete-received', params: { contactId } })
}

/** 共享联系人 */
export const shareContact = (contactId: number, userIds: number[]) => {
  return request.post<boolean>({ url: '/oa/contact/share', data: { contactId, userIds } })
}

/** 处理联系人共享 */
export const handleContactShare = (contactId: number, categoryId?: number) => {
  return request.put<boolean>({ url: '/oa/contact/handle-share', data: { contactId, categoryId } })
}
