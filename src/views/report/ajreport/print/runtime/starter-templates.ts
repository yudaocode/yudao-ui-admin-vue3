import type { PrintContent } from './template-safety'

import { wrapPrintContent } from './template-safety'

/**
 * 打印模板的纸张预设与空白画布：新增模板按所选纸张生成空白画布，设计器按预设切换纸张。坐标单位为 pt，纸张为 mm
 */

export interface PrintPaperPreset {
  key: string
  label: string
  width: number
  height: number
}

export const PRINT_PAPER_PRESETS: PrintPaperPreset[] = [
  { key: 'A4', label: 'A4（210 × 297 mm）', width: 210, height: 297 },
  { key: 'A5', label: 'A5（148 × 210 mm）', width: 148, height: 210 },
  { key: 'label-100x150', label: '面单 100 × 150 mm', width: 100, height: 150 },
  { key: 'label-40x30', label: '标签 40 × 30 mm', width: 40, height: 30 },
  { key: 'receipt-58', label: '热敏小票 58 mm（58 × 200 mm）', width: 58, height: 200 },
  { key: 'receipt-80', label: '热敏小票 80 mm（80 × 200 mm）', width: 80, height: 200 }
] // 首批纸型：A4、A5、标签、热敏小票（小票纸长按常用长度预置，长明细按实机再调）

const MM_TO_PT = 72 / 25.4

/** 空白面板：页脚线放在纸张底部，标签类纸张默认不显示页码 */
export const createBlankPanel = (width: number, height: number) => ({
  index: 0,
  name: 1,
  width,
  height,
  paperHeader: 0,
  paperFooter: Math.round(height * MM_TO_PT),
  paperNumberDisabled: height <= 150,
  printElements: []
})

/** 空白模板 */
export const createBlankContent = (width: number, height: number): PrintContent =>
  wrapPrintContent({ panels: [createBlankPanel(width, height)] }, { width, height })
