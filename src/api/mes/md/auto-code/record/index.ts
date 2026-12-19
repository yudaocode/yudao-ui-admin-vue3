import request from '@/config/axios'

/** MES 编码生成 Request VO */
export interface MesMdAutoCodeGenerateReqVO {
  ruleCode: string // 规则编码
  inputChar?: string // 输入字符
}

/** 生成编码 */
export const generateAutoCode = async (ruleCode: string, inputChar?: string) => {
  return await request.post<string>({
    url: `/mes/md/auto-code-record/generate`,
    data: { ruleCode, inputChar }
  })
}
