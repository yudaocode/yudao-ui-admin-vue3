<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { PmsWorkItemSaveReqVO } from '@/api/pms/pm/workitem'

import { getProject } from '@/api/pms/pm/project'
import { createWorkItem, getWorkItem, updateWorkItem } from '@/api/pms/pm/workitem'
import {
  DICT_TYPE,
  PmsProjectType,
  PmsWorkItemDefectType,
  PmsWorkItemPriority,
  PmsWorkItemType
} from '@/utils/constants'
import { getDictLabel, getIntDictOptions } from '@/utils/dict'
import { IterationSelect } from '@/views/pms/pm/iteration/components'
import { ProjectMemberSelect } from '@/views/pms/pm/project/components'

import { WorkItemSelect } from '../../components'
import { WorkItemLabelList, WorkItemLabelSelect } from '../../label/components'

defineOptions({ name: 'PmsWorkItemForm' })
const emit = defineEmits<{ success: [] }>()

interface WorkItemCreateContext {
  projectId: number
  projectType: number
  type: number
  iterationId?: number
}

const message = useMessage()

const dialogVisible = ref(false)
const projectId = ref(0)
const projectType = ref<number>(PmsProjectType.GENERAL)
const type = ref<number>(PmsWorkItemType.TASK)
const workItemTypeName = computed(() => getDictLabel(DICT_TYPE.PMS_WORK_ITEM_TYPE, type.value))
const title = computed(() => `${formData.value.id ? '编辑' : '新建'}${workItemTypeName.value}`)
const formLoading = ref(false)
const formData = ref<PmsWorkItemSaveReqVO>(getDefaultFormData())
const formRules = computed(() => ({
  name: [{ required: true, message: `${workItemTypeName.value}标题不能为空`, trigger: 'blur' }],
  priority: [{ required: true, message: '优先级不能为空', trigger: 'change' }],
  startTime: [{ validator: validateWorkItemTimeRange, trigger: 'change' }],
  endTime: [{ validator: validateWorkItemTimeRange, trigger: 'change' }],
  defectType:
    type.value === PmsWorkItemType.DEFECT
      ? [{ required: true, message: '缺陷类型不能为空', trigger: 'change' }]
      : []
}))
const formRef = ref<FormInstance>()
const labelManageRef = ref<InstanceType<typeof WorkItemLabelList>>()
const labelSelectRef = ref<InstanceType<typeof WorkItemLabelSelect>>()

/** 打开表单 */
async function open(id?: number, createContext?: WorkItemCreateContext) {
  formLoading.value = true
  try {
    if (id) {
      // 修改场景通过工作项详情确定项目和事项类型
      const workItem = await getWorkItem(id)
      projectId.value = workItem.projectId
      projectType.value = (await getProject(workItem.projectId)).type
      type.value = workItem.type
      formData.value = {
        ...workItem,
        fileUrls: workItem.fileUrls ?? [],
        labelIds: workItem.labelIds ?? []
      }
      dialogVisible.value = true
      return
    }
    // 新建场景没有工作项编号，需要由业务入口提供项目和事项类型
    if (!createContext) {
      return
    }
    projectId.value = createContext.projectId
    projectType.value = createContext.projectType
    type.value = createContext.type
    resetForm()
    formData.value.iterationId = createContext.iterationId
    dialogVisible.value = true
  } finally {
    formLoading.value = false
  }
}

/** 校验工作项时间范围 */
function validateWorkItemTimeRange(
  _rule: unknown,
  _value: unknown,
  callback: (error?: Error) => void
) {
  if (
    formData.value.startTime &&
    formData.value.endTime &&
    Number(formData.value.startTime) >= Number(formData.value.endTime)
  ) {
    callback(new Error('开始时间必须早于截止时间'))
    return
  }
  callback()
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    // 提交请求
    if (!formData.value.id) {
      await createWorkItem(formData.value)
      message.success('创建成功')
    } else {
      await updateWorkItem(formData.value)
      message.success('更新成功')
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = getDefaultFormData()
  formRef.value?.resetFields()
}

/** 获得表单默认值 */
function getDefaultFormData(): PmsWorkItemSaveReqVO {
  return {
    projectId: projectId.value,
    type: type.value,
    name: '',
    priority: PmsWorkItemPriority.MEDIUM,
    memberUserIds: [],
    progress: 0,
    defectType: type.value === PmsWorkItemType.DEFECT ? PmsWorkItemDefectType.FUNCTION : undefined,
    fileUrls: [],
    labelIds: [],
    childWorkItemNames: []
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" max-height="55vh" scroll :title="title" width="900px">
    <ElForm
      ref="formRef"
      v-loading="formLoading"
      :model="formData"
      :rules="formRules"
      label-width="96px"
    >
      <ElFormItem :label="`${workItemTypeName}标题`" prop="name">
        <ElInput
          v-model="formData.name"
          maxlength="100"
          :placeholder="`请输入${workItemTypeName}标题`"
        />
      </ElFormItem>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="优先级" prop="priority">
            <ElSelect v-model="formData.priority" class="!w-100%">
              <ElOption
                v-for="option in getIntDictOptions(DICT_TYPE.PMS_WORK_ITEM_PRIORITY)"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="负责人" prop="assigneeUserId">
            <ProjectMemberSelect
              v-model="formData.assigneeUserId"
              class="!w-100%"
              :project-id="projectId"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="开始时间" prop="startTime">
            <ElDatePicker
              v-model="formData.startTime"
              class="!w-100%"
              clearable
              placeholder="请选择开始时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="截止时间" prop="endTime">
            <ElDatePicker
              v-model="formData.endTime"
              class="!w-100%"
              clearable
              placeholder="请选择截止时间"
              type="datetime"
              value-format="x"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol v-if="projectType === PmsProjectType.AGILE" :span="12">
          <ElFormItem label="所属迭代" prop="iterationId">
            <IterationSelect
              v-model="formData.iterationId"
              class="!w-100%"
              :project-id="projectId"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="projectType === PmsProjectType.AGILE ? 12 : 24">
          <ElFormItem label="父级工作项" prop="parentId">
            <WorkItemSelect
              v-model="formData.parentId"
              class="!w-100%"
              :exclude-id="formData.id"
              placeholder="请选择父级工作项"
              :project-id="projectId"
              :type="type"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow
        v-if="projectType === PmsProjectType.AGILE && type !== PmsWorkItemType.REQUIREMENT"
        :gutter="20"
      >
        <ElCol :span="12">
          <ElFormItem label="关联需求" prop="relatedRequirementId">
            <WorkItemSelect
              v-model="formData.relatedRequirementId"
              class="!w-100%"
              placeholder="请选择关联需求"
              :project-id="projectId"
              :type="PmsWorkItemType.REQUIREMENT"
            />
          </ElFormItem>
        </ElCol>
        <ElCol v-if="type === PmsWorkItemType.DEFECT" :span="12">
          <ElFormItem label="缺陷类型" prop="defectType">
            <ElSelect v-model="formData.defectType" class="!w-100%">
              <ElOption
                v-for="option in getIntDictOptions(DICT_TYPE.PMS_WORK_ITEM_DEFECT_TYPE)"
                :key="option.value"
                :label="option.label"
                :value="option.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="20">
        <ElCol :span="12">
          <ElFormItem label="预估工时" prop="estimatedHours">
            <ElInputNumber
              v-model="formData.estimatedHours"
              class="!w-100%"
              :min="0"
              placeholder="请输入预估工时"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="完成进度" prop="progress">
            <ElSlider v-model="formData.progress" show-input :max="100" :min="0" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="参与人" prop="memberUserIds">
        <ProjectMemberSelect
          v-model="formData.memberUserIds"
          class="!w-100%"
          multiple
          :project-id="projectId"
        />
      </ElFormItem>
      <ElFormItem label="标签" prop="labelIds">
        <div class="flex w-100% gap-8px">
          <WorkItemLabelSelect ref="labelSelectRef" v-model="formData.labelIds" class="flex-1" />
          <ElButton @click="labelManageRef?.open()">标签管理</ElButton>
        </div>
      </ElFormItem>
      <ElFormItem :label="`${workItemTypeName}描述`" prop="description">
        <Editor v-model="formData.description" height="320px" />
      </ElFormItem>
      <ElFormItem label="附件" prop="fileUrls">
        <FileUpload v-model="formData.fileUrls" :max-number="5" />
      </ElFormItem>
      <template v-if="!formData.id">
        <ElFormItem label="子工作项">
          <div class="flex w-100% flex-col gap-8px">
            <div
              v-for="(_, index) in formData.childWorkItemNames"
              :key="index"
              class="flex items-center gap-8px"
            >
              <ElInput
                v-model="formData.childWorkItemNames![index]"
                maxlength="100"
                placeholder="请输入子工作项标题"
              />
              <ElButton link type="danger" @click="formData.childWorkItemNames?.splice(index, 1)">
                删除
              </ElButton>
            </div>
            <ElButton class="!w-fit" plain @click="formData.childWorkItemNames?.push('')">
              <Icon class="mr-4px" icon="ep:plus" />添加子工作项
            </ElButton>
          </div>
        </ElFormItem>
        <ElRow :gutter="20">
          <ElCol :span="12">
            <ElFormItem label="实际投入" prop="actualHours">
              <ElInputNumber
                v-model="formData.actualHours"
                class="!w-100%"
                :min="1"
                placeholder="请输入实际投入工时"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="剩余工时" prop="remainingHours">
              <ElInputNumber
                v-model="formData.remainingHours"
                class="!w-100%"
                :min="0"
                placeholder="请输入剩余工时"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </template>
    </ElForm>

    <template #footer>
      <ElButton :disabled="formLoading" type="primary" @click="submitForm">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>

  <!-- 标签管理 -->
  <WorkItemLabelList ref="labelManageRef" @success="labelSelectRef?.getWorkItemLabelList()" />
</template>
