<!-- 退货检验单新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcRqcRespVO, MesQcRqcSaveReqVO } from '@/api/mes/qc/rqc'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createRqc, finishRqc, getRqc, updateRqc } from '@/api/mes/qc/rqc'
import { DICT_TYPE, MesAutoCodeRuleCode, MesQcStatusEnum, MesQcTypeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MdItemSelect } from '@/views/mes/md/item/components'
import { QcIndicatorResultList } from '@/views/mes/qc/indicator-result/components'
import { UserDialogSelect } from '@/views/system/user/components'

import RqcLineList from './line-list.vue'

defineOptions({ name: 'RqcForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const activeTab = ref('line')
const dialogTitle = computed(() => {
  const titles = {
    create: '新增退货检验单',
    update: '编辑退货检验单',
    detail: '查看退货检验单'
  }
  return titles[formType.value] || t('action.' + formType.value)
}) // 弹窗标题，根据 formType 自动显示
const isDetail = computed(() => formType.value === 'detail')
const isFromPendingTask = computed(
  () => formType.value === 'create' && formData.value.sourceDocId != null
) // 是否来自待检任务（有预填的来源单据信息）

const defaultData: Partial<MesQcRqcRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  status: undefined,
  templateId: undefined,
  sourceDocType: undefined,
  sourceDocId: undefined,
  sourceLineId: undefined,
  sourceDocCode: undefined,
  type: undefined,
  itemId: undefined,
  batchCode: undefined,
  checkQuantity: undefined,
  qualifiedQuantity: undefined,
  unqualifiedQuantity: undefined,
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
const formData = ref<Partial<MesQcRqcRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '检验单编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '检验单名称不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '检验类型不能为空', trigger: 'change' }],
  itemId: [{ required: true, message: '产品物料不能为空', trigger: 'change' }],
  checkQuantity: [{ required: true, message: '检测数量不能为空', trigger: 'blur' }],
  qualifiedQuantity: [{ required: true, message: '合格品数量不能为空', trigger: 'blur' }],
  unqualifiedQuantity: [{ required: true, message: '不合格数量不能为空', trigger: 'blur' }],
  inspectDate: [{ required: true, message: '检测日期不能为空', trigger: 'change' }],
  inspectorUserId: [{ required: true, message: '检测人员不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const originalFormData = ref<string>('') // 原始表单数据快照，用于脏检查

/** 生成检验单编号 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_RQC_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number, data?: Partial<MesQcRqcRespVO>) {
  dialogVisible.value = true
  formType.value = type
  activeTab.value = 'line'
  resetForm()
  // 修改/详情时，设置数据
  if (id) {
    formLoading.value = true
    try {
      const detail = await getRqc(id)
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
    const data = formData.value as MesQcRqcSaveReqVO
    if (formType.value === 'create') {
      const res = await createRqc(data)
      message.success('操作成功')
      // 新增成功后，切换到修改模式，设置 id
      formData.value.id = res
      formType.value = 'update'
    } else {
      await updateRqc(data)
      message.success('操作成功')
    }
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
    await message.confirm('是否完成退货检验单编制？【完成后将不能更改】')
  } catch {
    return
  }
  formLoading.value = true
  try {
    if (JSON.stringify(formData.value) !== originalFormData.value) {
      const data = formData.value as MesQcRqcSaveReqVO
      await updateRqc(data)
    }
    await finishRqc(formData.value.id!)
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

      <ElDivider>物料信息</ElDivider>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="检验类型" prop="type">
            <ElSelect v-model="formData.type" placeholder="请选择检验类型" clearable class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_RQC_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="产品物料" prop="itemId">
            <MdItemSelect
              v-model="formData.itemId"
              placeholder="请选择产品物料"
              class="!w-1/1"
              :disabled="isFromPendingTask"
            />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="批次号" prop="batchCode">
            <ElInput v-model="formData.batchCode" placeholder="请输入批次号" />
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
              placeholder="请输入"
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
              placeholder="请输入"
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
              placeholder="请输入"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow :gutter="16">
        <ElCol :span="8">
          <ElFormItem label="检测日期" prop="inspectDate">
            <ElDatePicker
              v-model="formData.inspectDate"
              type="datetime"
              value-format="x"
              placeholder="请选择检测日期"
              class="!w-1/1"
            />
          </ElFormItem>
        </ElCol>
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
          <RqcLineList :rqc-id="formData.id" :form-type="formType" />
        </ElTabPane>
        <ElTabPane label="检测结果" name="result">
          <QcIndicatorResultList :qc-id="formData.id!" :qc-type="MesQcTypeEnum.RQC" />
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
        v-hasPermi="['mes:qc-rqc:finish']"
      >
        完 成
      </ElButton>
      <ElButton @click="dialogVisible = false">关 闭</ElButton>
    </template>
  </Dialog>
</template>
