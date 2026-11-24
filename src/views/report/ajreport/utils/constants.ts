/**
 * AJ-Report 一期页面用到的常量。
 *
 * 数据集类型、数据转换类型、报表类型的下拉和展示走宿主字典（DICT_TYPE.REPORT_AJ_DATA_SET_TYPE 等），
 * 这里只保留页面分支判断用到的取值；其余选项不是枚举字典，保留为前端常量。
 */

// TODO @AI：aj 字典，可能要去掉，全部换成我们的 system dict data、dict type 是否足够？DONE：够用。数据集类型、数据转换类型、报表类型新增宿主字典 report_aj_data_set_type、report_aj_data_set_transform_type、report_aj_report_type（初始化 SQL + DICT_TYPE），页面下拉和列表展示改用字典，删除对应的 *_OPTIONS；AJ_DATA_SET_TYPE、AJ_TRANSFORM_TYPE、AJ_REPORT_TYPE 只做分支判断，保留；CANCEL：分享有效天数（值参与过期时间计算，后端限 0~3650）、参数类型（只是可手工输入的提示）、HTTP 请求方法（协议固定值）不放字典，保留常量
// TODO @AI：应该可以去掉？目前字典应该都替换成我们的了呀。DONE：去掉 AjOption 接口；剩下的 HTTP 请求方法、参数类型、分享有效天数选项是本文件的固定值，不是字典，类型由 TS 推断；getOptionLabel 的参数改为内联的最小形状

/** 数据集类型取值，与后端 AjDataSetTypeEnum 一致；下拉、展示用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TYPE */
export const AJ_DATA_SET_TYPE = { SQL: 'sql', HTTP: 'http' }

/** 数据转换类型取值，与后端 AjDataSetTransformTypeEnum 一致；js、javaBean 是脚本，需要脚本权限；下拉用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE */
export const AJ_TRANSFORM_TYPE = { JS: 'js', GROOVY: 'javaBean', DICT: 'dict' }
/** 属于脚本的转换类型 */
export const AJ_SCRIPT_TRANSFORM_TYPES = [AJ_TRANSFORM_TYPE.JS, AJ_TRANSFORM_TYPE.GROOVY]
/** 脚本转换的编辑器语言、弹窗标题（Groovy 按 Java 高亮，同源） */
export const AJ_SCRIPT_TRANSFORM_EDITOR: Record<
  string,
  { language: 'javascript' | 'java'; title: string }
> = {
  [AJ_TRANSFORM_TYPE.JS]: { language: 'javascript', title: 'JS 脚本' },
  [AJ_TRANSFORM_TYPE.GROOVY]: { language: 'java', title: 'Java 脚本' }
}

/** 参数数据类型（源字典 RULE_PARAM_TYPE，源里只有 int；页面允许手工输入其他类型） */
export const AJ_PARAM_TYPE_OPTIONS = [{ label: 'int', value: 'int' }]

/** 分页参数名：数据集里带这两个参数时名称不可改 */
export const AJ_PAGE_PARAM_NAMES = ['pageNo', 'pageSize']

/** HTTP 数据集的请求方法（同源只提供 GET、POST；后端按 HttpMethod 接受其他方法，例如导入的定义） */
export const AJ_HTTP_METHOD_OPTIONS = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' }
]

/** 报表类型取值，与后端 AjReportTypeEnum 一致；下拉、展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = { DASHBOARD: 'report_screen', EXCEL: 'report_excel' } as const

/** Excel 报表导出类型，取值同源 ExportTypeEnum */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'gaea_template_excel',
  PDF: 'gaea_template_pdf'
} as const

/** 分享有效天数（源字典 SHARE_VAILD；值是天数，0 为永久） */
export const AJ_SHARE_VALID_DAYS = { FOREVER: 0, DAY_1: 1, DAY_7: 7, DAY_30: 30 }
export const AJ_SHARE_VALID_DAYS_OPTIONS = [
  { label: '永久有效', value: AJ_SHARE_VALID_DAYS.FOREVER },
  { label: '1天', value: AJ_SHARE_VALID_DAYS.DAY_1 },
  { label: '7天', value: AJ_SHARE_VALID_DAYS.DAY_7 },
  { label: '30天', value: AJ_SHARE_VALID_DAYS.DAY_30 }
]

/** 分享链接已失效的错误码（后端 AJ_SHARE_LINK_INVALID）：令牌失效、分享撤销、过期统一返回 */
export const AJ_SHARE_LINK_INVALID_CODE = '1003002191'

/** 分享链接前缀，后端拼上分享编码 */
export const getShareUrlPrefix = () => window.location.origin + '/report/aj/share-link/'

/** 分享链接超过 100 字符时后端只存相对路径，展示和复制时补上当前站点地址 */
export const resolveShareUrl = (url: string | undefined) => {
  if (!url) return ''
  return url.startsWith('/') ? window.location.origin + url : url
}

/** 编码类字段允许的字符：英文字母、数字、下划线（同源 validateEngOrNum） */
export const AJ_CODE_PATTERN = /^[_a-zA-Z0-9]+$/

/** 权限码 */
export const AJ_PERMISSION = {
  DATA_SET_SCRIPT: 'report:aj-data-set:script',
  DASHBOARD: {
    query: 'report:aj-dashboard:query',
    design: 'report:aj-dashboard:design',
    share: 'report:aj-dashboard:share'
  },
  EXCEL: {
    query: 'report:aj-excel:query',
    design: 'report:aj-excel:design',
    share: 'report:aj-excel:share'
  }
}

/** 按报表类型取查看、设计、分享的权限码 */
export const getReportPermission = (
  reportType: string | undefined,
  action: 'query' | 'design' | 'share'
) => {
  const group = reportType === AJ_REPORT_TYPE.EXCEL ? AJ_PERMISSION.EXCEL : AJ_PERMISSION.DASHBOARD
  return group[action]
}

/** 预览、设计页面的路由路径（路由由宿主静态路由提供） */
export const getReportPagePath = (reportType: string | undefined, page: 'viewer' | 'designer') => {
  return reportType === AJ_REPORT_TYPE.EXCEL
    ? `/report/aj/excel/${page}`
    : `/report/aj/dashboard/${page}`
}

/** 按值取选项标签，取不到时原样返回 */
export const getOptionLabel = (
  options: { label: string; value: string | number }[],
  value: string | number | undefined | null
) => {
  if (value === undefined || value === null || value === '') return ''
  return options.find((item) => String(item.value) === String(value))?.label ?? String(value)
}

/** JS 参数校验规则的初始模板（同源） */
export const AJ_VALIDATION_RULE_TEMPLATE = `function verification(data){\n\t//自定义脚本内容\n\t//可返回true/false单纯校验键入的data正确性\n\t//可返回文本，实时替换,比如当前时间等\n\t//return "2099-01-01 00:00:00";\n\treturn true;\n}`

/** JS 数据转换脚本的初始模板（同源） */
export const AJ_JS_TRANSFORM_TEMPLATE = `function dataTransform(data){\n\t//自定义脚本内容\n\treturn data;\n}`

/** Groovy（java 脚本）数据转换脚本的初始模板（同源，旧包名在后端编译前替换） */
export const AJ_GROOVY_TRANSFORM_TEMPLATE = `package com;

import com.alibaba.fastjson.JSONObject;
import com.anjiplus.template.gaea.business.modules.datasettransform.service.IGroovyHandler;

import java.util.List;

public class DemoGroovyHandler implements IGroovyHandler {

    @Override
    public List<JSONObject> transform(List<JSONObject> data) {

        return data;
    }
}`
