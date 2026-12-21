<!-- 质检方案新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesQcTemplateRespVO, MesQcTemplateSaveReqVO } from '@/api/mes/qc/template'

import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { createTemplate, getTemplate, updateTemplate } from '@/api/mes/qc/template'
import { DICT_TYPE, CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import TemplateIndicatorList from './indicator-list.vue'
import TemplateItemList from './item-list.vue'

defineOptions({ name: 'TemplateForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改；detail - 详情
const activeTab = ref('indicator') // 子表当前激活的 Tab
const formData = ref<Partial<MesQcTemplateRespVO>>({
  id: undefined as number | undefined,
  code: undefined,
  name: undefined,
  types: [] as number[],
  status: CommonStatusEnum.ENABLE,
  remark: undefined
})
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '方案编号不能为空', trigger: 'blur' }],
  name: [{ required: true, message: '方案名称不能为空', trigger: 'blur' }],
  types: [
    { required: true, message: '检测种类不能为空', trigger: 'change', type: 'array', min: 1 }
  ],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()
const isDetail = computed(() => formType.value === 'detail')

/** 生成方案编号 */
async function handleGenerateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.QC_TEMPLATE_CODE)
}

/** 打开表单 */
async function open(type: string, id?: number) {
  dialogVisible.value = true
  dialogTitle.value = t('action.' + type)
  formType.value = type
  activeTab.value = 'indicator'
  resetForm()
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const data = await getTemplate(id)
    formData.value = {
      ...data,
      types: data.types
    }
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
    const data = formData.value as MesQcTemplateSaveReqVO
    if (formType.value === 'create') {
      await createTemplate(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateTemplate(data)
      message.success(t('common.updateSuccess'))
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
    name: undefined,
    types: [],
    status: CommonStatusEnum.ENABLE,
    remark: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="900px">
    <!-- 基本信息表单 -->
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
      :disabled="isDetail"
    >
      <ElRow :gutter="16">
        <ElCol :span="24">
          <ElFormItem label="方案编号" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入方案编号">
              <template #append>
                <ElButton @click="handleGenerateCode"> 生成 </ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="方案名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入方案名称" />
          </ElFormItem>
        </ElCol>
        <ElCol :span="8">
          <ElFormItem label="状态" prop="status">
            <ElSelect v-model="formData.status" placeholder="请选择" class="!w-1/1">
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="检测种类" prop="types">
            <ElSelect
              v-model="formData.types"
              multiple
              filterable
              placeholder="请选择检测种类"
              class="!w-1/1"
            >
              <ElOption
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_QC_TYPE)"
                :key="dict.value"
                :label="dict.label"
                :value="dict.value"
              />
            </ElSelect>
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

    <!-- 子表标签页（编辑模式下显示） -->
    <template v-if="formData.id">
      <ElDivider />
      <ElTabs v-model="activeTab">
        <ElTabPane label="检测指标项" name="indicator">
          <TemplateIndicatorList :template-id="formData.id" />
        </ElTabPane>
        <ElTabPane label="产品关联" name="item">
          <TemplateItemList :template-id="formData.id" />
        </ElTabPane>
      </ElTabs>
    </template>

    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading" v-if="!isDetail">
        确 定
      </ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
