// ========== CRM 数据权限 ==========

/**
 * CRM 业务类型枚举
 *
 * @author HUIHUI
 */
export enum BizTypeEnum {
  CRM_CLUE = 1, // 线索
  CRM_CUSTOMER = 2, // 客户
  CRM_CONTACT = 3, // 联系人
  CRM_BUSINESS = 4, // 商机
  CRM_CONTRACT = 5, // 合同
  CRM_PRODUCT = 6, // 产品
  CRM_RECEIVABLE = 7, // 回款
  CRM_RECEIVABLE_PLAN = 8 // 回款计划
}

/**
 * CRM 数据权限级别枚举
 */
export enum PermissionLevelEnum {
  OWNER = 1, // 负责人
  READ = 2, // 只读
  WRITE = 3 // 读写
}

/**
 * CRM 审批状态枚举
 */
export enum CrmAuditStatusEnum {
  DRAFT = 0, // 未提交
  PROCESS = 10, // 审批中
  APPROVE = 20, // 审核通过
  REJECT = 30, // 审核不通过
  CANCEL = 40 // 已取消
}

// ========== CRM 客户限制配置 ==========

/**
 * 客户限制配置类型
 */
export enum LimitConfType {
  /**
   * 拥有客户数限制
   */
  CUSTOMER_QUANTITY_LIMIT = 1,
  /**
   * 锁定客户数限制
   */
  CUSTOMER_LOCK_LIMIT = 2
}

// ========== CRM 业绩目标 ==========

export enum PerformanceConfigObjectTypeEnum {
  DEPT = 2,
  USER = 3
}
