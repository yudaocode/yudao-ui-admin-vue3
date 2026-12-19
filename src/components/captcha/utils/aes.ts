import CryptoJS from 'crypto-js'

/**
 * 验证码 AES 加密，沿用验证码协议，密钥为后端返回的 secretKey（16 位）
 *
 * @param word 要加密的内容
 * @param keyWord 后端返回的 secretKey
 */
export function aesEncrypt(word: string, keyWord: string): string {
  const key = CryptoJS.enc.Utf8.parse(keyWord)
  const srcs = CryptoJS.enc.Utf8.parse(word)
  const encrypted = CryptoJS.AES.encrypt(srcs, key, {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  })
  return encrypted.toString()
}
