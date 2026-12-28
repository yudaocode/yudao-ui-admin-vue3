import type { App } from 'vue'

import { Icon } from './icon'
import { Permission } from './permission'

export { Icon, registerIcons } from './icon'
export type { IconRegistry } from './icon'

export const setupGlobCom = (app: App<Element>): void => {
  app.component('Icon', Icon)
  app.component('Permission', Permission)
}
