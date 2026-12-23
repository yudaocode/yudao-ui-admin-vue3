const message = useMessage()

/** 公众号素材上传类型枚举 */
export enum UploadType {
  Image = 'image', // 图片
  Video = 'video', // 视频
  Voice = 'voice' // 语音
}

interface UploadTypeConfig {
  allowTypes: string[]
  maxSizeMB: number
  name: string
}

export interface UploadRawFile {
  name: string
  size: number
  type: string
}

const UPLOAD_CONFIGS: Record<UploadType, UploadTypeConfig> = {
  [UploadType.Image]: {
    allowTypes: ['image/jpeg', 'image/png', 'image/gif', 'image/bmp', 'image/jpg'],
    maxSizeMB: 2,
    name: '图片'
  },
  [UploadType.Video]: {
    allowTypes: ['video/mp4'],
    maxSizeMB: 10,
    name: '视频'
  },
  [UploadType.Voice]: {
    allowTypes: ['audio/mp3', 'audio/mpeg', 'audio/wma', 'audio/wav', 'audio/amr'],
    maxSizeMB: 2,
    name: '语音'
  }
}

/** 生成按素材类型校验格式和大小的上传前回调 */
export function useBeforeUpload(type: UploadType, maxSizeMB?: number) {
  const fn = (rawFile: UploadRawFile): boolean => {
    const config = UPLOAD_CONFIGS[type]
    const finalMaxSize = maxSizeMB ?? config.maxSizeMB

    // 格式不正确
    if (!config.allowTypes.includes(rawFile.type)) {
      message.error(`上传${config.name}格式不对!`)
      return false
    }

    // 大小不正确
    if (rawFile.size / 1024 / 1024 > finalMaxSize) {
      message.error(`上传${config.name}大小不能超过${finalMaxSize}M!`)
      return false
    }

    return true
  }

  return fn
}
