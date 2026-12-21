import request from '@/config/axios'

/** MES 安灯呼叫配置分页 Request VO */
export interface MesProAndonConfigPageReqVO extends PageParam {
  reason?: string // 呼叫原因
  level?: number // 级别
}

/** MES 安灯呼叫配置新增/修改 Request VO */
export interface MesProAndonConfigSaveReqVO {
  id?: number // 编号
  reason: string // 呼叫原因
  level: number // 级别
  handlerRoleId?: number // 处置人角色编号
  handlerUserId?: number // 处置人编号
  remark?: string // 备注
}

/** MES 安灯呼叫配置 Response VO */
export interface MesProAndonConfigRespVO {
  id: number // 编号
  reason?: string // 呼叫原因
  level?: number // 级别
  handlerRoleId?: number // 处置人角色编号
  handlerRoleName?: string // 处置人角色名称
  handlerUserId?: number // 处置人编号
  handlerUserNickname?: string // 处置人昵称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询安灯呼叫配置分页 */
export const getAndonConfigPage = async (params: MesProAndonConfigPageReqVO) => {
  return await request.get<PageResult<MesProAndonConfigRespVO>>({
    url: `/mes/pro/andon-config/page`,
    params
  })
}

/** 查询安灯呼叫配置列表 */
export const getAndonConfigList = async () => {
  return await request.get<MesProAndonConfigRespVO[]>({ url: `/mes/pro/andon-config/list` })
}

/** 查询安灯呼叫配置 */
export const getAndonConfig = async (id: number) => {
  return await request.get<MesProAndonConfigRespVO | null>({
    url: `/mes/pro/andon-config/get?id=` + id
  })
}

/** 新增安灯呼叫配置 */
export const createAndonConfig = async (data: MesProAndonConfigSaveReqVO) => {
  return await request.post<number>({ url: `/mes/pro/andon-config/create`, data })
}

/** 更新安灯呼叫配置 */
export const updateAndonConfig = async (data: MesProAndonConfigSaveReqVO) => {
  return await request.put<boolean>({ url: `/mes/pro/andon-config/update`, data })
}

/** 删除安灯呼叫配置 */
export const deleteAndonConfig = async (id: number) => {
  return await request.delete<boolean>({ url: `/mes/pro/andon-config/delete?id=` + id })
}
