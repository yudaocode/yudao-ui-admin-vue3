/** MES 单据状态常量 */
export const MesOrderStatusConstants = {
  DRAFT: 0,
  CONFIRMED: 1,
  APPROVING: 2,
  APPROVED: 3,
  FINISHED: 4,
  CANCELLED: 5
} as const

/** MES 保养维护类型枚举 */
export const MesMaintenTypeEnum = {
  REGULAR: 1, // 定期维护
  USAGE: 2 // 按使用次数维护
}

/** MES 物料/产品标识枚举 */
export const MesItemOrProductEnum = {
  ITEM: {
    label: '物料',
    value: 'ITEM'
  },
  PRODUCT: {
    label: '产品',
    value: 'PRODUCT'
  }
} as const

/** MES 假期类型枚举 */
export const HolidayType = {
  WORKDAY: 1, // 工作日
  HOLIDAY: 2 // 节假日
} as const

/** MES 轮班方式枚举 */
export const MesCalShiftTypeEnum = {
  SINGLE: 1, // 单白班
  TWO: 2, // 两班倒
  THREE: 3 // 三班倒
}

/** MES 生产工单状态枚举 */
export const MesProWorkOrderStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 已确认
  FINISHED: 2, // 已完成
  CANCELED: 3 // 已取消
}

/** MES 工单类型枚举 */
export const MesProWorkOrderTypeEnum = {
  SELF: 1, // 自行生产
  OUTSOURCE: 2, // 代工
  PURCHASE: 3 // 采购
}

/** MES 工单来源类型枚举 */
export const MesProWorkOrderSourceTypeEnum = {
  ORDER: 1, // 客户订单
  STORE: 2 // 库存备货
}

/** MES 生产任务状态枚举 */
export const MesProTaskStatusEnum = {
  PREPARE: MesOrderStatusConstants.DRAFT, // 草稿
  FINISHED: MesOrderStatusConstants.FINISHED, // 已完成
  CANCELED: MesOrderStatusConstants.CANCELLED // 已取消
}

/** MES 点检保养项目类型枚举（对应字典 mes_dv_subject_type） */
export const MesDvSubjectTypeEnum = {
  CHECK: 1, // 点检
  MAINTENANCE: 2 // 保养
}

/** MES 点检保养方案状态枚举 */
export const MesDvCheckPlanStatusEnum = {
  PREPARE: 0, // 草稿
  ENABLED: 1 // 已启用
}

/** MES 质检结果值类型枚举 */
export const MesQcResultValueType = {
  FLOAT: 1, // 浮点
  INTEGER: 2, // 整数
  TEXT: 3, // 文本
  DICT: 4, // 字典
  FILE: 5 // 文件
} as const

/** MES 质检类型枚举 */
export const MesQcTypeEnum = {
  IQC: 1, // 来料检验
  IPQC: 2, // 过程检验
  OQC: 3, // 出货检验
  RQC: 4 // 退货检验
}

/** MES 质检单状态枚举 */
export const MesQcStatusEnum = {
  DRAFT: MesOrderStatusConstants.DRAFT,
  FINISHED: MesOrderStatusConstants.FINISHED
}

/** MES 到货通知单状态枚举 */
export const MesWmArrivalNoticeStatusEnum = {
  PREPARE: MesOrderStatusConstants.DRAFT,
  PENDING_QC: MesOrderStatusConstants.APPROVING,
  PENDING_RECEIPT: MesOrderStatusConstants.APPROVED,
  FINISHED: MesOrderStatusConstants.FINISHED
}

/** MES 盘点类型枚举 */
export const MesWmStockTakingTypeEnum = {
  STATIC: 1,
  DYNAMIC: 2
}

/** MES 发货通知单状态枚举 */
export const MesWmSalesNoticeStatusEnum = {
  PREPARE: MesOrderStatusConstants.DRAFT,
  APPROVED: MesOrderStatusConstants.APPROVED
}

/** MES 自动编码规则 Code 枚举 */
export const MesAutoCodeRuleCode = {
  MD_ITEM_TYPE_CODE: 'MD_ITEM_TYPE_CODE', // 物料分类编码
  MD_ITEM_CODE: 'MD_ITEM_CODE', // 物料编码
  MD_VENDOR_CODE: 'MD_VENDOR_CODE', // 供应商编码
  MD_CLIENT_CODE: 'MD_CLIENT_CODE', // 客户编码
  MD_WORKSTATION_CODE: 'MD_WORKSTATION_CODE', // 工作站编码
  MD_WORKSHOP_CODE: 'MD_WORKSHOP_CODE', // 车间编码
  TM_TOOL_CODE: 'TM_TOOL_CODE', // 工具编码
  TM_TOOL_TYPE_CODE: 'TM_TOOL_TYPE_CODE', // 工具类型编码
  WM_ARRIVAL_NOTICE_CODE: 'WM_ARRIVAL_NOTICE_CODE', // 到货通知单编码
  WM_ITEM_RECEIPT_CODE: 'WM_ITEM_RECEIPT_CODE', // 采购入库单编码
  WM_RETURN_VENDOR_CODE: 'WM_RETURN_VENDOR_CODE', // 采购退货单编码
  WM_PRODUCT_ISSUE_CODE: 'WM_PRODUCT_ISSUE_CODE', // 生产领料出库单编码
  WM_RETURN_ISSUE_CODE: 'WM_RETURN_ISSUE_CODE', // 生产退料单编码
  WM_RETURN_SALES_CODE: 'WM_RETURN_SALES_CODE', // 销售退货单编码
  PRODUCTRECPT_CODE: 'PRODUCTRECPT_CODE', // 产品入库单编码
  WM_SALES_NOTICE_CODE: 'WM_SALES_NOTICE_CODE', // 发货通知单编码
  WM_SN_CODE: 'WM_SN_CODE', // SN 码
  WM_PACKAGE_CODE: 'WM_PACKAGE_CODE', // 装箱单编码
  WM_BATCH_CODE: 'WM_BATCH_CODE', // 批次编码
  PRO_TASK_CODE: 'PRO_TASK_CODE', // 生产任务编码
  QC_IQC_CODE: 'QC_IQC_CODE', // 来料检验单编码
  QC_IPQC_CODE: 'QC_IPQC_CODE', // 过程检验单编码
  QC_OQC_CODE: 'QC_OQC_CODE', // 出货检验单编码
  QC_RQC_CODE: 'QC_RQC_CODE', // 退货检验单编码
  WM_WAREHOUSE_CODE: 'WM_WAREHOUSE_CODE', // 仓库编码
  WM_LOCATION_CODE: 'WM_LOCATION_CODE', // 库区编码
  WM_AREA_CODE: 'WM_AREA_CODE', // 库位编码
  WM_PRODUCT_SALES_CODE: 'WM_PRODUCT_SALES_CODE', // 销售出库单编码
  WM_MISC_ISSUE_CODE: 'WM_MISC_ISSUE_CODE', // 杂项出库单编码
  WM_MISC_RECEIPT_CODE: 'WM_MISC_RECEIPT_CODE', // 杂项入库单编码
  WM_STOCK_TAKING_PLAN_CODE: 'WM_STOCK_TAKING_PLAN_CODE', // 盘点方案编码
  WM_STOCK_TAKING_CODE: 'WM_STOCK_TAKING_CODE', // 盘点任务编码
  TRANSFER_CODE: 'TRANSFER_CODE', // 转移调拨单编码
  WM_OUTSOURCE_ISSUE_CODE: 'WM_OUTSOURCE_ISSUE_CODE', // 外协发料单编码
  CAL_TEAM_CODE: 'CAL_TEAM_CODE', // 班组编码
  CAL_PLAN_CODE: 'CAL_PLAN_CODE', // 排班计划编码
  DV_MACHINERY_CODE: 'DV_MACHINERY_CODE', // 设备编码
  DV_MACHINERY_TYPE_CODE: 'DV_MACHINERY_TYPE_CODE', // 设备类型编码
  DV_CHECK_PLAN_CODE: 'DV_CHECK_PLAN_CODE', // 点检保养方案编码
  DV_SUBJECT_CODE: 'DV_SUBJECT_CODE', // 点检保养项目编码
  DV_REPAIR_CODE: 'DV_REPAIR_CODE', // 维修单编码
  PRO_PROCESS_CODE: 'PRO_PROCESS_CODE', // 工序编码
  PRO_ROUTE_CODE: 'PRO_ROUTE_CODE', // 工艺路线编码
  PRO_FEEDBACK_CODE: 'PRO_FEEDBACK_CODE', // 生产报工单编码
  PRO_WORK_ORDER_CODE: 'PRO_WORK_ORDER_CODE', // 生产工单编码
  QC_DEFECT_CODE: 'QC_DEFECT_CODE', // 缺陷类型编码
  QC_TEMPLATE_CODE: 'QC_TEMPLATE_CODE', // 质检方案编码
  QC_INDICATOR_CODE: 'QC_INDICATOR_CODE', // 检测项编码
  PRO_CARD_CODE: 'PRO_CARD_CODE' // 流转卡编码
} as const

/** MES 条码业务类型枚举（对应后端 BarcodeBizTypeEnum） */
export enum BarcodeBizTypeEnum {
  // WM 仓库模块 [100, 200)
  WAREHOUSE = 102,
  LOCATION = 103,
  AREA = 104,
  PACKAGE = 105,
  STOCK = 106,
  BATCH = 107,
  SN = 109,
  // PRO 生产模块 [300, 400)
  PROCARD = 300,
  WORKORDER = 301,
  TRANSORDER = 302,
  TASK = 303,
  // DV 设备模块 [400, 500)
  MACHINERY = 400,
  // TM 工具模块 [500, 600)
  TOOL = 500,
  // MD 主数据模块 [600, 700)
  ITEM = 600,
  VENDOR = 601,
  WORKSTATION = 602,
  WORKSHOP = 603,
  USER = 604,
  CLIENT = 605
}
