/** LMS 附件保存 Request VO */
export interface LmsFileSaveReqVO {
  url: string // 文件访问地址，由文件上传接口返回
  name?: string // 文件名
  extension?: string // 文件扩展名
  fileSize?: number // 文件大小，单位：字节
}

/** LMS 附件 Response VO */
export interface LmsFileRespVO {
  name: string // 文件名
  fileSize?: number // 文件大小，单位：字节
  extension?: string // 文件扩展名
  url?: string // 文件访问地址
}
