import { ref } from 'vue'

const drawerVisible = ref(false)

/** 控制系统设置抽屉 */
export const useSetting = () => {
  const openSetting = () => {
    drawerVisible.value = true
  }

  return {
    drawerVisible,
    openSetting
  }
}
