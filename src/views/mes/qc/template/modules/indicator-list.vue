<!-- 质检方案-检测指标项子列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesQcTemplateIndicatorRespVO,
  MesQcTemplateIndicatorSaveReqVO
} from '@/api/mes/qc/template/indicator'

import {
  createTemplateIndicator,
  deleteTemplateIndicator,
  getTemplateIndicator,
  getTemplateIndicatorPage,
  updateTemplateIndicator
} from '@/api/mes/qc/template/indicator'
import { DICT_TYPE } from '@/utils/constants'
import { MdUnitMeasureSelect } from '@/views/mes/md/unit-measure/components'
import { QcIndicatorSelect } from '@/views/mes/qc/indicator/components'

defineOptions({ name: 'TemplateIndicatorList' })

const props = defineProps<{ templateId: number }>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<MesQcTemplateIndicatorRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  if (!props.templateId) {
    return
  }
  loading.value = true
  try {
    const data = await getTemplateIndicatorPage({
      pageNo: 1,
      pageSize: 100,
      templateId: props.templateId
    })
    list.value = data.list
  } finally {
    loading.value = false
  }
}

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}检测指标项`)
const formLoading = ref(false)
const formRef = ref<FormInstance>()
const defaultData: Partial<MesQcTemplateIndicatorRespVO> = {
  id: undefined,
  templateId: undefined,
  indicatorId: undefined,
  checkMethod: undefined,
  standardValue: undefined,
  unitMeasureId: undefined,
  thresholdMax: undefined,
  thresholdMin: undefined,
  docUrl: undefined,
  remark: undefined
}
const formData = ref<Partial<MesQcTemplateIndicatorRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  indicatorId: [{ required: true, message: '质检指标不能为空', trigger: 'change' }]
})

/** 新增或编辑检测指标项 */
async function handleForm(id?: number) {
  dialogVisible.value = true
  resetForm()
  formData.value.templateId = props.templateId
  if (!id) {
    return
  }
  formData.value.id = id
  formLoading.value = true
  try {
    formData.value = await getTemplateIndicator(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    formLoading.value = false
  }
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
    const data = formData.value as MesQcTemplateIndicatorSaveReqVO
    if (formData.value.id) {
      await updateTemplateIndicator(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createTemplateIndicator(data)
      message.success(t('common.createSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm() {
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 删除检测指标项 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteTemplateIndicator(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

watch(
  () => props.templateId,
  () => handleRefresh(),
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <ElRow class="mb-10px">
      <ElButton
        type="primary"
        plain
        size="small"
        @click="handleForm()"
        v-hasPermi="['mes:qc-template:create']"
      >
        <Icon icon="ep:plus" class="mr-5px" /> 新增指标项
      </ElButton>
    </ElRow>

    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="检测项编码" align="center" prop="indicatorCode" width="140" />
      <ElTableColumn label="检测项名称" align="center" prop="indicatorName" min-width="150" />
      <ElTableColumn label="检测项类型" align="center" prop="indicatorType" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.MES_INDICATOR_TYPE" :value="scope.row.indicatorType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="检测工具" align="center" prop="indicatorTool" width="120" />
      <ElTableColumn label="检测方法" align="center" prop="checkMethod" min-width="180" />
      <ElTableColumn label="标准值" align="center" prop="standardValue" width="100" />
      <ElTableColumn label="单位" align="center" prop="unitMeasureName" width="80" />
      <ElTableColumn label="误差上限" align="center" prop="thresholdMax" width="100" />
      <ElTableColumn label="误差下限" align="center" prop="thresholdMin" width="100" />
      <ElTableColumn label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mes:qc-template:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mes:qc-template:update']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog :title="title" v-model="dialogVisible" width="900px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="100px"
        v-loading="formLoading"
      >
        <ElRow :gutter="16">
          <ElCol :span="12">
            <ElFormItem label="质检指标" prop="indicatorId">
              <QcIndicatorSelect
                v-model="formData.indicatorId"
                placeholder="请选择质检指标"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <ElFormItem label="标准值" prop="standardValue">
              <ElInputNumber
                v-model="formData.standardValue"
                placeholder="请输入标准值"
                :precision="4"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow :gutter="16">
          <ElCol :span="8">
            <ElFormItem label="计量单位" prop="unitMeasureId">
              <MdUnitMeasureSelect
                v-model="formData.unitMeasureId"
                placeholder="请选择计量单位"
                clearable
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="误差上限" prop="thresholdMax">
              <ElInputNumber
                v-model="formData.thresholdMax"
                placeholder="请输入"
                :precision="4"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
          <ElCol :span="8">
            <ElFormItem label="误差下限" prop="thresholdMin">
              <ElInputNumber
                v-model="formData.thresholdMin"
                placeholder="请输入"
                :precision="4"
                class="!w-1/1"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="检测方法" prop="checkMethod">
              <ElInput
                type="textarea"
                v-model="formData.checkMethod"
                placeholder="请输入检测方法"
                :rows="3"
              />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="说明图URL" prop="docUrl">
              <ElInput v-model="formData.docUrl" placeholder="请输入说明图URL" />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElRow>
          <ElCol :span="24">
            <ElFormItem label="备注" prop="remark">
              <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
            </ElFormItem>
          </ElCol>
        </ElRow>
      </ElForm>
      <template #footer>
        <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
      </template>
    </Dialog>
  </div>
</template>
