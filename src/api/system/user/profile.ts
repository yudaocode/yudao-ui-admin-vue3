import request from '@/config/axios'

export interface ProfileVO {
  id: number
  username: string
  nickname: string
  dept: {
    id: number
    name: string
  }
  roles: {
    id: number
    name: string
  }[]
  posts: {
    id: number
    name: string
  }[]
  email: string
  mobile: string
  sex: number
  avatar: string
  loginIp: string
  loginDate: Date
  createTime: Date
}

export interface UserProfileUpdateReqVO {
  nickname?: string
  email?: string
  mobile?: string
  sex?: number
  avatar?: string
}

/** 查询用户个人信息 */
export const getUserProfile = () => {
  return request.get<ProfileVO>({ url: '/system/user/profile/get' })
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
