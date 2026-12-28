import request from '@/config/axios'

/** 用户个人中心信息 Response VO */
export interface UserProfileRespVO {
  id: number // 用户编号
  username: string // 用户账号
  nickname: string // 用户昵称
  dept: {
    id: number
    name: string
  } // 所在部门
  roles: {
    id: number
    name: string
  }[] // 所属角色
  posts: {
    id: number
    name: string
  }[] // 所属岗位数组
  email: string // 用户邮箱
  mobile: string // 手机号码
  sex: number // 用户性别，参见 SexEnum 枚举类
  avatar: string // 用户头像
  loginIp: string // 最后登录 IP
  loginDate: Date // 最后登录时间
  createTime: Date // 创建时间
}

/** 用户个人信息更新 Request VO */
export interface UserProfileUpdateReqVO {
  nickname?: string // 用户昵称
  email?: string // 用户邮箱
  mobile?: string // 手机号码
  sex?: number // 用户性别，参见 SexEnum 枚举
  avatar?: string // 用户头像
}

/** 查询用户个人信息 */
export const getUserProfile = () => {
  return request.get<UserProfileRespVO>({ url: '/system/user/profile/get' })
}

/** 更新用户个人信息 */
export const updateUserProfile = (data: UserProfileUpdateReqVO) => {
  return request.put<boolean>({ url: '/system/user/profile/update', data })
}

/** 用户密码重置 */
export const updateUserPassword = (oldPassword: string, newPassword: string) => {
  return request.put<boolean>({
    url: '/system/user/profile/update-password',
    data: {
      oldPassword: oldPassword,
      newPassword: newPassword
    }
  })
}
