import type { Router } from 'vue-router'
import type { SqlParamHint } from './sql-completion'

/**
 * AJ-Report 一期页面用到的常量。
 *
 * 数据集类型、数据转换类型、报表类型、分享有效期的下拉和展示走宿主字典（DICT_TYPE.REPORT_AJ_DATA_SET_TYPE 等），
 * 这里只保留页面分支判断用到的取值；其余选项不是枚举字典，保留为前端常量。
 */

/** 数据集类型取值，与后端 AjDataSetTypeEnum 一致；下拉、展示用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TYPE */
export const AJ_DATA_SET_TYPE = { SQL: 'sql', HTTP: 'http' }

/**
 * 经 HTTP 请求执行的数据源类型，与后端 AjDataSourceTypeEnum 的 Family.HTTP 一致；
 * 数据源精简列表只返回后端支持的类型，其余类型都是关系型数据库（JDBC）
 */
export const AJ_HTTP_DATA_SOURCE_TYPES = ['http', 'elasticsearch_sql']

/** MongoDB 数据源类型，与后端 AjDataSourceTypeEnum 的 Family.MONGODB 一致：数据集的查询是 JSON 查询配置，见后端 AjMongoExecutor */
export const AJ_MONGODB_DATA_SOURCE_TYPES = ['mongodb']
/** Redis 数据源类型，与后端 AjDataSourceTypeEnum 的 Family.REDIS 一致：数据集的查询是 JSON 查询配置，见后端 AjRedisExecutor */
export const AJ_REDIS_DATA_SOURCE_TYPES = ['redis']

/** 数据源的执行方式，与后端 AjDataSourceTypeEnum.Family 一致：数据集表单按它切换查询写法、参数说明和补全 */
export const AJ_DATA_SOURCE_FAMILY = {
  JDBC: 'jdbc',
  HTTP: 'http',
  MONGODB: 'mongodb',
  REDIS: 'redis'
} as const
export type AjDataSourceFamily = (typeof AJ_DATA_SOURCE_FAMILY)[keyof typeof AJ_DATA_SOURCE_FAMILY]

/** 数据源连接表单字段的输入框类型，与后端 AjDataSourceTypeRespVO.Field 的 inputType 一致；SELECT 是保留的下拉写法，后端当前不返回 */
export const AJ_DATA_SOURCE_INPUT_TYPE = {
  TEXT: 'text',
  PASSWORD: 'password',
  TEXTAREA: 'textarea',
  SELECT: 'select'
} as const

/** MongoDB 数据集的查询配置示例：只读 find，参数写在引号里，整体是 ${参数} 时按参数值的类型绑定 */
export const AJ_MONGODB_QUERY_EXAMPLE = `{
  "collection": "orders",
  "filter": { "status": "\${status}" },
  "projection": { "_id": 0 },
  "sort": { "createTime": -1 },
  "limit": 100
}`
/** Redis 数据集的查询配置示例：dataType 为 string、list、hash、set、zset，按单个 key 只读 */
export const AJ_REDIS_QUERY_EXAMPLE = `{
  "dataType": "hash",
  "key": "report:sales:\${month}"
}`

/** 数据转换类型取值，与后端 AjDataSetTransformTypeEnum 一致；js、javaBean 是脚本，需要脚本权限；下拉用字典 DICT_TYPE.REPORT_AJ_DATA_SET_TRANSFORM_TYPE */
export const AJ_TRANSFORM_TYPE = { JS: 'js', GROOVY: 'javaBean', DICT: 'dict' }
/** 数据转换的执行阶段，对应后端 AjDataSetTransformStageEnum；空按后置 */
export const AJ_TRANSFORM_STAGE = { BEFORE: 'before', AFTER: 'after' }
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

/**
 * 参数数据类型（源字典 RULE_PARAM_TYPE，源里只有 int；页面允许手工输入其他类型）
 * sql：校验脚本的返回值作为 SQL 片段拼入（如按参数返回 where 条件），其余类型的参数值只作为绑定值，见后端 AjSqlTemplate；
 * 带校验规则的参数改为或改离 sql 需要脚本权限（后端校验）
 */
export const AJ_PARAM_TYPE_OPTIONS = [
  { label: 'int', value: 'int' },
  { label: 'sql（脚本返回 SQL 片段）', value: 'sql' }
]

/**
 * 登录用户变量：SQL 数据集取数时由服务端写入当前管理后台登录用户，同后端 AjDataSetServiceImpl 的 LOGIN_* 常量；
 * 请求参数、参数示例值、前置处理都不能改写。匿名分享时编号、账号、昵称为空（NULL），角色为空列表；
 * 引号里只写一个登录用户变量（如 '${loginUsername}'）时整个引号为 NULL，与其他文字混写（如 '%${loginUsername}%'）时同普通参数为文本 null
 */
export const AJ_LOGIN_PARAM_HINTS: SqlParamHint[] = [
  {
    name: 'loginUserId',
    kind: 'login',
    description: '登录用户编号',
    usage: '登录用户编号（数字），写 ${loginUserId}'
  },
  {
    name: 'loginUsername',
    kind: 'login',
    description: '登录用户账号',
    usage: "登录用户账号，写 '${loginUsername}'，引号里不要混写其他文字；匿名分享时为 NULL"
  },
  {
    name: 'loginNickname',
    kind: 'login',
    description: '登录用户昵称',
    usage: "登录用户昵称，写 '${loginNickname}'，引号里不要混写其他文字；匿名分享时为 NULL"
  },
  {
    name: 'loginRoleCodes',
    kind: 'login',
    description: '登录用户角色标识',
    usage: '已开启角色的标识列表，写 in (${loginRoleCodes})；没有角色时为 in (NULL)'
  }
]

/** 数据集结果缓存时长上限（秒），同后端 AjDataSetSaveReqVO.CACHE_TIME_MAX；实际还受 yudao.report.ajreport.cache.max-ttl-seconds 限制 */
export const AJ_DATA_SET_CACHE_TIME_MAX = 86400

/** 分页参数名：数据集里带这两个参数时名称不可改 */
export const AJ_PAGE_PARAM_NAMES = ['pageNo', 'pageSize']

/** HTTP 数据集的请求方法（同源下拉提供 GET、POST、PUT、DELETE；后端按 HttpMethod 接受其他方法，例如导入的定义） */
export const AJ_HTTP_METHOD_OPTIONS = [
  { label: 'GET', value: 'GET' },
  { label: 'POST', value: 'POST' },
  { label: 'PUT', value: 'PUT' },
  { label: 'DELETE', value: 'DELETE' }
]

/** 报表类型取值，与后端 AjReportTypeEnum 一致；下拉、展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print'
} as const

/** 数据报表（文档域）可新建的类型：Excel、Word、PDF */
export const AJ_DOCUMENT_TYPES: string[] = [
  AJ_REPORT_TYPE.EXCEL,
  AJ_REPORT_TYPE.WORD,
  AJ_REPORT_TYPE.PDF
]

/** 可见范围，与后端一致：0 全部；1 指定用户、角色（创建人始终可见） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/**
 * 大屏 ZIP 导出方式（接口参数 showDataSet），与后端 AjDashboardExportTypeEnum 一致：0、1 同源；
 * 2 是完整包，附带数据集定义 dataset.json，需要数据集查询权限
 */
export const AJ_DASHBOARD_EXPORT_TYPE = { STATIC: 0, DYNAMIC: 1, WITH_DATA_SET: 2 } as const

/**
 * 大屏查看器的适配方式（大屏设置「适配方式」fitMode，保存在大屏上，后台预览、匿名分享都按它显示），与后端 AjDashboardFitModeEnum 一致：
 * 1 等比居中（缺省，库里列默认值）：宽高同比缩放，整屏完整显示在窗口内；
 * 2 定宽滚动：按窗口宽度缩放，高度超出时上下滚动；
 * 3 定高滚动：按窗口高度缩放，宽度超出时左右滚动；
 * 4 拉伸铺满：宽、高分别缩放铺满窗口（可能拉伸）；
 * 5 宽度自适应：不缩放，组件的左边距、宽度按窗口宽度同比伸缩，上边距、高度和字号保持设计值，高度超出时上下滚动。
 * 查询参数 ajDashboardFit 取 contain、width、height、fill、fluid 之一时只覆盖本次查看、不保存（原有的 ajDashboardFit=fill 照旧），
 * 查询参数沿用文字，不随保存值改成数字；ajDashboardFit 不并入组件取数参数，业务自己的 fit 等参数照常并入
 */
export const AJ_DASHBOARD_FIT_QUERY = 'ajDashboardFit'
export const AJ_DASHBOARD_FIT_MODE = {
  CONTAIN: 1,
  WIDTH: 2,
  HEIGHT: 3,
  FILL: 4,
  FLUID: 5
} as const
export type AjDashboardFitMode = (typeof AJ_DASHBOARD_FIT_MODE)[keyof typeof AJ_DASHBOARD_FIT_MODE]
/** 适配方式的选项（大屏设置、设计器预览下拉共用）；query 是查询参数 ajDashboardFit 的取值 */
export const AJ_DASHBOARD_FIT_OPTIONS: {
  code: AjDashboardFitMode
  query: string
  name: string
  tip: string
}[] = [
  { code: 1, query: 'contain', name: '等比居中', tip: '宽高同比缩放，整屏完整显示在窗口内' },
  { code: 2, query: 'width', name: '定宽滚动', tip: '按窗口宽度缩放，高度超出时上下滚动' },
  { code: 3, query: 'height', name: '定高滚动', tip: '按窗口高度缩放，宽度超出时左右滚动' },
  { code: 4, query: 'fill', name: '拉伸铺满', tip: '宽、高分别铺满窗口，可能拉伸' },
  {
    code: 5,
    query: 'fluid',
    name: '宽度自适应',
    tip: '组件宽度随窗口伸缩，高度和字号不变，高度超出时上下滚动'
  }
]
/** 是否合法的适配方式；不合法（含空值、新大屏还没有保存）时调用方按等比居中处理 */
export const isAjDashboardFitMode = (value: unknown): value is AjDashboardFitMode =>
  AJ_DASHBOARD_FIT_OPTIONS.some((option) => option.code === value)
/** 查询参数 ajDashboardFit 的取值转适配方式；不认识时返回 undefined */
export const parseAjDashboardFitQuery = (value: unknown): AjDashboardFitMode | undefined =>
  AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.query === value)?.code
/** 适配方式转查询参数 ajDashboardFit 的取值；不合法时返回 undefined */
export const toAjDashboardFitQuery = (mode: unknown): string | undefined =>
  AJ_DASHBOARD_FIT_OPTIONS.find((option) => option.code === mode)?.query

/** Excel 报表导出类型，同后端 AjExcelExportTypeEnum（源 ExportTypeEnum 的 gaea_template_* 取值已不再接受） */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word' // 芋道新增：导出 Word（docx），源没有
} as const

/** Excel 查看设置：查询参数的控件类型（上游跟进 UP-F01） */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select'
} as const

/** Excel 查看设置：展示分页的每页行数选项，第一个为默认（上游跟进 AF.23） */
export const AJ_EXCEL_PAGE_SIZES = [50, 20, 100, 200, 500]

/** Excel 查看设置：导出、打印的 A4 纸张方向（上游跟进 UP-F03） */
export const AJ_EXCEL_PAGE_ORIENTATION = {
  PORTRAIT: 'portrait',
  LANDSCAPE: 'landscape'
} as const

/**
 * 分享访问令牌的续期延迟（毫秒）：按实际剩余时间提前续期，剩余再短也在到期前发出。
 * 提前量为剩余时间的 20%，限制在 1 ~ 60 秒；且至少等剩余时间的一半，避免临近到期时连续请求
 *
 * @param remainMs 令牌剩余毫秒数；不大于 0 时立即续期（服务端会判断是否已失效）
 */
export const getShareTokenRefreshDelay = (remainMs: number) => {
  if (!(remainMs > 0)) return 0
  const lead = Math.min(60 * 1000, Math.max(1000, Math.floor(remainMs * 0.2)))
  return Math.max(remainMs - lead, Math.floor(remainMs / 2))
}

/** 续期遇到临时错误时最多重试的次数 */
export const AJ_SHARE_TOKEN_MAX_RETRY = 3

/**
 * 续期遇到临时错误时的重试延迟（毫秒）：令牌到期前重试，间隔取剩余时间的一半、最多 15 秒
 *
 * @param remainMs 令牌剩余毫秒数
 * @return 令牌已到期时返回 -1，表示不再重试
 */
export const getShareTokenRetryDelay = (remainMs: number) => {
  if (!(remainMs > 0)) return -1
  return Math.min(15 * 1000, Math.floor(remainMs / 2))
}

/** 分享链接已失效的错误码（后端 AJ_SHARE_LINK_INVALID）：令牌失效、分享撤销、过期统一返回 */
export const AJ_SHARE_LINK_INVALID_CODE = '1003002191'

/**
 * 分享链接转当前站点的完整地址：后端只存应用内路径 /report/aj/share-link/{编码}，
 * 按当前 Vue Router 的部署路径（VITE_BASE_PATH）解析，换域名、子路径部署后复制出的地址随之变化
 */
export const resolveShareUrl = (router: Router, url: string | undefined) => {
  return url ? window.location.origin + router.resolve(url).href : ''
}

/** 编码类字段允许的字符：英文字母、数字、下划线（同源 validateEngOrNum） */
export const AJ_CODE_PATTERN = /^[_a-zA-Z0-9]+$/

/** 权限码 */
export const AJ_PERMISSION = {
  DATA_SET_SCRIPT: 'report:aj:data-set:script',
  // 文档域：Excel、Word、PDF 共用一组权限
  DOCUMENT: {
    query: 'report:aj:document:query',
    create: 'report:aj:document:create',
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    design: 'report:aj:document:design',
    share: 'report:aj:document:share'
  },
  // 大屏域
  DASHBOARD: {
    query: 'report:aj:dashboard:query',
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    design: 'report:aj:dashboard:design',
    export: 'report:aj:dashboard:export',
    import: 'report:aj:dashboard:import',
    share: 'report:aj:dashboard:share'
  },
  // 打印域
  PRINT: {
    query: 'report:aj:print:query',
    create: 'report:aj:print:create',
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    design: 'report:aj:print:design',
    share: 'report:aj:print:share'
  }
}

/** 按报表类型取查看、设计、分享的权限码（Excel、Word、PDF 归文档域，大屏归大屏域，打印模板归打印域） */
export const getReportPermission = (
  reportType: string | undefined,
  action: 'query' | 'design' | 'share'
) => {
  const group =
    reportType === AJ_REPORT_TYPE.EXCEL ||
    reportType === AJ_REPORT_TYPE.WORD ||
    reportType === AJ_REPORT_TYPE.PDF
      ? AJ_PERMISSION.DOCUMENT
      : reportType === AJ_REPORT_TYPE.PRINT
        ? AJ_PERMISSION.PRINT
        : AJ_PERMISSION.DASHBOARD
  return group[action]
}

/**
 * 预览、设计页面的路由路径（路由由宿主静态路由提供）。
 * 打印模板的预览、设计器路由用 id 作查询参数（不是 reportCode），见 print/index.vue 的 handleOpenPage
 */
export const getReportPagePath = (reportType: string | undefined, page: 'viewer' | 'designer') => {
  if (reportType === AJ_REPORT_TYPE.PRINT) {
    return `/report/aj/print/${page}`
  }
  // 数据报表（Excel、Word、PDF）的页面都在 /report/aj/document 下，按类型分子路径
  if (reportType && AJ_DOCUMENT_TYPES.includes(reportType)) {
    return `/report/aj/document/${reportType}/${page}`
  }
  return `/report/aj/dashboard/${page}`
}

/** JS 参数校验规则的初始模板（同源） */
export const AJ_VALIDATION_RULE_TEMPLATE = `function verification(data){\n\t//自定义脚本内容\n\t//可返回true/false单纯校验键入的data正确性\n\t//可返回文本，实时替换,比如当前时间等\n\t//return "2099-01-01 00:00:00";\n\treturn true;\n}`

/** JS 数据转换脚本的初始模板（同源） */
export const AJ_JS_TRANSFORM_TEMPLATE = `function dataTransform(data){\n\t//自定义脚本内容\n\treturn data;\n}`

/**
 * Groovy（java 脚本）数据转换脚本的初始模板：实现后端的 AjGroovyHandler，数据行为 Fastjson2 的 JSONObject，其余同源
 */
export const AJ_GROOVY_TRANSFORM_TEMPLATE = `package com;

import com.alibaba.fastjson2.JSONObject;
import cn.iocoder.yudao.module.report.framework.ajreport.core.script.AjGroovyHandler;

import java.util.List;

public class DemoGroovyHandler implements AjGroovyHandler {

    @Override
    public List<JSONObject> transform(List<JSONObject> data) {

        return data;
    }
}`

/** 表格是否开启分页 */
export const isAjPageEnabled = (value: unknown): boolean =>
  value === true || value === 1 || value === 'true' || value === '1'
