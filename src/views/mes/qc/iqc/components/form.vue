<!-- 来料检验单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcIqcRespVO, MesQcIqcSaveReqVO } from '@/api/mes/qc/iqc'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createIqc, finishIqc, getIqc, updateIqc } from '@/api/mes/qc/iqc'
import { DICT_TYPE, MesAutoCodeRuleCode, MesQcStatusEnum, MesQcTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { MdVendorSelect } from '@/views/mes/md/vendor/components'
import { QcIndicatorResultList } from '@/views/mes/qc/indicator-result/components'
import { UserDialogSelect } from '@/views/system/user/components'

import IqcLineList from './line-list.vue'

defineOptions({ name: 'IqcForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const activeTab = ref('line')
const dialogTitle = computed(() => {
  const titles = {
    create: '新增来料检验单',
    update: '编辑来料检验单',
    detail: '查看来料检验单'
  }
  return titles[formType.value] || t('action.' + formType.value)
}) // 弹窗标题，根据 formType 自动显示
const isDetail = computed(() => formType.value === 'detail')
const isUpdate = computed(() => formType.value === 'update')
const isFromPendingTask = computed(
  () => formType.value === 'create' && formData.value.sourceDocId != null
) // 是否来自待检任务（有预填的来源单据信息）

const defaultData: Partial<MesQcIqcRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  sourceDocType: undefined,
  sourceDocId: undefined,
  sourceLineId: undefined,
  sourceDocCode: undefined,
  vendorId: undefined,
  vendorBatch: undefined,
  itemId: undefined,
  receivedQuantity: undefined,
  qualifiedQuantity: undefined,
  unqualifiedQuantity: undefined,
  inspectorUserId: undefined,
  inspectDate: undefined,
  checkResult: undefined,
  receiveDate: undefined,
  remark: undefined,
  // 缺陷统计（只读）
  criticalRate: 0,
  majorRate: 0,
  minorRate: 0,
  criticalQuantity: 0,
  majorQuantity: 0,
  minorQuantity: 0
}
const formData = ref<Partial<MesQcIqcRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '检验单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '检验单名称不能为空', trigger: 'blur' }],
  vendorId: [{ required: true, message: '供应商不能为空', trigger: 'change' }],
  itemId: [{ required: true, message: '产品物料不能为空', trigger: 'change' }],
  receivedQuantity: [{ required: true, message: '本次接收数量不能为空', trigger: 'blur' }],
  qualifiedQuantity: [{ required: true, message: '合格品数量不能为空', trigger: 'blur' }],
  unqualifiedQuantity: [{ required: true, message: '不合格品数量不能为空', trigger: 'blur' }],
  receiveDate: [{ required: true, message: '来料日期不能为空', trigger: 'change' }],
  inspectorUserId: [{ required: true, message: '检测人员不能为空', trigger: 'change' }],
  inspectDate: [{ required: true, message: '检测日期不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成检验单编号 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_IQC_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number, data?: Partial<MesQcIqcRespVO>) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'line'
  resetForm()
  // 修改时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const detail = await getIqc(id)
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
    const data = formData.value as MesQcIqcSaveReqVO
    if (formType.value === 'create') {
      await createIqc(data)
    } else {
      await updateIqc(data)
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
    await message.confirm('是否完成来料检验单编制？【完成后将不能更改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    // 1. 表单有修改时，先保存
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesQcIqcSaveReqVO
      await updateIqc(data)
    }
    // 2. 完成检验单
    await finishIqc(formData.value.id!)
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

      <ElDivider>物料与供应商</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="产品物料" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择产品物料"
              class="!w-1/1"
              :disabled="isFromPendingTask || isUpdate"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="供应商" prop="vendorId">
            <MdVendorSelect
              v-model="formData.vendorId"
              placeholder="请选择供应商"
              class="!w-1/1"
              :disabled="isFromPendingTask"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="供应商批次号" prop="vendorBatch">
            <ElInput v-model="formData.vendorBatch" placeholder="请输入供应商批次号" />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <ElDivider>检测情况</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="本次接收数量" prop="receivedQuantity">
            <ElInputNumber
              v-model="formData.receivedQuantity"
              :min="0"
              :precision="2"
              placeholder="请输入本次接收数量"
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
              placeholder="请输入不合格品数量"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="来料日期" prop="receiveDate">
            <ElDatePicker
              v-model="formData.receiveDate"
              type="date"
              value-format="x"
              placeholder="请选择来料日期"
              class="!w-1/1"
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
          <IqcLineList :iqc-id="formData.id" :form-type="formType" />
        </ElTabPane>
        <ElTabPane label="检测结果" name="result">
          <QcIndicatorResultList :qc-id="formData.id!" :qc-type="MesQcTypeEnum.IQC" />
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
        v-hasPermi="['mes:qc-iqc:finish']"
      >
        完 成
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
