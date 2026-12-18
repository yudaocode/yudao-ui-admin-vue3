import type { VNode } from 'vue'
import type { IconTypes } from '@/components/icon'

import { h } from 'vue'

import { Icon } from '@/components/icon'

export const useIcon = (props: IconTypes): VNode => {
  return h(Icon, props)
}
