import request from '@/config/axios'
import { AJ_DATA_REQUEST_TIMEOUT } from '../constants'
import type { AjDataSetByCodeVO } from '../dataset'
import type { AjReportPageReqVO, AjReportVO } from '../report'

/** 打印模板 */
export interface AjPrintVO {
  id?: number // 编号
  code: string // 模板编码：同租户唯一，创建后不可改
  name: string // 模板名称
  content?: string // 模板内容 JSON：paper 纸张、template HiPrint 模板
  setCode?: string // 关联的数据集编码：只在保存设计时修改
  remark?: string // 备注
  version?: number // 版本号（乐观锁）
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 保存打印模板设计请求 */
export interface AjPrintDesignReqVO {
  id: number // 编号
  content: string // 模板内容 JSON
  setCode?: string // 关联的数据集编码：不传沿用原关联，传空串解除关联
  version: number // 版本号：取自详情或上次保存设计的返回值
}

/** 复制打印模板请求 */
export interface AjPrintCopyReqVO {
  id: number // 源模板编号
  code: string // 新模板编码
  name: string // 新模板名称
}

/** 打印模板取数请求 */
export interface AjPrintDataReqVO {
  id: number // 模板编号
  version: number // 打开时的版本号：模板已被修改时拒绝，提示重新打开
  setParam?: string // 查询参数 JSON：{ 数据集编码: { 参数名: 值 } }
}

// 查询打印模板分页：与大屏、文档共用列表的查询条件、返回字段；备注在 description
export const getPrintPage = async (params: AjReportPageReqVO) => {
  return await request.get<PageResult<AjReportVO[]>>({
    url: '/report/aj/print/page',
    params
  })
}

// 查询打印模板详情
export const getPrint = async (id: number) => {
  return await request.get<AjPrintVO>({ url: '/report/aj/print/get', params: { id } })
}

// 按编码查询打印模板：signal 中止时静默取消，不弹错误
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

// 修改打印模板：只改名称、备注，必须带 version
export const updatePrint = async (data: AjPrintVO) => {
  return await request.put<boolean>({ url: '/report/aj/print/update', data })
}

// 保存打印模板设计：返回新的版本号
export const designPrint = async (data: AjPrintDesignReqVO) => {
  return await request.put<number>({ url: '/report/aj/print/design', data })
}

// 删除打印模板
export const deletePrint = async (id: number) => {
  return await request.delete({ url: '/report/aj/print/delete', params: { id } })
}

// 复制打印模板
export const copyPrint = async (data: AjPrintCopyReqVO) => {
  return await request.post<number>({ url: '/report/aj/print/copy', data })
}

// 获得模板关联的数据集：未关联或数据集已删除时为空
export const getPrintDataSet = async (id: number) => {
  return await request.get<AjDataSetByCodeVO | null>({
    url: '/report/aj/print/get-data-set',
    params: { id }
  })
}

// 按模板关联的数据集取数
export const getPrintData = async (data: AjPrintDataReqVO) => {
  return await request.post<Record<string, any>[]>({
    url: '/report/aj/print/data',
    data,
    timeout: AJ_DATA_REQUEST_TIMEOUT
  })
}
