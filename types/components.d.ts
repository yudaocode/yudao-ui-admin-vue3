declare module 'vue' {
  export interface GlobalComponents {
    Icon: (typeof import('@/components/icon'))['Icon']
    DictTag: (typeof import('@/components/dict-tag'))['DictTag']
    Permission: (typeof import('@/components/permission'))['Permission']
  }
}

export {}
