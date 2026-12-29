import type { LmsCertificateRespVO } from '@/api/lms/certificate/record'

import request from '@/config/axios'

/** 查询我的证书分页 */
export const getMyCertificatePage = async (params: PageParam) => {
  return await request.get<PageResult<LmsCertificateRespVO>>({
    url: '/lms/portal/certificate/page',
    params
  })
}
