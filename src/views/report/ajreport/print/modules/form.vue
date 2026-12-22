<!-- 打印模板新增和编辑表单：只含基本信息，版式与字段绑定在设计器里编辑，数据由调用方提供 -->
<script lang="ts" setup>
import type { AjPrintSaveReqVO } from '@/api/report/ajreport/print'
import type { FormInstance } from 'element-plus'

import { createPrint, getPrint, updatePrint } from '@/api/report/ajreport/print'

import { createBlankContent } from '../runtime/starter-templates'

defineOptions({ name: 'ReportAjPrintForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const isUpdate = ref(false) // 打开时按入口编号确定，详情未返回或加载失败时仍按编辑处理
const title = computed(() => `${isUpdate.value ? '编辑' : '新增'}打印模板`)
const formLoading = ref(false)
const formData = ref<AjPrintSaveReqVO>({
  id: undefined,
  code: '',
  name: '',
  content: undefined,
  remark: '',
  version: undefined
})
const formRules = reactive({
  code: [
    { required: true, message: '模板编码不能为空', trigger: 'blur' },
    {
      pattern: /^[A-Za-z0-9_.-]+$/,
      message: '只能包含字母、数字、下划线、点、短横线',
      trigger: 'blur'
    },
    { max: 50, message: '长度不能超过 50', trigger: 'blur' }
  ],
  name: [
    { required: true, message: '模板名称不能为空', trigger: 'blur' },
    { max: 100, message: '长度不能超过 100', trigger: 'blur' }
  ]
})
const formRef = ref<FormInstance>()

/** 打开弹窗 */
async function open(id?: number) {
  dialogVisible.value = true
  isUpdate.value = !!id
  resetForm()
  // 修改时，设置数据：带回版本号；本弹窗只改基本信息，版式、数据集在设计器里改
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getPrint(id)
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
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value
    if (isUpdate.value) {
      // 版式内容不回传
      const { id, code, name, remark, version } = data
      await updatePrint({ id, code, name, remark, version })
      message.success(t('common.updateSuccess'))
    } else {
      await createPrint(data)
      message.success('新增成功，可在列表点「设计」编辑版式')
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
    code: '',
    name: '',
    content: JSON.stringify(createBlankContent(210, 297)), // 新增时生成 A4 空白画布，纸张、版式在设计器里编辑
    remark: '',
    version: undefined
  }
  formRef.value?.resetFields()
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog :title="title" v-model="dialogVisible" width="620px">
    <ElForm
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <ElFormItem label="模板编码" prop="code">
        <ElInput
          v-model="formData.code"
          placeholder="字母、数字、下划线、点、短横线，创建后不可修改"
          :disabled="isUpdate"
        />
      </ElFormItem>
      <ElFormItem label="模板名称" prop="name">
        <ElInput v-model="formData.name" placeholder="请输入模板名称" />
      </ElFormItem>
      <ElFormItem label="备注" prop="remark">
        <ElInput v-model="formData.remark" placeholder="请输入备注" />
      </ElFormItem>
    </ElForm>
    <template #footer>
      <ElButton @click="submitForm" type="primary" :disabled="formLoading">确 定</ElButton>
      <ElButton @click="dialogVisible = false">取 消</ElButton>
    </template>
  </Dialog>
</template>
