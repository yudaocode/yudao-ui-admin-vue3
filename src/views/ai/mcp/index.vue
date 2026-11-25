<template>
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="openForm('create')" v-hasPermi="['ai:mcp:create']">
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
        <template #default="scope">{{ displayUrl(scope.row) }}</template>
      </el-table-column>
      <el-table-column label="允许 / 已发现工具" align="center" width="150">
        <template #default="scope">
          {{ scope.row.allowedTools?.length ?? 0 }} / {{ scope.row.snapshotTools?.length ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="最近失败" align="center" min-width="150">
        <template #default="scope">
          <el-tooltip v-if="scope.row.lastFailureMessage" :content="scope.row.lastFailureMessage">
            <el-tag type="danger">{{ formatDate(scope.row.lastFailureTime) }}</el-tag>
          </el-tooltip>
          <span v-else>-</span>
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
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="描述" align="center" prop="description" min-width="140" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="260px" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openPreview(scope.row.id)">预览</el-button>
          <el-button
            link
            type="primary"
            @click="openTest(scope.row.id)"
            v-hasPermi="['ai:mcp:test']"
          >
            测试连接
          </el-button>
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['ai:mcp:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai:mcp:delete']"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <McpForm ref="formRef" @success="getList" />
  <!-- 连通测试结果弹窗 -->
  <McpTestForm ref="testFormRef" @success="getList" />

  <!-- 只读预览弹窗 -->
  <!-- TODO @AI：抽出来？ -->
  <Dialog title="MCP 预览" v-model="previewVisible" width="720px">
    <div v-loading="previewLoading" class="min-h-120px">
      <template v-if="preview">
        <el-descriptions :column="2" :label-width="100" border>
          <el-descriptions-item label="MCP 名称">{{ preview.name }}</el-descriptions-item>
          <el-descriptions-item label="传输方式">
            {{
              AiMcpTransportOptions.find((item) => item.value === preview?.transport)?.label ||
              preview.transport
            }}
          </el-descriptions-item>
          <el-descriptions-item label="服务地址">{{ displayUrl(preview) }}</el-descriptions-item>
          <el-descriptions-item label="状态">
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="preview.status" />
          </el-descriptions-item>
          <el-descriptions-item label="描述" :span="2">
            {{ preview.description || '-' }}
          </el-descriptions-item>
        </el-descriptions>
        <el-divider content-position="left">
          工具列表（允许 {{ preview.allowedTools?.length ?? 0 }} / 已发现
          {{ preview.snapshotTools?.length ?? 0 }}）
        </el-divider>
        <el-table
          :data="preview.snapshotTools || []"
          :stripe="true"
          border
          max-height="360"
          :show-overflow-tooltip="true"
        >
          <template #empty>
            <el-empty description="暂无已发现的工具，请先测试连接" />
          </template>
          <el-table-column label="序号" type="index" width="60" align="center" />
          <el-table-column label="工具名称" prop="name" min-width="140" align="center" />
          <el-table-column label="介绍" prop="description" min-width="220" align="center" />
          <el-table-column label="允许使用" width="90" align="center">
            <template #default="scope">
              <el-tag :type="preview?.allowedTools?.includes(scope.row.name) ? 'success' : 'info'">
                {{ preview?.allowedTools?.includes(scope.row.name) ? '是' : '否' }}
              </el-tag>
            </template>
          </el-table-column>
        </el-table>
      </template>
    </div>
    <template #footer>
      <el-button @click="previewVisible = false">关 闭</el-button>
    </template>
  </Dialog>
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter, formatDate } from '@/utils/formatTime'
import { McpApi, Mcp } from '@/api/ai/mcp'
import { AiMcpTransportEnum, AiMcpTransportOptions } from '@/views/ai/utils/constants'
import McpForm from './McpForm.vue'
import McpTestForm from './McpTestForm.vue'

/** MCP 配置：我的 AI MCP 的新增、编辑、测试连接与工具选择；公开 MCP 在独立的「MCP 市场」浏览 */
defineOptions({ name: 'AiMcpConfig' })

const router = useRouter() // 路由

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<Mcp[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 获得服务地址：本地进程没有地址（启动命令在编辑表单回显）；控制台地址已去除查询参数 */
// TODO @AI：是不是把 displayUrl 抽到 /Users/yunai/Java/yudao-all-in-vben/yudao-ui-admin-vue3/src/views/ai/utils/utils.ts
const displayUrl = (row: Mcp) =>
  row.transport === AiMcpTransportEnum.STDIO ? '本地进程' : row.url || '-'

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await McpApi.getMcpMyPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** 测试连接 */
const testFormRef = ref()
const openTest = (id: number) => {
  testFormRef.value.open(id)
}

/** 只读预览：展示摘要与工具 */
const previewVisible = ref(false)
const previewLoading = ref(false)
const preview = ref<Mcp>()
const openPreview = async (id: number) => {
  previewVisible.value = true
  previewLoading.value = true
  preview.value = undefined
  try {
    preview.value = await McpApi.getMcpMy(id)
  } finally {
    previewLoading.value = false
  }
}

/** 删除按钮操作 */
const handleDelete = async (row: Mcp) => {
  try {
    const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
    await message.delConfirm(`${agentTip}是否确认删除该 MCP？`)
    await McpApi.deleteMcpMy(row.id!)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 打开 MCP 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
const openMarket = () => {
  // TODO @AI：market 最好是 name；其它类似的也都改下。。。
  router.push('/ai/mcp/market')
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
