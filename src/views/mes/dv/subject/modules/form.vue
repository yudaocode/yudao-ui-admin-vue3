<!-- 点检保养项目新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type { MesDvSubjectRespVO, MesDvSubjectSaveReqVO } from '@/api/mes/dv/subject'

import { createSubject, getSubject, updateSubject } from '@/api/mes/dv/subject'
import { generateAutoCode } from '@/api/mes/md/auto-code/record'
import { DICT_TYPE, CommonStatusEnum, MesAutoCodeRuleCode } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

defineOptions({ name: 'SubjectForm' })
const emit = defineEmits<{ success: [] }>()

const { t } = useI18n()
const message = useMessage()

const dialogVisible = ref(false)
const title = computed(() => `${formData.value.id ? '编辑' : '新增'}点检保养项目`)
const formLoading = ref(false)
const defaultData: Partial<MesDvSubjectRespVO> = {
  id: undefined,
  code: undefined,
  name: undefined,
  type: undefined,
  content: undefined,
  standard: undefined,
  status: CommonStatusEnum.ENABLE,
  remark: undefined
}
const formData = ref<Partial<MesDvSubjectRespVO>>({ ...defaultData })
const formRules = reactive<FormRules>({
  code: [{ required: true, message: '项目编码不能为空', trigger: 'blur' }],
  type: [{ required: true, message: '项目类型不能为空', trigger: 'change' }],
  content: [{ required: true, message: '项目内容不能为空', trigger: 'blur' }],
  status: [{ required: true, message: '状态不能为空', trigger: 'change' }]
})
const formRef = ref<FormInstance>()

/** 生成项目编码 */
async function generateCode() {
  formData.value.code = await generateAutoCode(MesAutoCodeRuleCode.DV_SUBJECT_CODE)
}

/** 打开表单 */
async function open(id?: number) {
  dialogVisible.value = true
  resetForm()
  // 修改时，设置数据
  if (id) {
    formData.value.id = id
    formLoading.value = true
    try {
      formData.value = await getSubject(id)
    } catch (error) {
      dialogVisible.value = false
      throw error
    } finally {
      formLoading.value = false
    }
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
    // 提交请求
    const data = formData.value as MesDvSubjectSaveReqVO
    if (formData.value.id) {
      await updateSubject(data)
      message.success(t('common.updateSuccess'))
    } else {
      await createSubject(data)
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
  formData.value = { ...defaultData }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="800px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="100px"
      v-loading="formLoading"
    >
      <ElRow>
        <ElCol :span="24">
          <ElFormItem label="项目编码" prop="code">
            <ElInput v-model="formData.code" placeholder="请输入项目编码">
              <template #append>
                <ElButton @click="generateCode">生成</ElButton>
              </template>
            </ElInput>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="项目名称" prop="name">
            <ElInput v-model="formData.name" placeholder="请输入项目名称" />
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElRow>
        <ElCol :span="12">
          <ElFormItem label="项目类型" prop="type">
            <ElRadioGroup v-model="formData.type">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.MES_DV_SUBJECT_TYPE)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
        <ElCol :span="12">
          <ElFormItem label="状态" prop="status">
            <ElRadioGroup v-model="formData.status">
              <ElRadio
                v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                :key="dict.value"
                :value="dict.value"
              >
                {{ dict.label }}
              </ElRadio>
            </ElRadioGroup>
          </ElFormItem>
        </ElCol>
      </ElRow>
      <ElFormItem label="项目内容" prop="content">
        <ElInput type="textarea" v-model="formData.content" placeholder="请输入项目内容" />
      </ElFormItem>
      <ElFormItem label="标准" prop="standard">
        <ElInput type="textarea" v-model="formData.standard" placeholder="请输入标准" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput type="textarea" v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
