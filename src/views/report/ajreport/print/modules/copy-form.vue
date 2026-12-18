<!-- 复制打印模板：版式内容同源，使用新编码、新名称 -->
<script lang="ts" setup>
import type { AjReportRespVO } from '@/api/report/ajreport/report'
import type { FormInstance } from 'element-plus'

import { copyPrint } from '@/api/report/ajreport/print'

defineOptions({ name: 'ReportAjPrintCopyForm' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const formLoading = ref(false)
const sourceName = ref('')
const formData = ref({ id: 0, code: '', name: '' })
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

/** 打开弹窗：row 是打印分页的列表行（共用 AjReportRespVO），只用编号、编码、名称 */
function open(row: AjReportRespVO) {
  dialogVisible.value = true
  sourceName.value = `${row.name}（${row.code}）`
  formData.value = { id: row.id!, code: `${row.code}_copy`, name: `${row.name}（副本）` }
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
    await copyPrint(formData.value)
    message.success('复制成功')
    dialogVisible.value = false
    // 发送操作成功的事件
    emit('success')
  } finally {
    formLoading.value = false
  }
}

/** 供父组件打开表单弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog title="复制打印模板" v-model="dialogVisible" width="520px">
    <el-form
      ref="formRef"
      :model="formData"
      :rules="formRules"
      label-width="90px"
      v-loading="formLoading"
    >
      <el-form-item label="源模板">
        <span>{{ sourceName }}</span>
      </el-form-item>
      <el-form-item label="新编码" prop="code">
        <el-input v-model="formData.code" placeholder="字母、数字、下划线、点、短横线" />
      </el-form-item>
      <el-form-item label="新名称" prop="name">
        <el-input v-model="formData.name" placeholder="请输入新名称" />
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="submitForm" type="primary" :disabled="formLoading">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
