/** 账号密码登录 Request VO */
export type AuthLoginReqVO = {
  username: string
  password: string
  captchaVerification: string
  socialType?: string
  socialCode?: string
  socialState?: string
}

export type AuthLoginRespVO = {
  accessToken: string // 访问令牌
  refreshToken: string // 刷新令牌
  userId: number // 用户编号
  expiresTime: Date //过期时间
}

export type UserVO = {
  id: number
  username: string
  nickname: string
  deptId: number
  email: string
  mobile: string
  sex: number
  avatar: string
  loginIp: string
  loginDate: Date
}

export type AuthRegisterReqVO = {
  username: string
  password: string
  captchaVerification: string
}
