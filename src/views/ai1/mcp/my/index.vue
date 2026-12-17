<!-- 我的 MCP 列表页：新增、编辑（弹窗内测试连接与选择工具），公开 MCP 在「MCP 市场」浏览 -->
<script setup lang="ts">
import type { AiMcpRespVO } from '@/api/ai1/mcp'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE, AiMcpTransportOptions } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteMcpMy, getMcpMyPage } from '@/api/ai1/mcp'
import { formatMcpDisplayUrl } from '@/views/ai1/utils'

import McpForm from './modules/form.vue'

defineOptions({ name: 'AiMcpConfig' })

const router = useRouter()

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiMcpRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMcpMyPage(queryParams)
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

const formRef = ref<InstanceType<typeof McpForm>>()
/** 添加/修改操作 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除按钮操作 */
async function handleDelete(row: AiMcpRespVO) {
  try {
    const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
    await message.delConfirm(`${agentTip}是否确认删除该 MCP？`)
    await deleteMcpMy(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 打开 MCP 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiMcpMarket' })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="MCP 工具" url="https://doc.iocoder.cn/ai/mcp-client/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="82px"
    >
      <el-form-item label="MCP 名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入MCP 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['ai1:mcp:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button @click="openMarket"> <Icon icon="ep:shop" class="mr-5px" /> MCP 市场 </el-button>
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
      <el-table-column label="MCP 名称" align="center" prop="name" min-width="140" />
      <el-table-column label="传输方式" align="center" prop="transport" min-width="170">
        <template #default="scope">
          {{
            AiMcpTransportOptions.find((item) => item.value === scope.row.transport)?.label ||
            scope.row.transport
          }}
        </template>
      </el-table-column>
      <el-table-column label="服务地址" align="center" min-width="220">
        <template #default="scope">{{ formatMcpDisplayUrl(scope.row) }}</template>
      </el-table-column>
      <el-table-column label="允许 / 已发现工具" align="center" width="150">
        <template #default="scope">
          {{ scope.row.allowedTools?.length ?? 0 }} / {{ scope.row.snapshotTools?.length ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <el-tag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.agentNames.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="描述" align="center" prop="description" min-width="140" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="120px" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['ai1:mcp:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai1:mcp:delete']"
          >
            删除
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

  <!-- 表单弹窗：添加/修改 -->
  <McpForm ref="formRef" @success="handleRefresh" />
</template>
