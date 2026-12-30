/**
 * 一维码组件（widget-barcode.vue）的内容校验与尺寸换算，都是不依赖组件实例的纯函数。
 * 取到的值转成条码内容沿用二维码的 toQrcodeText（见 qrcode.ts）
 */

/**
 * CODE128 能编码的可打印字符：空格到 ~（英文、数字和常用符号）。
 * JsBarcode 的 CODE128 还接受 \x00-\x1F 控制字符和 \xC8-\xD3（È、É 等，内部当作功能码），扫出来不是原文，这里不收
 */
const CODE128_TEXT = /^[\x20-\x7e]+$/

/** 内容是否能画成 CODE128 条码 */
export const isCode128Text = (text: string): boolean => CODE128_TEXT.test(text)

/**
 * 条码按组件宽度铺满时的条高：先按参考条高画一次得到 SVG 的宽、高，按组件宽度缩放后，
 * 组件高度扣掉文字、留白占的高度即为条高（单位同 SVG，缩放前）；至少 10，组件太扁时条码按高度缩小
 *
 * @param boxWidth  组件宽度
 * @param boxHeight 组件高度
 * @param svgWidth  按参考条高画出的 SVG 宽度
 * @param svgHeight 按参考条高画出的 SVG 高度
 * @param refBarHeight 参考条高
 */
export const fitBarHeight = (
  boxWidth: number,
  boxHeight: number,
  svgWidth: number,
  svgHeight: number,
  refBarHeight: number
): number => {
  if (!(boxWidth > 0) || !(boxHeight > 0) || !(svgWidth > 0)) {
    return refBarHeight
  }
  return Math.max(Math.floor((boxHeight * svgWidth) / boxWidth - (svgHeight - refBarHeight)), 10)
}
