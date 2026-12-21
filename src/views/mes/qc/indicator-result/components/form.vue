<!-- 检验结果新增和编辑表单（含动态检测值输入） -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesQcIndicatorResultRespVO,
  MesQcIndicatorResultSaveReqVO
} from '@/api/mes/qc/indicator-result'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import {
  createIndicatorResult,
  getIndicatorResultDetail,
  updateIndicatorResult
} from '@/api/mes/qc/indicator-result'
import { getStringDictOptions } from '@/utils/dict'
import { MesQcResultValueType } from '@/utils/constants'

defineOptions({ name: 'QcIndicatorResultForm' })
const emit = defineEmits<{ success: [] }>()

const props = defineProps<{
  qcId: number
  qcType: number
}>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}检验结果`)
const formLoading = ref(false)
// 明细行含前端回填的 valueNumber（数值型检测值），提交前转回 value
const formData = ref<Omit<Partial<MesQcIndicatorResultRespVO>, 'items'> & { items: any[] }>({
  id: undefined as number | undefined,
  code: undefined as string | undefined,
  qcId: undefined as number | undefined,
  qcType: undefined as number | undefined,
  sn: undefined as string | undefined,
  remark: undefined as string | undefined,
  items: [] as any[]
})
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '样品编号不能为空', trigger: 'blur' }]
})
const formRef = ref<FormInstance>()

/** 生成样品编号 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode('QC_INDICATOR_RESULT_CODE')
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  formLoading.value = true
  try {
    formData.value = (await getIndicatorResultDetail(
      props.qcId,
      props.qcType,
      id
    )) as typeof formData.value
    formData.value.qcId = props.qcId
    formData.value.qcType = props.qcType
    // 回填数值用于 el-input-number 绑定
    formData.value.items?.forEach((item: any) => {
      if (
        [MesQcResultValueType.FLOAT, MesQcResultValueType.INTEGER].includes(item.valueType) &&
        item.value != null
      ) {
        item.valueNumber = Number(item.value)
      }
    })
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
  formLoading.value = true
  try {
    // 构建请求
    const data = { ...formData.value }
    data.items = data.items.map((item: any) => {
      const submitItem: any = {
        id: item.id,
        indicatorId: item.indicatorId,
        remark: item.remark
      }
      if ([MesQcResultValueType.FLOAT, MesQcResultValueType.INTEGER].includes(item.valueType)) {
        submitItem.value = item.valueNumber != null ? String(item.valueNumber) : undefined
      } else {
        submitItem.value = item.value
      }
      return submitItem
    })
    // 提交请求
    if (formData.value.id) {
      await updateIndicatorResult(data as MesQcIndicatorResultSaveReqVO)
      message.success(t('common.updateSuccess'))
    } else {
      await createIndicatorResult(data as MesQcIndicatorResultSaveReqVO)
      message.success(t('common.createSuccess'))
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
  formData.value = {
    id: undefined,
    code: undefined,
    qcId: undefined,
    qcType: undefined,
    sn: undefined,
    remark: undefined,
    items: []
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="960px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="样品编号" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入样品编号">
              <template #append>
                <ElButton @click="handleGenerateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="物资SN" prop="sn">
            <ElInput v-model="formData.sn" placeholder="请输入物资SN" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="备注" prop="remark">
            <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
          </ElFormItem>
        </ElCol>
      </ElRow>

      <!-- 检测值列表 -->
      <ElDivider>检测值</ElDivider>
      <div v-for="(item, index) in formData.items" :key="index">
        <ElRow :gutter="16">
          <ElCol :span="12">
            <ElFormItem :label="'检测项' + (index + 1)">
              <ElInput :model-value="item.indicatorName" readonly />
            </ElFormItem>
          </ElCol>
          <ElCol :span="12">
            <!-- 数值（浮点/整数） -->
            <ElFormItem
              v-if="
                [MesQcResultValueType.FLOAT, MesQcResultValueType.INTEGER].includes(item.valueType)
              "
              label="检测值"
            >
              <ElInputNumber
                v-model="item.valueNumber"
                :precision="item.valueType === MesQcResultValueType.FLOAT ? 4 : 0"
                placeholder="请输入"
                class="!w-1/1"
              />
            </ElFormItem>
            <!-- 文本值 -->
            <ElFormItem v-else-if="item.valueType === MesQcResultValueType.TEXT" label="检测值">
              <ElInput v-model="item.value" type="textarea" placeholder="请输入检测值" />
            </ElFormItem>
            <!-- 字典值 -->
            <ElFormItem v-else-if="item.valueType === MesQcResultValueType.DICT" label="检测值">
              <ElSelect v-model="item.value" placeholder="请选择" class="!w-1/1">
                <ElOption
                  v-for="dict in getStringDictOptions(item.valueSpecification)"
                  :key="dict.value"
                  :label="dict.label"
                  :value="dict.value"
                />
              </ElSelect>
            </ElFormItem>
            <!-- 文件值 -->
            <ElFormItem v-else-if="item.valueType === MesQcResultValueType.FILE" label="检测值">
              <ElInput v-model="item.value" placeholder="请输入文件地址" />
            </ElFormItem>
            <!-- 未知类型 -->
            <ElFormItem v-else label="检测值">
              <ElInput v-model="item.value" placeholder="请输入" />
            </ElFormItem>
          </ElCol>
        </ElRow>
        <ElDivider v-if="index < formData.items.length - 1" />
      </div>
    </ElForm>

    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
