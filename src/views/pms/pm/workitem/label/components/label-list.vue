<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '@/api/pms/pm/workitem/label'

import { deleteWorkItemLabel, getWorkItemLabelList } from '@/api/pms/pm/workitem/label'

import WorkItemLabelForm from './label-form.vue'

defineOptions({ name: 'PmsWorkItemLabelList' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()
const { t } = useI18n()

const dialogVisible = ref(false)
const loading = ref(false)
const labelList = ref<PmsWorkItemLabelRespVO[]>([])
const formRef = ref<InstanceType<typeof WorkItemLabelForm>>()

/** 打开标签管理 */
async function open() {
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    labelList.value = await getWorkItemLabelList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑标签 */
function handleForm(label?: PmsWorkItemLabelRespVO) {
  formRef.value?.open(label?.id)
}

/** 标签表单提交成功 */
async function handleFormSuccess() {
  await handleRefresh()
  emit('success')
}

/** 删除标签 */
async function handleDelete(label: PmsWorkItemLabelRespVO) {
  if (!label.id) {
    return
  }
  await deleteWorkItemLabel(label.id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
  emit('success')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="工作项标签管理" width="680px">
    <div class="mb-12px flex justify-end">
      <ElButton type="primary" @click="handleForm()">新增标签</ElButton>
    </div>
    <!-- 列表 -->
    <ElTable v-loading="loading" :data="labelList" :show-overflow-tooltip="true">
      <ElTableColumn label="标签" min-width="220">
        <template #default="scope">
          <ElTag :color="scope.row.color" effect="dark">{{ scope.row.name }}</ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="颜色" prop="color" width="140" />
      <ElTableColumn align="center" label="操作" width="160">
        <template #default="scope">
          <ElButton link type="primary" @click="handleForm(scope.row)">编辑</ElButton>
          <ElPopconfirm
            cancel-button-text="取消"
            confirm-button-text="确定"
            :title="`确认删除标签“${scope.row.name}”吗？`"
            width="240"
            @confirm="handleDelete(scope.row)"
          >
            <template #reference><ElButton link type="danger">删除</ElButton></template>
          </ElPopconfirm>
        </template>
      </ElTableColumn>
    </ElTable>
  </Dialog>

  <!-- 表单弹窗 -->
  <WorkItemLabelForm ref="formRef" @success="handleFormSuccess" />
</template>
