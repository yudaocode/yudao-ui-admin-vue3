import type { SurveyQuestion } from '@/api/survey/types'

import { isUrl } from '@/utils/validator'

import { asList, asMap, toText } from './answer'
import { getProp } from './question'

/** 轮播图片 */
export interface SurveyCarouselImage {
  url: string // 图片地址
  caption?: string // 说明
  link?: string // 点击后打开的地址
}

const RELATIVE_URL_PATTERN = /^\/(?!\/)[^\s"'<>\\]*$/ // 以单个 / 开头的站内地址

/** 是否为 http(s) 地址或站内地址，不接受 javascript: 等其它协议 */
export function isSafeSurveyUrl(value?: string): boolean {
  return isUrl(value) || RELATIVE_URL_PATTERN.test(value ?? '')
}

/** 读取轮播图片，含尚未上传的空项 */
export function getCarouselImages(question: SurveyQuestion): SurveyCarouselImage[] {
  return asList(getProp(question, 'images')).map((item) => {
    const { caption, link, url } = asMap(item)
    return {
      url: toText(url),
      caption: toText(caption) || undefined,
      link: toText(link) || undefined
    }
  })
}
