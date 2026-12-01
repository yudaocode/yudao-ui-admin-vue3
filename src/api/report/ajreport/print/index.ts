import request from '@/config/axios'

// AJ 打印模板 VO：模板只存版式与字段绑定，数据由调用方提供
export interface AjPrintVO {
  id?: number // 编号
  code: string // 模板编码：同租户唯一，创建后不可改
  name: string // 模板名称
  content?: string // 模板内容 JSON：paper 纸张、template HiPrint 模板
  remark?: string // 备注
  version?: number // 版本号（乐观锁）
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

// 查询打印模板分页
export const getPrintPage = async (params: any) => {
  return await request.get<PageResult<AjPrintVO[]>>({
    url: '/report/aj/print/page',
    params
  })
}

// 查询打印模板详情
export const getPrint = async (id: number) => {
  return await request.get<AjPrintVO>({ url: '/report/aj/print/get', params: { id } })
}

// 按编码查询打印模板：业务页打印用，同租户按编码精确匹配；signal 中止时静默取消，不弹错误
export const getPrintByCode = async (code: string, signal?: AbortSignal) => {
  return await request.get<AjPrintVO>({
    url: '/report/aj/print/get-by-code',
    params: { code },
    signal,
    silentCancel: true
  })
}

// 新增打印模板
export const createPrint = async (data: AjPrintVO) => {
  return await request.post<number>({ url: '/report/aj/print/create', data })
}

// 修改打印模板：带版本号，返回保存后的版本号
export const updatePrint = async (data: AjPrintVO) => {
  return await request.put<number>({ url: '/report/aj/print/update', data })
}

// 删除打印模板
export const deletePrint = async (id: number) => {
  return await request.delete({ url: '/report/aj/print/delete', params: { id } })
}

// 复制打印模板：新编码、新名称，返回新编号
export const copyPrint = async (data: { id: number; code: string; name: string }) => {
  return await request.post<number>({ url: '/report/aj/print/copy', data })
}
