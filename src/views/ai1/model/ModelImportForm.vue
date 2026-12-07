<template>
  <Dialog title="选择要导入的模型" v-model="dialogVisible" width="900px">
    <!-- 按模型标识过滤 -->
    <el-input v-model="keyword" placeholder="请输入模型标识" clearable class="!w-240px mb-10px">
      <template #prefix><Icon icon="ep:search" /></template>
    </el-input>
    <el-table
      ref="tableRef"
      row-key="model"
      v-loading="loading"
      :data="filteredList"
      height="400"
      :show-overflow-tooltip="true"
      @selection-change="handleSelectionChange"
    >
      <!-- 已导入的模型不可勾选 -->
      <el-table-column
        type="selection"
        width="55"
        :selectable="(row: RemoteModel) => !row.imported"
        reserve-selection
      />
      <el-table-column label="序号" type="index" align="center" width="60" />
      <el-table-column
        label="模型标识"
        align="left"
        header-align="left"
        class-name="import-model-id"
        label-class-name="import-model-id"
        prop="model"
        min-width="200"
      />
      <!-- 上下文窗口、输出上限按供应商返回的元数据预填，可以更正；勾选的模型两项都必须填写 -->
      <el-table-column label="上下文窗口" align="center" width="150" :show-overflow-tooltip="false">
        <template #default="scope">
          <el-input-number
            v-if="!scope.row.imported"
            v-model="scope.row.contextTokens"
            :min="1"
            :precision="0"
            :controls="false"
            placeholder="必填"
            class="!w-full"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="输出 Token 上限"
        align="center"
        width="150"
        :show-overflow-tooltip="false"
      >
        <template #default="scope">
          <el-input-number
            v-if="!scope.row.imported"
            v-model="scope.row.maxOutputTokens"
            :min="1"
            :precision="0"
            :controls="false"
            placeholder="必填"
            class="!w-full"
          />
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" width="110">
        <template #default="scope">
          <el-tag v-if="scope.row.imported" type="info">已导入</el-tag>
        </template>
      </el-table-column>
      <template #empty>
        <el-empty :description="loading ? '远程模型拉取中' : '远程暂未返回可用模型'" />
      </template>
    </el-table>
    <template #footer>
      <el-button
        @click="submitImport"
        type="primary"
        :disabled="isEmpty(checkedModels) || submitLoading"
      >
        导 入（{{ checkedModels.length }}）
      </el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>
  </Dialog>
</template>
<script setup lang="ts">
import { isEmpty } from '@/utils/is'
import { ModelProviderApi } from '@/api/ai1/model/provider'

/** 远程模型 */
interface RemoteModel {
  model: string // 模型标识
  imported: boolean // 是否已导入
  contextTokens?: number // 上下文窗口，导入时必填
  maxOutputTokens?: number // 输出 Token 上限，导入时必填
}

/** AI 远程模型导入弹窗 */
defineOptions({ name: 'AiModelImportForm' })

const message = useMessage() // 消息弹窗

const dialogVisible = ref(false) // 弹窗的是否展示
const loading = ref(false) // 列表的加载中
const submitLoading = ref(false) // 导入的加载中
const providerId = ref<number>() // 模型供应商编号
const list = ref<RemoteModel[]>([]) // 远程模型列表
const keyword = ref('') // 搜索关键词
const checkedModels = ref<RemoteModel[]>([]) // 已勾选的模型
const tableRef = ref() // 表格 Ref

/** 过滤后的列表 */
const filteredList = computed(() => {
  const value = keyword.value.trim().toLowerCase()
  if (!value) {
    return list.value
  }
  return list.value.filter((item) => item.model.toLowerCase().includes(value))
})

/** 打开弹窗 */
const open = async (id: number) => {
  dialogVisible.value = true
  providerId.value = id
  list.value = []
  keyword.value = ''
  checkedModels.value = []
  tableRef.value?.clearSelection()
  loading.value = true
  try {
    const [models, imported] = await Promise.all([
      ModelProviderApi.getRemoteModelList(id),
      ModelProviderApi.getImportedModelList(id) // 该供应商已有的模型，含已停用的，用于标记已导入
    ])
    // 与后端导入时的判重一致：两边都去掉首尾空白再比较
    const importedSet = new Set(imported.map((model) => model.trim()))
    list.value = models.map((item) => ({ ...item, imported: importedSet.has(item.model.trim()) }))
  } finally {
    loading.value = false
  }
}
defineExpose({ open }) // 提供 open 方法，用于打开弹窗

/** 勾选变化 */
const handleSelectionChange = (records: RemoteModel[]) => {
  checkedModels.value = records
}

/** 提交导入 */
const emit = defineEmits(['success']) // 定义 success 事件，用于操作成功后的回调
const submitImport = async () => {
  if (isEmpty(checkedModels.value)) {
    message.warning('请选择要导入的模型')
    return
  }
  const missing = checkedModels.value.find((item) => !item.contextTokens || !item.maxOutputTokens)
  if (missing) {
    message.warning(`请填写模型 ${missing.model} 的上下文窗口、输出 Token 上限`)
    return
  }
  submitLoading.value = true
  try {
    const count = await ModelProviderApi.importModelList({
      providerId: providerId.value!,
      models: checkedModels.value.map((item) => ({
        model: item.model,
        contextTokens: item.contextTokens!,
        maxOutputTokens: item.maxOutputTokens!
      }))
    })
    message.success(`成功导入 ${count} 个模型`)
    dialogVisible.value = false
    emit('success')
  } finally {
    submitLoading.value = false
  }
}
</script>
<style scoped>
/* 模型标识列左对齐时增加左侧留白，避免贴边且右侧过空 */
:deep(.import-model-id .cell) {
  padding-left: 40px;
}
</style>
