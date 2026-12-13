/** OA 星期名称，按周日至周六排列 */
export const OA_WEEKDAY_NAMES = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] as const

/** 云盘文件范围 */
export const OA_FILE_SCOPE = {
  MY: 'my',
  SHARED: 'shared',
  FAVORITE: 'favorite',
  RECYCLE: 'recycle'
} as const

/** 云盘文件范围选项 */
export const OA_FILE_SCOPE_OPTIONS = [
  { value: OA_FILE_SCOPE.MY, label: '我的文件', icon: 'ep:folder' },
  { value: OA_FILE_SCOPE.SHARED, label: '共享文件', icon: 'ep:share' },
  { value: OA_FILE_SCOPE.FAVORITE, label: '我的收藏', icon: 'ep:star' },
  { value: OA_FILE_SCOPE.RECYCLE, label: '回收站', icon: 'ep:delete' }
]

/** OA 邮箱写信方式 */
export const OA_MAIL_COMPOSE_MODE = {
  NEW: 'new',
  DRAFT: 'draft',
  REPLY: 'reply',
  REPLY_ALL: 'replyAll',
  FORWARD: 'forward'
} as const
