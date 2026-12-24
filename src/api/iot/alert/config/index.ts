import request from '@/config/axios'

/** IoT 告警配置分页 Request VO */
export interface IotAlertConfigPageReqVO extends PageParam {
  name?: string // 配置名称
  status?: number // 配置状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** IoT 告警配置新增/修改 Request VO */
export interface IotAlertConfigSaveReqVO {
  id?: number // 配置编号
  name: string // 配置名称
  description?: string // 配置描述
  level: number // 告警级别，参见 iot_alert_level 字典
  status: number // 配置状态，参见 CommonStatusEnum 枚举
  sceneRuleIds: number[] // 关联的场景联动规则编号数组
  receiveUserIds: number[] // 接收的用户编号数组
  receiveTypes: number[] // 接收的类型数组，参见 IotAlertReceiveTypeEnum 枚举
  smsTemplateCode?: string // 短信模板编号
  mailTemplateCode?: string // 邮件模板编号
  notifyTemplateCode?: string // 站内信模板编号
}

/** IoT 告警配置 Response VO */
export interface IotAlertConfigRespVO {
  id: number // 配置编号
  name: string // 配置名称
  description?: string // 配置描述
  level: number // 告警级别，参见 iot_alert_level 字典
  status: number // 配置状态，参见 CommonStatusEnum 枚举
  sceneRuleIds: number[] // 关联的场景联动规则编号数组
  receiveUserIds: number[] // 接收的用户编号数组
  receiveUserNames: string[] // 接收的用户名称数组
  receiveTypes: number[] // 接收的类型数组，参见 IotAlertReceiveTypeEnum 枚举
  smsTemplateCode?: string // 短信模板编号
  mailTemplateCode?: string // 邮件模板编号
  notifyTemplateCode?: string // 站内信模板编号
  createTime: Date // 创建时间
}

/** 查询告警配置分页 */
export const getAlertConfigPage = async (params: IotAlertConfigPageReqVO) => {
  return await request.get<PageResult<IotAlertConfigRespVO>>({
    url: `/iot/alert-config/page`,
    params
  })
}

/** 查询告警配置 */
export const getAlertConfig = async (id: number) => {
  return await request.get<IotAlertConfigRespVO>({ url: `/iot/alert-config/get?id=` + id })
}

/** 新增告警配置 */
export const createAlertConfig = async (data: IotAlertConfigSaveReqVO) => {
  return await request.post<number>({ url: `/iot/alert-config/create`, data })
}

/** 更新告警配置 */
export const updateAlertConfig = async (data: IotAlertConfigSaveReqVO) => {
  return await request.put<boolean>({ url: `/iot/alert-config/update`, data })
}

/** 删除告警配置 */
export const deleteAlertConfig = async (id: number) => {
  return await request.delete<boolean>({ url: `/iot/alert-config/delete?id=` + id })
}

/** 查询告警配置精简列表 */
export const getSimpleAlertConfigList = async (status?: number) => {
  return await request.get<IotAlertConfigRespVO[]>({
    url: `/iot/alert-config/simple-list`,
    params: { status }
  })
}
