import request from '@/config/axios'

/** HRM 员工字段配置 VO */
export interface HrmEmployeeFieldConfigRespVO {
  name: string // 字段名称
  title: string // 字段标题
  groupName: string // 字段分组名称
  visible: boolean // 是否显示
  editable?: boolean // 是否允许员工编辑
  visibleLocked: boolean // 是否锁定显示
  editableLocked: boolean // 是否锁定编辑
}

/** HRM 员工字段配置保存 VO */
export interface HrmEmployeeFieldConfigSaveReqVO {
  name: string // 字段名称
  visible: boolean // 是否显示
  editable?: boolean // 是否允许员工编辑
}

/** HRM 新建员工字段配置保存 VO */
export interface HrmEmployeeCreateFieldConfigSaveReqVO {
  entryStatus: number // 入职状态，参见 HrmEmployeeEntryStatusEnum 枚举
  fields: HrmEmployeeFieldConfigSaveReqVO[] // 字段配置列表
}

/** HRM 员工档案字段配置保存 VO */
export interface HrmEmployeeArchiveFieldConfigSaveReqVO {
  fields: HrmEmployeeFieldConfigSaveReqVO[] // 字段配置列表
}

/** 查询新建员工字段配置列表 */
export const getEmployeeCreateFieldConfigList = async (entryStatus: number) => {
  return await request.get<HrmEmployeeFieldConfigRespVO[]>({
    url: '/hrm/employee/config/create-field/list',
    params: { entryStatus }
  })
}

/** 保存新建员工字段配置 */
export const saveEmployeeCreateFieldConfig = async (
  data: HrmEmployeeCreateFieldConfigSaveReqVO
) => {
  return await request.put<boolean>({ url: '/hrm/employee/config/create-field/save', data })
}

/** 查询员工档案字段配置列表 */
export const getEmployeeArchiveFieldConfigList = async () => {
  return await request.get<HrmEmployeeFieldConfigRespVO[]>({
    url: '/hrm/employee/config/archive-field/list'
  })
}

/** 保存员工档案字段配置 */
export const saveEmployeeArchiveFieldConfig = async (
  data: HrmEmployeeArchiveFieldConfigSaveReqVO
) => {
  return await request.put<boolean>({ url: '/hrm/employee/config/archive-field/save', data })
}
