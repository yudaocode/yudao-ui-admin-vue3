<script lang="ts" setup>
import type { PmsKnowledgeDocumentLabelRespVO } from '@/api/pms/kb/content/document/label'

import {
  deleteKnowledgeDocumentLabel,
  getKnowledgeDocumentLabelList
} from '@/api/pms/kb/content/document/label'

import KnowledgeLabelForm from './form.vue'

defineOptions({ name: 'PmsKnowledgeLabelManageDialog' })
const emit = defineEmits<{ success: [] }>()

const message = useMessage()

const dialogVisible = ref(false)
const loading = ref(false)
const labelList = ref<PmsKnowledgeDocumentLabelRespVO[]>([])
const labelFormRef = ref<InstanceType<typeof KnowledgeLabelForm>>()

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    labelList.value = await getKnowledgeDocumentLabelList()
  } finally {
    loading.value = false
  }
}

/** 新增或编辑文档标签 */
function handleForm(label?: PmsKnowledgeDocumentLabelRespVO) {
  labelFormRef.value?.open(label?.id)
}

/** 删除文档标签 */
async function handleDelete(label: PmsKnowledgeDocumentLabelRespVO) {
  // 发起删除
  await deleteKnowledgeDocumentLabel(label.id)
  message.success('删除成功')
  await handleRefresh()
  emit('success')
}

/** 标签表单提交成功 */
async function handleFormSuccess() {
  await handleRefresh()
  emit('success')
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="管理文档标签" width="720px">
    <div class="mb-16px flex items-center justify-between">
      <span class="text-13px text-[var(--el-text-color-secondary)]">
        文档标签可用于归类和快速筛选知识文档
      </span>
      <el-button
        v-hasPermi="['pms:kb:library:update']"
        type="primary"
        @click="handleForm()"
      >
        新增标签
      </el-button>
    </div>
    <!-- 标签列表 -->
    <el-table v-loading="loading" :data="labelList" :show-overflow-tooltip="true">
      <el-table-column label="标签" min-width="220">
        <template #default="scope">
          <el-tag :color="scope.row.color" effect="dark">{{ scope.row.name }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column align="center" label="颜色" prop="color" width="140" />
      <el-table-column align="center" label="操作" width="160">
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:kb:library:update']"
            link
            type="primary"
            @click="handleForm(scope.row)"
          >
            编辑
          </el-button>
          <el-popconfirm
            v-hasPermi="['pms:kb:library:delete']"
            cancel-button-text="取消"
            confirm-button-text="确定"
            :title="`确认删除标签“${scope.row.name}”吗？`"
            width="240"
            @confirm="handleDelete(scope.row)"
          >
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>
  </Dialog>

  <!-- 新增或修改文档标签 -->
  <KnowledgeLabelForm ref="labelFormRef" @success="handleFormSuccess" />
</template>
