<template>
  <Dialog v-model="dialogVisible" title="数据集--复制" width="480" :fullscreen="false">
    <el-form ref="formRef" :model="formData" :rules="formRules" label-width="110px">
      <el-form-item label="数据集名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入数据集名称" />
      </el-form-item>
      <el-form-item label="数据集编码" prop="code">
        <el-input v-model="formData.code" placeholder="请输入数据集编码" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">保 存</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script lang="ts" setup>
import type { AjDataSetCopyReqVO, AjDataSetRespVO } from '@/api/report/ajreport/dataset'
import { copyDataSet } from '@/api/report/ajreport/dataset'
import { AJ_CODE_PATTERN } from '../../utils/constants'

defineOptions({ name: 'ReportAjDataSetCopyForm' })

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const formLoading = ref(false) // 提交的按钮禁用
const formData = ref<AjDataSetCopyReqVO>({ id: 0, code: '', name: '' })
const formRules = reactive({
  name: [
    { required: true, message: '请输入数据集名称', trigger: 'blur' },
    { max: 100, message: '不超过100个字符', trigger: 'blur' }
  ],
  code: [
    { required: true, message: '请输入数据集编码', trigger: 'blur' },
    { max: 50, message: '不超过50个字符', trigger: 'blur' },
    { pattern: AJ_CODE_PATTERN, message: '英文字母、数字或下划线', trigger: 'blur' }
  ]
})
const formRef = ref() // 表单 Ref

/** 打开弹窗：新编码默认为「原编码_copy」，可以改；不截断，超过 50 个字符时按表单规则提示 */
const open = async (row: AjDataSetRespVO) => {
  formData.value = { id: row.id!, name: row.name, code: `${row.code}_copy` }
  dialogVisible.value = true
  await nextTick()
  formRef.value?.clearValidate()
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 提交表单 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitForm = async () => {
  const valid = await formRef.value.validate().catch(() => false)
  if (!valid) return
  formLoading.value = true
  try {
    await copyDataSet(formData.value)
    message.success('复制成功')
    dialogVisible.value = false
    emit('success')
  } finally {
    formLoading.value = false
  }
}
</script>
