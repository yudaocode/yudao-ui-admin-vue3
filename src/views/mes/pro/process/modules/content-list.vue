<!-- 生产工序内容（操作步骤）列表 -->
<script lang="ts" setup>
import type { FormInstance, FormRules } from 'element-plus'

import type {
  MesProProcessContentRespVO,
  MesProProcessContentSaveReqVO
} from '@/api/mes/pro/process/content'

import {
  createProcessContent,
  deleteProcessContent,
  getProcessContentListByProcessId,
  updateProcessContent
} from '@/api/mes/pro/process/content'

defineOptions({ name: 'ProProcessContentList' })

const props = defineProps<{
  processId: number // 工序编号
}>()

const message = useMessage()
const { t } = useI18n()

const loading = ref(false)
const list = ref<MesProProcessContentRespVO[]>([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const formLoading = ref(false)
const formType = ref('') // 表单的类型：create - 新增；update - 修改
const formRef = ref<FormInstance>()
const formData = ref<Partial<MesProProcessContentRespVO>>({
  id: undefined,
  processId: undefined,
  sort: 1,
  content: '',
  device: '',
  material: '',
  docUrl: '',
  remark: ''
})
const formRules = reactive<FormRules>({
  sort: [{ required: true, message: '序号不能为空', trigger: 'blur' }]
})

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    list.value = await getProcessContentListByProcessId(props.processId)
  } finally {
    loading.value = false
  }
}

/** 新增或编辑工序内容 */
function handleForm(type: string, row?: MesProProcessContentRespVO) {
  const maxSort = list.value.reduce((max, item) => Math.max(max, item.sort || 0), 0)
  dialogVisible.value = true
  dialogTitle.value = type === 'create' ? '添加操作步骤' : '编辑操作步骤'
  formType.value = type
  resetForm(props.processId, maxSort)
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
  }
}

/** 提交表单 */
async function submitForm() {
  // 校验表单
  if (!formRef) return
  const valid = await formRef.value!.validate()
  if (!valid) return
  // 提交请求
  formLoading.value = true
  try {
    const data = formData.value as MesProProcessContentSaveReqVO
    if (formType.value === 'create') {
      await createProcessContent(data)
      message.success(t('common.createSuccess'))
    } else {
      await updateProcessContent(data)
      message.success(t('common.updateSuccess'))
    }
    dialogVisible.value = false
    // 刷新列表
    await handleRefresh()
  } finally {
    formLoading.value = false
  }
}

/** 重置表单 */
function resetForm(processId: number, maxSort: number) {
  formData.value = {
    id: undefined,
    processId,
    sort: maxSort + 1,
    content: '',
    device: '',
    material: '',
    docUrl: '',
    remark: ''
  }
  formRef.value?.resetFields()
}

/** 删除工序内容 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProcessContent(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 监听工序编号变化，自动刷新列表 */
watch(
  () => props.processId,
  (val) => {
    if (val) {
      handleRefresh()
    }
  },
  { immediate: true }
)
</script>

<template>
  <div>
    <!-- 操作栏 -->
    <el-row class="mb-10px">
      <el-button type="primary" plain @click="handleForm('create')">
        <Icon icon="ep:plus" class="mr-5px" /> 添加步骤
      </el-button>
    </el-row>
    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="序号" align="center" prop="sort" width="80" />
      <el-table-column label="步骤说明" align="center" prop="content" min-width="200" />
      <el-table-column label="辅助设备" align="center" prop="device" width="150" />
      <el-table-column label="辅助材料" align="center" prop="material" width="150" />
      <el-table-column label="材料文档" align="center" prop="docUrl" width="150" />
      <el-table-column label="备注" align="center" prop="remark" min-width="120" />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleForm('update', scope.row)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row.id)">删除</el-button>
        </template>
      </el-table-column>
    </el-table>

    <!-- 表单弹窗 -->
    <Dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
      <el-form
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        v-loading="formLoading"
      >
        <el-form-item label="序号" prop="sort">
          <el-input-number
            v-model="formData.sort"
            :min="1"
            :max="999"
            controls-position="right"
            class="!w-1/1"
          />
        </el-form-item>
        <el-form-item label="步骤说明" prop="content">
          <el-input
            v-model="formData.content"
            type="textarea"
            :rows="3"
            placeholder="请输入步骤说明"
          />
        </el-form-item>
        <el-form-item label="辅助设备" prop="device">
          <el-input v-model="formData.device" placeholder="请输入辅助设备" />
        </el-form-item>
        <el-form-item label="辅助材料" prop="material">
          <el-input v-model="formData.material" placeholder="请输入辅助材料" />
        </el-form-item>
        <el-form-item label="材料文档 URL" prop="docUrl">
          <el-input v-model="formData.docUrl" placeholder="请输入材料文档 URL" />
        </el-form-item>
        <el-form-item label="备注" prop="remark">
          <el-input v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取 消</el-button>
        <el-button type="primary" @click="submitForm" :loading="formLoading">确 定</el-button>
      </template>
    </Dialog>
  </div>
</template>
