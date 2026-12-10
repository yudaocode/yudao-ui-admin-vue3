import request from '@/config/axios'

/** AI 短剧生成任务分页 Request VO */
export interface AiDramaTaskPageReqVO extends PageParam {
  type?: number // 任务类型，参见 AiDramaTaskTypeEnum 枚举，对应 ai1_drama_task_type 字典
  status?: number // 状态，参见 AiDramaStatusEnum 枚举
  userId?: number // 用户编号
  projectId?: number // 项目编号
  modelId?: number // 模型编号
  updateTime?: string[] // 更新时间
}

/** AI 短剧生成任务操作 Request VO：重新提交、同步状态、标记失败 */
export interface AiDramaTaskActionReqVO {
  type: number // 任务类型，参见 AiDramaTaskTypeEnum 枚举
  id: number // 记录编号
}

/** AI 短剧生成任务 Response VO：由角色形象、场景、视觉资产、分镜、成片记录汇总而来 */
export interface AiDramaTaskRespVO {
  type: number // 任务类型，参见 AiDramaTaskTypeEnum 枚举，对应 ai1_drama_task_type 字典
  id: number // 记录编号
  projectId: number // 项目编号
  projectName?: string // 项目名称
  userId?: number // 用户编号
  userNickname?: string // 用户昵称
  title?: string // 任务标题
  status: number // 状态，参见 AiDramaStatusEnum 枚举
  errorMessage?: string // 失败原因
  prompt?: string // 提示词
  modelId?: number // 模型编号
  taskId?: string // 上游任务编号
  resultUrl?: string // 结果地址
  timeout?: boolean // 是否已超时：进行中且超过 60 分钟未更新
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 查询生成任务分页：由角色形象、场景、视觉资产、镜头视频、成片的状态汇总 */
export const getDramaTaskPage = async (params: AiDramaTaskPageReqVO) => {
  return await request.get<PageResult<AiDramaTaskRespVO[]>>({ url: `/ai1/drama/task/page`, params })
}

/** 重新提交生成任务：只支持已失败的任务；使用上次的模型 */
export const resubmitDramaTask = async (data: AiDramaTaskActionReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/task/resubmit`, data })
}

/** 同步生成任务状态：只支持生成中、转存中的镜头视频 */
export const syncDramaTask = async (data: AiDramaTaskActionReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/task/sync`, data })
}

/** 标记生成任务失败：只支持进行中的任务 */
export const updateDramaTaskFail = async (data: AiDramaTaskActionReqVO) => {
  return await request.put<boolean>({ url: `/ai1/drama/task/update-fail`, data })
}
