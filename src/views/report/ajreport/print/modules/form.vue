<template>
  <Dialog :title="dialogTitle" v-model="dialogVisible" width="620px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="110px"
      v-loading="formLoading"
    >
      <el-form-item label="模板编码" prop="code">
        <el-input
          v-model="formData.code"
          placeholder="字母、数字、下划线、点、短横线，创建后不可修改"
          :disabled="formType === 'update'"
        />
      </el-form-item>
      <el-form-item label="模板名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入模板名称" />
      </el-form-item>
      <el-form-item label="备注" prop="remark">
        <el-input v-model="formData.remark" placeholder="请输入备注" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>

<script lang="ts" setup>
import type { AjPrintSaveReqVO } from '@/api/report/ajreport/print'
import { createPrint, getPrint, updatePrint } from '@/api/report/ajreport/print'
import { createBlankContent } from '../runtime/starterTemplates'

/** 打印模板的新增、编辑（基本信息）；版式与字段绑定在设计器里编辑，数据由调用方提供 */
defineOptions({ name: 'PrintForm' })

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的展示状态
const dialogTitle = ref('') // 弹窗的标题
const formLoading = ref(false) // 表单加载中，提交按钮禁用
const formType = ref('') // 表单的类型：create - 新增；update - 修改
// 表单数据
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
const formRef = ref() // 表单 Ref

/** 打开弹窗 */
const open = async (type: string, id?: number) => {
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '新增打印模板' : '编辑打印模板'
  formType.value = type
  resetForm()
  // 修改时，设置数据：带回版本号；本弹窗只改基本信息，版式、数据集在设计器里改
  if (id) {
    formLoading.value = true
    try {
      formData.value = await getPrint(id)
    } finally {
      formLoading.value = false
    }
  }
}
defineExpose({ open }) // 提供打开弹窗的方法

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  // 校验表单
  await formRef.value.validate()
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value
    if (formType.value === 'create') {
      await createPrint(data)
      message.success('新增成功，可在列表点「设计」编辑版式')
    } else {
      // 只提交基本信息：版式内容不回传
      const { id, code, name, remark, version } = data
      await updatePrint({ id, code, name, remark, version })
      message.success('修改成功')
    }
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
const resetForm = () => {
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
</script>
