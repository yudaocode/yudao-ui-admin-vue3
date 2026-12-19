/**
 * 二维码组件（widgetQrcode.vue）的取值与颜色换算，都是不依赖组件实例的纯函数。
 * 宿主 Qrcode 用的 qrcode 库只接受十六进制颜色，配置面板的取色器（带透明度）给的是 rgba()，这里统一换成 #rrggbbaa
 */
import { jsonValueToString } from '@/views/report/ajreport/utils'

/** 十六进制颜色：#rgb、#rgba、#rrggbb、#rrggbbaa（qrcode 库支持的写法） */
const HEX_COLOR = /^#(?:[0-9a-f]{3}|[0-9a-f]{4}|[0-9a-f]{6}|[0-9a-f]{8})$/i

/** rgb()、rgba()：逗号或空格分隔，透明度可为 0~1 小数或百分比 */
const RGB_COLOR =
  /^rgba?\(\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*[,\s]\s*(\d{1,3})\s*(?:[,/]\s*([\d.]+%?)\s*)?\)$/i

/** 0~255 的整数转两位十六进制 */
const toHexByte = (value: number) =>
  Math.round(Math.min(Math.max(value, 0), 255))
    .toString(16)
    .padStart(2, '0')

/**
 * 配置的颜色转成 qrcode 库用的十六进制颜色；空值、无法识别时用 fallback。
 * transparent 转成全透明，rgba 的透明度换算成末两位
 */
export const toQrcodeColor = (color: unknown, fallback: string): string => {
  if (typeof color !== 'string') {
    return fallback
  }
  const text = color.trim()
  if (HEX_COLOR.test(text)) {
    return text
  }
  if (text.toLowerCase() === 'transparent') {
    return '#00000000'
  }
  const match = RGB_COLOR.exec(text)
  if (!match) {
    return fallback
  }
  const [, r, g, b, alpha] = match
  let a = 1
  if (alpha !== undefined) {
    a = alpha.endsWith('%') ? parseFloat(alpha) / 100 : parseFloat(alpha)
    if (!Number.isFinite(a)) {
      a = 1
    }
  }
  return '#' + toHexByte(+r) + toHexByte(+g) + toHexByte(+b) + toHexByte(a * 255)
}

/**
 * 取到的值转成二维码内容：null、undefined 为空串；对象、数组按 JSON 文本；其余转字符串并去掉首尾空格
 * （首尾空格扫码后会成为链接的一部分，导致打不开）
 */
export const toQrcodeText = (value: unknown): string => {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'object') {
    return JSON.stringify(value)
  }
  return jsonValueToString(value).trim()
}
