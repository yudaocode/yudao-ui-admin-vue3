/** 判断文件地址是否为图片 */
export function isImageUrl(url: string): boolean {
  return /\.(jpe?g|png|gif|webp|bmp)(\?|$)/i.test(url)
}

/** 是否 PDF 文件，兼容带签名参数的文件地址 */
export function isPdf(url: string): boolean {
  return /\.pdf(?:[?#]|$)/i.test(url)
}
