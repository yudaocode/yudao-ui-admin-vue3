import type { Cropper, CropperOptions } from 'cropperjs'
import type { ButtonProps } from 'element-plus'

/** 裁剪结果 */
export interface CropendResult {
  imgBase64: string // 裁剪图片的 PNG dataURL，coordinatesOnly 时为空串
  imgInfo: { x: number; y: number; width: number; height: number } // 选区在原图上的坐标
}

/** 交给 uploadApi 的上传参数 */
export interface CropperUploadParams {
  file: Blob // 裁剪结果，固定 PNG
  filename: string // 所选文件名换成 .png 后缀，没有重新选图时为 image.png
  name: string // 表单字段名，固定 file
}

/** CropperAvatar 的 change 载荷，只在 uploadApi 成功后发出 */
export interface CropperChangeResult {
  source: string // 裁剪图片的 PNG dataURL
  data: string // uploadApi 返回的图片 URL
  filename: string // 交给 uploadApi 的文件名
}

/** 裁剪区属性 */
export interface CropperImageProps {
  src?: string // 待裁剪图片地址
  alt?: string
  circled?: boolean // 导出圆形图片
  realTimePreview?: boolean // 选区或图片变化时实时导出
  coordinatesOnly?: boolean // 只返回原图坐标、不生成裁剪图片；坐标按未旋转、未斜切的图片换算
  aspectRatio?: number // 选区宽高比
  transformable?: boolean // 图片可旋转、缩放、平移
  height?: number | string // 裁剪区高度，数字按 px
  crossorigin?: '' | 'anonymous' | 'use-credentials' // 跨域图片的 crossorigin 属性
  options?: CropperOptions // cropperjs 2.x 构造参数（container、template）
}

/** 头像裁剪上传属性 */
export interface CropperAvatarProps {
  value?: string // 当前图片 URL
  width?: number | string // 头像宽高，数字按 px
  showBtn?: boolean // 显示「选择图片」按钮
  btnProps?: Partial<ButtonProps> // 透传给按钮
  btnText?: string // 按钮文字，为空时用「选择图片」
  size?: number // 所选图片大小上限，单位 MB，0 表示不限制
  uploadApi: (params: CropperUploadParams) => Promise<string> // 上传裁剪结果并返回图片 URL
}

export type { Cropper }
