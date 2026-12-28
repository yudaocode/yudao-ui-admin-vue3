import { LmsCertificateStatus } from '@/utils/constants'

/** 证书验真状态的图标与标题；验真页免登录，不加载字典，所以在这里枚举 */
export const CERTIFICATE_VERIFY_STATUS_MAP: Record<
  number,
  { icon: 'error' | 'success' | 'warning'; title: string }
> = {
  [LmsCertificateStatus.VALID]: { icon: 'success', title: '证书有效' },
  [LmsCertificateStatus.EXPIRING]: { icon: 'success', title: '证书有效，即将到期' },
  [LmsCertificateStatus.EXPIRED]: { icon: 'warning', title: '证书已过期' },
  [LmsCertificateStatus.REVOKED]: { icon: 'error', title: '证书已撤销' }
}
// TODO @AI：我指的是 lms 里的 constants 呀；