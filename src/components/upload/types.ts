import type { InputProps } from 'element-plus'

/** 文件上传 FileUpload 的属性 */
export interface FileUploadProps {
  modelValue?: string | string[] // 文件地址：单个地址、地址数组或逗号分隔的字符串
  accept?: string[] // 允许的类型：扩展名（pdf、.pdf）或 MIME（application/pdf），空数组不限制
  maxSize?: number // 单个文件大小上限（MB），等于上限放行，非正数不限制
  maxNumber?: number // 文件数量上限，默认 1（绑定单个地址）；多文件时显式传入，非正数不限制
  autoUpload?: boolean // 是否选取后立即上传
  drag?: boolean // 是否拖拽上传
  showDescription?: boolean // 是否显示大小、格式提示
  disabled?: boolean // 是否禁用上传
  directory?: string // 上传目录
  returnText?: boolean // 只读取文件内容并通过 return-text 返回，不上传
  returnTextType?: 'base64' | 'text' // 文件内容的读取方式
}

/** 图片上传 ImageUpload 的属性 */
export interface ImageUploadProps {
  modelValue?: string | string[] // 单图为图片地址；多图为地址数组或逗号分隔的字符串
  multiple?: boolean // 是否多图
  drag?: boolean // 是否支持拖拽上传
  disabled?: boolean // 是否禁用上传
  maxNumber?: number // 最大图片数，仅多图生效，非正数不限制
  maxSize?: number // 图片大小上限（MB），等于上限放行，非正数不限制
  accept?: string[] // 允许的图片类型：MIME（image/png）或扩展名（png），空数组按默认图片扩展名
  height?: string // 组件高度
  width?: string // 组件宽度
  borderradius?: string // 组件边框圆角
  showDelete?: boolean // 是否显示删除按钮，仅单图生效
  showBtnText?: boolean // 是否显示按钮文字，仅单图生效
  directory?: string // 上传目录
}

/** 输入框加文件读取 InputUpload 的属性：读取证书等小文件的内容填入输入框，不上传 */
export interface InputUploadProps {
  modelValue?: number | string // 文件内容
  inputType?: 'input' | 'textarea' // 输入框类型
  inputProps?: Partial<InputProps> // 单行输入框属性
  textareaProps?: Partial<InputProps> // 文本域属性
  fileUploadProps?: Pick<FileUploadProps, 'accept' | 'maxSize' | 'returnTextType'> // 读取文件的类型、大小（默认 2MB）与读取方式
}
