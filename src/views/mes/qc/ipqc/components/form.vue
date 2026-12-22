<!-- 过程检验单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcIpqcRespVO, MesQcIpqcSaveReqVO } from '@/api/mes/qc/ipqc'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createIpqc, finishIpqc, getIpqc, updateIpqc } from '@/api/mes/qc/ipqc'
import {
  DICT_TYPE,
  MesAutoCodeRuleCode,
  MesProTaskStatusEnum,
  MesProWorkOrderStatusEnum,
  MesQcStatusEnum,
  MesQcTypeEnum
} from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdWorkstationSelect } from '@/views/mes/md/workstation/components'
import { ProTaskSelect } from '@/views/mes/pro/task/components'
import { ProWorkOrderSelect } from '@/views/mes/pro/work-order/components'
import { QcIndicatorResultList } from '@/views/mes/qc/indicator-result/components'
import { UserDialogSelect } from '@/views/system/user/components'

import IpqcLineList from './line-list.vue'

defineOptions({ name: 'IpqcForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const activeTab = ref('line')
const dialogTitle = computed(() => {
  const titles = {
    create: '新增过程检验单',
    update: '编辑过程检验单',
    detail: '查看过程检验单'
  }
  return titles[formType.value] || t('action.' + formType.value)
}) // 弹窗标题，根据 formType 自动显示
const isDetail = computed(() => formType.value === 'detail')
const isFromPendingTask = computed(
  () => formType.value === 'create' && formData.value.sourceDocId != null
) // 是否来自待检任务（有预填的来源单据信息）

const defaultData: Partial<MesQcIpqcRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  type: undefined,
  templateId: undefined,
  sourceDocType: undefined,
  sourceDocId: undefined,
  sourceLineId: undefined,
  sourceDocCode: undefined,
  workOrderId: undefined,
  taskId: undefined,
  workstationId: undefined,
  processId: undefined,
  itemId: undefined,
  checkQuantity: undefined,
  qualifiedQuantity: undefined,
  unqualifiedQuantity: undefined,
  laborScrapQuantity: 0,
  materialScrapQuantity: 0,
  otherScrapQuantity: 0,
  checkResult: undefined,
  inspectDate: undefined,
  inspectorUserId: undefined,
  remark: undefined,
  // 缺陷统计（只读）
  criticalRate: 0,
  majorRate: 0,
  minorRate: 0,
  criticalQuantity: 0,
  majorQuantity: 0,
  minorQuantity: 0
}
const formData = ref<Partial<MesQcIpqcRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '检验单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '检验单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '检验类型不能为空', trigger: 'change' }],
  workOrderId: [{ required: true, message: '生产工单不能为空', trigger: 'change' }],
  workstationId: [{ required: true, message: '工位不能为空', trigger: 'change' }],
  checkQuantity: [{ required: true, message: '检测数量不能为空', trigger: 'blur' }],
  qualifiedQuantity: [{ required: true, message: '合格品数量不能为空', trigger: 'blur' }],
  unqualifiedQuantity: [{ required: true, message: '不合格品数量不能为空', trigger: 'blur' }],
  laborScrapQuantity: [{ required: true, message: '工废数量不能为空', trigger: 'blur' }],
  materialScrapQuantity: [{ required: true, message: '料废数量不能为空', trigger: 'blur' }],
  otherScrapQuantity: [{ required: true, message: '其他废品数量不能为空', trigger: 'blur' }],
  inspectorUserId: [{ required: true, message: '检测人员不能为空', trigger: 'change' }],
  inspectDate: [{ required: true, message: '检测日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成检验单编号 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_IPQC_CODE)
}

/** 废品明细变更：自动计算不合格品数量 = 工废 + 料废 + 其他 */
function handleScrapChanged() {
  formData.value.unqualifiedQuantity =
    (formData.value.laborScrapQuantity || 0) +
    (formData.value.materialScrapQuantity || 0) +
    (formData.value.otherScrapQuantity || 0)
}

/** 生产工单变更：清空关联的任务等信息 */
function handleWorkOrderChange() {
  formData.value.taskId = undefined
}

/** 打开表单 */
async function open(type: string, id?: number, data?: Partial<MesQcIpqcRespVO>) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'line'
  resetForm()
  // 修改/详情时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const detail = await getIpqc(id)
      if (!detail) {
        message.warning('记录不存在或已删除')
        dialogVisible.value = false
        return
      }
      formData.value = detail
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
  } else if (data) {
    // 预填模式：来自待检任务（pending inspect）
    Object.assign(formData.value, data)
  }
  // 保存原始数据快照
  originalFormData.value = JSON.stringify(formData.value)
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesQcIpqcSaveReqVO
    if (formType.value === 'create') {
      await createIpqc(data)
    } else {
      await updateIpqc(data)
    }
    message.success('操作成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 完成操作：表单修改过则先保存，再完成 */
async function handleFinish() {
  // 校验表单
  const valid = await formRef.value?.validate(() => undefined)
  if (!valid) {
    return
  }
  try {
    await message.confirm('是否完成过程检验单编制？【完成后将不能更改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesQcIpqcSaveReqVO
      await updateIpqc(data)
    }
    await finishIpqc(formData.value.id!)
    message.success('完成成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="1080px">
    <!-- 基本信息表单 -->
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="120px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="检验单编号" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入检验单编号">
              <template #append>
                <ElButton @click="handleGenerateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="检验单名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入检验单名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="检验类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择检验类型" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_IPQC_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElRow :gutter="16" v-if="formData.sourceDocType">
        <ElCol :span="8">
          <ElFormItem label="来源单据类型">
            <ElSelect v-model="formData.sourceDocType" class="!w-1/1" disabled>
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_SOURCE_DOC_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来源单据编号">
            <ElInput v-model="formData.sourceDocCode" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider>生产关联</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="生产工单" prop="workOrderId">
            <ProWorkOrderSelect
              v-model="formData.workOrderId"
              :status="MesProWorkOrderStatusEnum.CONFIRMED"
              placeholder="请选择生产工单"
              class="!w-1/1"
              :disabled="isFromPendingTask"
              @change="handleWorkOrderChange"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="工位" prop="workstationId">
            <MdWorkstationSelect
              v-model="formData.workstationId"
              placeholder="请选择工位"
              class="!w-1/1"
              :disabled="isFromPendingTask"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="生产任务" prop="taskId">
            <ProTaskSelect
              v-model="formData.taskId"
              :workOrderId="formData.workOrderId"
              :workstationId="formData.workstationId"
              :statuses="[MesProTaskStatusEnum.PREPARE]"
              placeholder="请选择生产任务"
              class="!w-1/1"
              :disabled="isFromPendingTask || (!isFromPendingTask && !formData.workOrderId)"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider>检测情况</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="检测数量" prop="checkQuantity">
            <ElInputNumber
              v-model="formData.checkQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入检测数量"
              class="!w-1/1"
              :disabled="isFromPendingTask"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="合格品数量" prop="qualifiedQuantity">
            <ElInputNumber
              v-model="formData.qualifiedQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入合格品数量"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="不合格品数量" prop="unqualifiedQuantity">
            <ElInputNumber
              v-model="formData.unqualifiedQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入不合格品数量"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <!-- 废品数量（当不合格数量大于 0 时显示） -->
      <ElRow :gutter="16" v-if="formData.unqualifiedQuantity && formData.unqualifiedQuantity > 0">
        <ElCol :span="8">
          <ElFormItem label="工废数量" prop="laborScrapQuantity">
            <ElInputNumber
              v-model="formData.laborScrapQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入工废数量"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="料废数量" prop="materialScrapQuantity">
            <ElInputNumber
              v-model="formData.materialScrapQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入料废数量"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="其他废品数量" prop="otherScrapQuantity">
            <ElInputNumber
              v-model="formData.otherScrapQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入其他废品数量"
              class="!w-1/1"
              @change="handleScrapChanged"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="检测人员" prop="inspectorUserId">
            <UserDialogSelect
              v-model="formData.inspectorUserId"
              placeholder="请选择检测人员"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="检测日期" prop="inspectDate">
            <ElDatePicker
              v-model="formData.inspectDate"
              type="date"
              value-format="x"
              placeholder="请选择检测日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="检测结果" prop="checkResult">
            <ElSelect
              v-model="formData.checkResult"
              placeholder="请选择检测结果"
              clearable
              class="!w-1/1"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_CHECK_RESULT)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <!-- 缺陷统计（只读） -->
      <ElDivider>缺陷情况</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="致命缺陷数">
            <ElInput :model-value="formData.criticalQuantity" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="严重缺陷数">
            <ElInput :model-value="formData.majorQuantity" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="轻微缺陷数">
            <ElInput :model-value="formData.minorQuantity" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="致命缺陷率">
            <ElInput :model-value="formData.criticalRate + '%'" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="严重缺陷率">
            <ElInput :model-value="formData.majorRate + '%'" disabled />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="轻微缺陷率">
            <ElInput :model-value="formData.minorRate + '%'" disabled />
          </ElFormItem>
        </ElCol>
      </ElRow>
    </ElForm>

    <!-- 子表标签页（编辑/详情模式下显示） -->
    <template v-if="formData.id">
      <ElDivider />
      <ElTabs v-model="activeTab">
        <ElTabPane label="检验项" name="line">
          <IpqcLineList :ipqc-id="formData.id" :form-type="formType" />
        </ElTabPane>
        <ElTabPane label="检测结果" name="result">
          <QcIndicatorResultList :qc-id="formData.id!" :qc-type="MesQcTypeEnum.IPQC" />
        </ElTabPane>
      </ElTabs>
    </template>

    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading" v-if="!isDetail">
        保 存
      </ElButton>
      <ElButton
        @click="handleFinish"
        type="success"
        :disabled="formLoading"
        v-if="formType === 'update' && formData.status === MesQcStatusEnum.DRAFT"
        v-hasPermi="['mes:qc-ipqc:finish']"
      >
        完 成
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
