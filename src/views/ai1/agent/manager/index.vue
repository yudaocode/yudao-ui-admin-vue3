<!-- Agent 管理列表页：只做查询和公开 / 不公开，新增、编辑、删除在【我的 Agent】 -->
<script setup lang="ts">
import type { AiAgentRespVO } from '@/api/ai1/agent'

import { getAgentPage, updateAgentPublicStatus } from '@/api/ai1/agent'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import type { FormInstance } from 'element-plus'

defineOptions({ name: 'AiAgent' })

const message = useMessage()

const loading = ref(true)
const list = ref<AiAgentRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  category: undefined,
  status: undefined,
  publicStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAgentPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 更新 Agent 公开状态 */
async function handlePublicStatus(row: AiAgentRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(
      `确认要将 Agent「${row.name}」设为【${publicStatus ? '公开' : '不公开'}】吗？`
    )
    await updateAgentPublicStatus(row.id!, publicStatus)
    message.success('操作成功')
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <el-form-item label="Agent 名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入 Agent 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="分类" prop="category">
        <el-select
          v-model="queryParams.category"
          placeholder="请选择分类"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="是否公开" prop="publicStatus">
        <el-select
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <el-option label="已公开" :value="true" />
          <el-option label="未公开" :value="false" />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="头像" align="center" width="80">
        <template #default="scope">
          <el-avatar :size="36" :src="scope.row.avatar || undefined">
            <Icon icon="ep:cpu" />
          </el-avatar>
        </template>
      </el-table-column>
      <el-table-column label="Agent 名称" align="center" prop="name" min-width="140" />
      <el-table-column label="分类" align="center" prop="category" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="scope.row.category" />
        </template>
      </el-table-column>
      <el-table-column label="模型" align="center" min-width="180">
        <template #default="scope">
          {{ scope.row.providerName }} / {{ scope.row.modelName }}
        </template>
      </el-table-column>
      <el-table-column label="能力" align="center" min-width="200">
        <template #default="scope">
          <el-tag v-if="scope.row.skillEnabled" class="mr-4px" size="small">SKILL</el-tag>
          <el-tag v-if="scope.row.mcpEnabled" class="mr-4px" size="small">MCP</el-tag>
          <el-tag v-if="scope.row.knowledgeEnabled" class="mr-4px" size="small">知识库</el-tag>
          <el-tag v-if="scope.row.webSearchEnabled" class="mr-4px" size="small">联网</el-tag>
          <el-tag v-if="scope.row.memoryEnabled" class="mr-4px" size="small">记忆</el-tag>
          <span
            v-if="
              !scope.row.skillEnabled &&
              !scope.row.mcpEnabled &&
              !scope.row.knowledgeEnabled &&
              !scope.row.webSearchEnabled &&
              !scope.row.memoryEnabled
            "
          >
            -
          </span>
        </template>
      </el-table-column>
      <el-table-column label="创建者" align="center" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.userId ? 'warning' : 'primary'">
            {{ scope.row.userId ? '用户' : '管理后台' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="公开" align="center" prop="publicStatus" width="90">
        <template #default="scope">
          <el-tag :type="scope.row.publicStatus ? 'success' : 'info'">
            {{ scope.row.publicStatus ? '已公开' : '未公开' }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="100" fixed="right">
        <template #default="scope">
          <el-button
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai1:agent:update']"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
