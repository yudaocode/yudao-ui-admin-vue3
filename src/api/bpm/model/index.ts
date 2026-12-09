import request from '@/config/axios'
import type { BpmProcessDefinitionRespVO } from '@/api/bpm/definition'
import type { DeptSimpleBaseVO, UserSimpleBaseVO } from '@/api/bpm/process-instance'
import type { SimpleFlowNode } from '@/components/SimpleProcessDesignerV2/src/consts'

/** 流程模型的元数据 VO */
export interface BpmModelMetaInfoVO {
  icon?: string // 流程图标
  description?: string // 流程描述
  type: number // 流程类型，参见 BpmModelTypeEnum 枚举
  formType: number // 表单类型，参见 BpmModelFormTypeEnum 枚举
  formId?: number // 表单编号，在表单类型为 NORMAL 时必须非空
  formCustomCreatePath?: string // 自定义表单的提交路径，在表单类型为 CUSTOM 时必须非空
  formCustomViewPath?: string // 自定义表单的查看组件地址，在表单类型为 CUSTOM 时必须非空
  visible: boolean // 是否可见
  startUserIds?: number[] // 可发起用户编号数组
  startDeptIds?: number[] // 可发起部门编号数组
  managerUserIds?: number[] // 可管理用户编号数组
  sort?: number // 排序
  allowCancelRunningProcess?: boolean // 允许撤销审批中的申请
  allowWithdrawTask?: boolean // 允许审批人撤回任务
  processIdRule?: Record<string, any> // 流程 ID 规则
  autoApprovalType?: number // 自动去重类型
  titleSetting?: Record<string, any> // 标题设置
  summarySetting?: Record<string, any> // 摘要设置
  processBeforeTriggerSetting?: Record<string, any> // 流程前置通知设置
  processAfterTriggerSetting?: Record<string, any> // 流程后置通知设置
  taskBeforeTriggerSetting?: Record<string, any> // 任务前置通知设置
  taskAfterTriggerSetting?: Record<string, any> // 任务后置通知设置
  printTemplateSetting?: Record<string, any> // 自定义打印模板设置
}

/** 流程模型新增/修改 Request VO */
export interface BpmModelSaveReqVO extends BpmModelMetaInfoVO {
  id?: string // 编号
  key: string // 流程标识
  name: string // 流程名称
  category?: string // 流程分类
  bpmnXml?: string // BPMN XML
  simpleModel?: SimpleFlowNode // 仿钉钉流程设计模型对象
}

/** 流程模型 Response VO */
export interface BpmModelRespVO extends BpmModelMetaInfoVO {
  id: string // 编号
  key: string // 流程标识
  name: string // 流程名称
  category?: string // 流程分类编码
  categoryName?: string // 流程分类名字
  formName?: string // 表单名字
  createTime?: string // 创建时间
  startUsers?: UserSimpleBaseVO[] // 可发起的用户数组
  startDepts?: DeptSimpleBaseVO[] // 可发起的部门数组
  bpmnXml?: string // BPMN XML
  simpleModel?: SimpleFlowNode // 仿钉钉流程设计模型对象
  processDefinition?: BpmProcessDefinitionRespVO // 最新部署的流程定义
}

/** 流程模型更新状态 Request VO */
export interface BpmModelUpdateStateReqVO {
  id: string // 编号
  state: number // 状态，参见 Flowable SuspensionState 枚举
}

/** 流程模型更新 BPMN XML Request VO（类名沿用后端 BpmModeUpdateBpmnReqVO） */
export interface BpmModeUpdateBpmnReqVO {
  id: string // 流程编号
  bpmnXml: string // BPMN XML
}

/** 仿钉钉流程设计模型更新 Request VO */
export interface BpmSimpleModelUpdateReqVO {
  id: string // 流程模型编号
  simpleModel: SimpleFlowNode // 仿钉钉流程设计模型对象
}

/** 查询流程模型列表 */
export const getModelList = async (name: string | undefined) => {
  return await request.get<BpmModelRespVO[]>({ url: '/bpm/model/list', params: { name } })
}

/** 查询流程模型 */
export const getModel = async (id: string) => {
  return await request.get<BpmModelRespVO>({ url: '/bpm/model/get?id=' + id })
}

/** 更新流程模型 */
export const updateModel = async (data: BpmModelSaveReqVO) => {
  return await request.put<boolean>({ url: '/bpm/model/update', data: data })
}

/** 批量更新流程模型排序 */
export const updateModelSortBatch = async (ids: string[]) => {
  return await request.put<boolean>({
    url: `/bpm/model/update-sort-batch`,
    params: {
      ids: ids.join(',')
    }
  })
}

/** 更新流程模型的 BPMN XML */
export const updateModelBpmn = async (data: BpmModeUpdateBpmnReqVO) => {
  return await request.put<boolean>({ url: '/bpm/model/update-bpmn', data: data })
}

/** 更新流程模型状态 */
export const updateModelState = async (id: string, state: number) => {
  const data: BpmModelUpdateStateReqVO = {
    id: id,
    state: state
  }
  return await request.put<boolean>({ url: '/bpm/model/update-state', data: data })
}

/** 新增流程模型 */
export const createModel = async (data: BpmModelSaveReqVO) => {
  return await request.post<string>({ url: '/bpm/model/create', data: data })
}

/** 导入流程模型 */
export const importModel = async (file: File, key?: string, name?: string) => {
  const data = new FormData()
  data.append('file', file)
  if (key) {
    data.append('key', key)
  }
  if (name) {
    data.append('name', name)
  }
  return await request.post<string>({
    url: '/bpm/model/import',
    data,
    headersType: 'multipart/form-data'
  })
}

/** 导出流程模型 */
export const exportModel = async (id: string) => {
  return await request.get<BpmModelSaveReqVO>({ url: '/bpm/model/export?id=' + id })
}

/** 删除流程模型 */
export const deleteModel = async (id: string) => {
  return await request.delete<boolean>({ url: '/bpm/model/delete?id=' + id })
}

/** 部署流程模型 */
export const deployModel = async (id: string) => {
  return await request.post<boolean>({ url: '/bpm/model/deploy?id=' + id })
}

/** 清理流程模型 */
export const cleanModel = async (id: string) => {
  return await request.delete<boolean>({ url: '/bpm/model/clean?id=' + id })
}

/** 查询仿钉钉流程设计模型 */
export const getSimpleModel = async (id: string) => {
  return await request.get<SimpleFlowNode>({
    url: '/bpm/model/simple/get?id=' + id
  })
}

/** 更新仿钉钉流程设计模型 */
export const updateSimpleModel = async (data: BpmSimpleModelUpdateReqVO) => {
  return await request.post<boolean>({
    url: '/bpm/model/simple/update',
    data: data
  })
}
