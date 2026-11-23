// TODO @AI：是不是去掉，都换成我们系统自带的 api 噢？
/**
 * 大屏设计器用到的接口适配层：
 * 源 api/bigscreen、api/report、api/file、api/dict-data、api/reportShare 中设计器、查看器实际调用的函数，
 * 同名导出，内部调宿主接口（api/report/ajreport 下的接口文件），返回源的旧形状 { code: '200', data }；
 * 失败时返回 { code: 错误码字符串, message }，不抛出，调用处的 `code != 200` 判断不用改。
 * （宿主 axios 封装失败时已弹出提示，这里只负责转成旧形状。）
 *
 * 匿名分享页：setShareAccessToken(token) 之后，detailDashboard、getData 改调匿名接口
 * （请求头 Aj-Share-Token，不带登录令牌，遇 401 不跳登录页）；clearShareAccessToken() 恢复。
 * 分享页通过 setShareAccessRejectedHandler 注册回调，匿名请求被服务端判为「链接已失效」时立即收到通知。
 */
import {
  getDashboard,
  saveDashboard,
  getDashboardData,
  exportDashboard as exportDashboardApi,
  importDashboard as importDashboardApi,
  getShareDashboard,
  getShareDashboardData
} from '@/api/report/ajreport/dashboard'
import { getSimpleDataSetList, getDataSetByCode } from '@/api/report/ajreport/dataset'
import { getFilePage } from '@/api/infra/file'
import { useUpload } from '@/components/UploadFile/src/useUpload'

// ========== 匿名分享访问令牌 ==========
let shareAccessToken = ''
/** 分享被服务端拒绝时的回调（由分享页注册）：令牌失效、分享撤销或过期后立即通知，不等下一次续期 */
let shareAccessRejectedHandler = null
/** 后端对令牌失效、分享撤销、过期统一返回的错误码 AJ_SHARE_LINK_INVALID */
const SHARE_LINK_INVALID_CODE = '1003002191'

export function setShareAccessToken(token) {
  shareAccessToken = token || ''
}

export function clearShareAccessToken() {
  shareAccessToken = ''
}

export function setShareAccessRejectedHandler(handler) {
  shareAccessRejectedHandler = typeof handler === 'function' ? handler : null
}

// ========== 旧形状转换 ==========
const ok = (data) => ({ code: '200', data })

const fail = (error) => {
  const code = error && error.code !== undefined && error.code !== null ? String(error.code) : '500'
  let message = ''
  if (typeof error === 'string') {
    message = error
  } else if (error && error.message) {
    message = error.message
  }
  return { code: code === '200' || code === '0' ? '500' : code, message: message || '请求失败' }
}

const call = async (fn) => {
  try {
    return ok(await fn())
  } catch (error) {
    return fail(error)
  }
}

// 匿名分享请求：服务端拒绝（令牌失效、分享撤销或过期）时通知分享页；
// 只在拒绝的是当前令牌时通知，续期前发出、续期后才返回的旧请求不再触发
const callShare = async (token, fn) => {
  const res = await call(fn)
  if (
    (res.code === SHARE_LINK_INVALID_CODE || res.code === '401') &&
    token === shareAccessToken &&
    shareAccessRejectedHandler
  ) {
    try {
      shareAccessRejectedHandler(res)
    } catch (error) {
      console.error('分享失效处理失败', error)
    }
  }
  return res
}

// ========== 源 api/bigscreen ==========

// 保存大屏设计
export function insertDashboard(data) {
  return call(() => saveDashboard(data))
}

// 预览、查询大屏详情
export function detailDashboard(reportCode) {
  const token = shareAccessToken
  if (token) {
    return callShare(token, () => getShareDashboard(token))
  }
  return call(() => getDashboard(reportCode))
}

// 数据集查询（启用的数据集精简列表）
export function queryAllDataSet() {
  return call(() => getSimpleDataSetList())
}

// 获取数据集信息：宿主按 setCode 取（get-by-code 只返回最少字段）
export function detailBysetId(setCode) {
  return call(() => getDataSetByCode(setCode))
}

// 获取动态数据：兼容「返回 { total, data }」和「直接返回数组」两种情况，统一成行数组放在 data 里
export function getData(data) {
  const token = shareAccessToken
  const toRows = (res) => {
    if (Array.isArray(res)) return res
    if (res && Array.isArray(res.data)) return res.data
    return []
  }
  if (token) {
    return callShare(token, async () => toRows(await getShareDashboardData(token, data)))
  }
  return call(async () => toRows(await getDashboardData(data)))
}

// 导出大屏：成功返回 Blob；失败返回字符串 'error'（同源）
export async function exportDashboard(param) {
  try {
    return await exportDashboardApi({
      reportCode: param.reportCode,
      showDataSet: param.showDataSet
    })
  } catch (error) {
    return 'error'
  }
}

// 导入大屏：参数 { reportCode, file }
export function importDashboard({ reportCode, file }) {
  return call(() => importDashboardApi(reportCode, file))
}

// ========== 源 api/file ==========

// 文件列表（图片选择弹窗）：入参 pageNo、pageSize，出参 { records, total }，行里补 urlPath
export function fileList(params = {}) {
  return call(async () => {
    const res = await getFilePage({
      pageNo: params.pageNo || 1,
      pageSize: params.pageSize || 10,
      type: 'image'
    })
    return {
      total: res.total,
      records: (res.list || []).map((item) => ({ ...item, urlPath: item.url }))
    }
  })
}

// 上传文件：走宿主文件服务（后端上传或前端直连，由宿主配置决定），直接返回完整地址
// 返回 { code: '200', data: { urlPath, url } }
export function fileUpload(file) {
  return call(async () => {
    const res = await useUpload().httpRequest({ file, filename: file.name })
    const url = res.data
    return { urlPath: url, url }
  })
}
