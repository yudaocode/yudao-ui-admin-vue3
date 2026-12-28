import type { ExamCertificateRespVO } from '@/api/exam/certificate/record'

import request from '@/config/axios'

/** 查询我的证书列表 */
export const getMyCertificateList = async () => {
  return await request.get<ExamCertificateRespVO[]>({ url: '/exam/portal/certificate/list' })
}

/** 下载我的证书 PDF */
export const downloadMyCertificatePdf = async (id: number) => {
  return await request.download<Blob>({ url: '/exam/portal/certificate/download-pdf?id=' + id })
}
