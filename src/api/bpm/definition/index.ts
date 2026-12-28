import type { BpmModelMetaInfoVO } from '@/api/bpm/model'
import request from '@/config/axios'

/** 流程定义分页查询 Request VO */
export interface BpmProcessDefinitionPageReqVO extends PageParam {
  key?: string // 流程标识
}

/** 流程定义 Response VO */
export interface BpmProcessDefinitionRespVO extends Partial<BpmModelMetaInfoVO> {
  id: string // 编号
  version: number // 版本
  name: string // 流程名称
  key: string // 流程标识
  category?: string // 流程分类
  categoryName?: string // 流程分类名字
  modelType?: number // 流程模型的类型，参见 BpmModelTypeEnum 枚举
  modelId?: string // 流程模型的编号
  formConf?: string // 表单的配置，JSON 字符串；表单类型为 BpmModelFormTypeEnum.NORMAL 时非空
  formFields?: string[] // 表单项的数组
  formName?: string // 表单名字
  suspensionState: number // 中断状态，参见 Flowable SuspensionState 枚举
  deploymentTime?: Date // 部署时间
  bpmnXml?: string // BPMN XML
  simpleModel?: string // SIMPLE 设计器模型数据，JSON 格式
}

/** 查询流程定义 */
export const getProcessDefinition = async (id?: string, key?: string) => {
  return await request.get<BpmProcessDefinitionRespVO | null>({
    url: '/bpm/process-definition/get',
    params: { id, key }
  })
}

/** 查询流程定义分页 */
export const getProcessDefinitionPage = async (params: BpmProcessDefinitionPageReqVO) => {
  return await request.get<PageResult<BpmProcessDefinitionRespVO>>({
    url: '/bpm/process-definition/page',
    params
  })
}

/** 查询流程定义列表 */
export const getProcessDefinitionList = async (params: { suspensionState: number }) => {
  return await request.get<BpmProcessDefinitionRespVO[]>({
    url: '/bpm/process-definition/list',
    params
  })
}

/** 查询流程定义精简列表（后端只返回 id、name、key） */
export const getSimpleProcessDefinitionList = async () => {
  return await request.get<BpmProcessDefinitionRespVO[]>({
    url: '/bpm/process-definition/simple-list'
  })
}
