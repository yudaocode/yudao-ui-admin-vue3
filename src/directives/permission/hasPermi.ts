import type { App } from 'vue'
import { checkPermi } from '@/utils/permission'

/** 判断权限的指令 directive：没有权限或权限值无效时移除元素 */
export function hasPermi(app: App<Element>) {
  app.directive('hasPermi', (el, binding) => {
    if (!checkPermi(binding.value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  })
}

/** 判断权限的方法 function，保留原导出名，判断同 checkPermi */
export const hasPermission = checkPermi
