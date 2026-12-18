import request from '@/config/axios'

/** 社交授权的跳转 */
export const socialAuthRedirect = (type, redirectUri) => {
  return request.get<string>({
    url: '/system/auth/social-auth-redirect?type=' + type + '&redirectUri=' + redirectUri
  })
}
