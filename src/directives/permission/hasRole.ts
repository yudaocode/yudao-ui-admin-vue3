import type { App } from 'vue'
import { checkRole } from '@/utils/permission'

/** 判断角色的指令 directive：没有角色或角色值无效时移除元素 */
export function hasRole(app: App<Element>) {
  app.directive('hasRole', (el, binding) => {
    if (!checkRole(binding.value)) {
      el.parentNode && el.parentNode.removeChild(el)
    }
  })
}
