import { generateUUID } from '@/utils'

const STORAGE_KEY = 'survey_device_id'
const DEVICE_ID_PATTERN = /^[\w-]{16,64}$/ // 与服务端的校验规则一致

let memoryDeviceId = '' // 浏览器禁用本地存储时，仅在本次打开期间有效

/** 获取当前浏览器的设备标识，首次使用时生成并保存 */
export function getDeviceId(): string {
  try {
    const storedDeviceId = localStorage.getItem(STORAGE_KEY)
    if (storedDeviceId && DEVICE_ID_PATTERN.test(storedDeviceId)) {
      return storedDeviceId
    }
    memoryDeviceId ||= generateUUID()
    localStorage.setItem(STORAGE_KEY, memoryDeviceId)
  } catch {
    memoryDeviceId ||= generateUUID()
  }
  return memoryDeviceId
}
