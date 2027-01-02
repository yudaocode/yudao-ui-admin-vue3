import type { SurveyTranslator } from '@/views/survey/utils/fill-i18n'

import { ElMessageBox } from 'element-plus'

/** 按填写端的语言展示确认框，取消时抛出异常 */
export function confirmByText(t: SurveyTranslator, content: string) {
  return ElMessageBox.confirm(content, t('confirmTitle'), {
    confirmButtonText: t('confirm'),
    cancelButtonText: t('cancel'),
    type: 'warning'
  })
}
