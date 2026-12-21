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
function handleForm(row?: MesProProcessContentRespVO) {
  const maxSort = list.value.reduce((max, item) => Math.max(max, item.sort || 0), 0)
  dialogVisible.value = true
  dialogTitle.value = row ? '编辑操作步骤' : '添加操作步骤'
  resetForm(props.processId, maxSort)
  // 修改时，设置数据
  if (row) {
    formData.value = { ...row }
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
    const data = formData.value as MesProProcessContentSaveReqVO
    if (!formData.value.id) {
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
  } catch {
    return
  }
  // 发起删除
  await deleteProcessContent(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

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
    <ElRow class="mb-10px">
      <ElButton type="primary" plain @click="handleForm()">
        <Icon icon="ep:plus" class="mr-5px" /> 添加步骤
      </ElButton>
    </ElRow>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="序号" align="center" prop="sort" width="80" />
      <ElTableColumn label="步骤说明" align="center" prop="content" min-width="200" />
      <ElTableColumn label="辅助设备" align="center" prop="device" width="150" />
      <ElTableColumn label="辅助材料" align="center" prop="material" width="150" />
      <ElTableColumn label="材料文档" align="center" prop="docUrl" width="150" />
      <ElTableColumn label="备注" align="center" prop="remark" min-width="120" />
      <ElTableColumn label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row)">编辑</ElButton>
          <ElButton link type="danger" @click="handleDelete(scope.row.id)">删除</ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 表单弹窗 -->
    <Dialog :title="dialogTitle" v-model="dialogVisible" width="600px">
      <ElForm
        ref="formRef"
        :model="formData"
        :rules="formRules"
        label-width="120px"
        v-loading="formLoading"
      >
        <ElFormItem label="序号" prop="sort">
          <ElInputNumber
            v-model="formData.sort"
            :min="1"
            :max="999"
            controls-position="right"
            class="!w-1/1"
          />
        </ElFormItem>
        <ElFormItem label="步骤说明" prop="content">
          <ElInput
            v-model="formData.content"
            type="textarea"
            :rows="3"
            placeholder="请输入步骤说明"
          />
        </ElFormItem>
        <ElFormItem label="辅助设备" prop="device">
          <ElInput v-model="formData.device" placeholder="请输入辅助设备" />
        </ElFormItem>
        <ElFormItem label="辅助材料" prop="material">
          <ElInput v-model="formData.material" placeholder="请输入辅助材料" />
        </ElFormItem>
        <ElFormItem label="材料文档 URL" prop="docUrl">
          <ElInput v-model="formData.docUrl" placeholder="请输入材料文档 URL" />
        </ElFormItem>
        <ElFormItem label="备注" prop="remark">
          <ElInput v-model="formData.remark" type="textarea" placeholder="请输入备注" />
        </ElFormItem>
      </ElForm>
      <template #footer>
        <ElButton @click="dialogVisible = false">取 消</ElButton>
        <ElButton type="primary" @click="submitForm" :loading="formLoading">确 定</ElButton>
      </template>
    </Dialog>
  </div>
</template>
