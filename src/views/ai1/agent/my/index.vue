<template>
  <doc-alert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <!-- TODO DONE @AI：是不是 index.vue 界面，有两种创建按钮？创建那，hover 上去可以有个智能创建？试试看？如果不太好看，我们就拆成两个按钮；每个 form 界面，聚焦自己的； -->
        <!-- 新增：主按钮打开普通表单；悬停箭头可选「智能创建」，生成草稿后再打开新增表单 -->
        <el-dropdown
          split-button
          type="primary"
          :button-props="{ plain: true }"
          class="mx-12px"
          @click="openForm('create')"
          @command="openDraftForm"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="draft">
                <Icon icon="ep:magic-stick" class="mr-5px" /> 智能创建
              </el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
        <el-button @click="openMarket">
          <Icon icon="ep:shop" class="mr-5px" /> Agent 市场
        </el-button>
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
      <el-table-column label="简介" align="center" prop="description" min-width="220" />
      <el-table-column label="分类" align="center" prop="category" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="scope.row.category" />
        </template>
      </el-table-column>
      <el-table-column label="模型" align="center" min-width="180">
        <template #default="scope">
          {{ scope.row.providerName || '-' }} / {{ scope.row.modelName || '-' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="180" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            :disabled="scope.row.status !== CommonStatusEnum.ENABLE"
            @click="startChat(scope.row)"
          >
            开始对话
          </el-button>
          <el-button link type="primary" @click="openForm('update', scope.row.id)">编辑</el-button>
          <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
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
  <AgentForm ref="formRef" @success="getList" />
  <!-- 智能创建弹窗：生成草稿后交给表单弹窗新增 -->
  <AgentDraftForm ref="draftFormRef" @success="handleDraftSuccess" />
</template>

<script setup lang="ts">
import { dateFormatter } from '@/utils/formatTime'
import type { AiAgentDraftRespVO, AiAgentRespVO } from '@/api/ai1/agent'
import { deleteAgentMy, getAgentMyPage } from '@/api/ai1/agent'
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { CommonStatusEnum } from '@/utils/constants'
import AgentForm from '../modules/form.vue'
import AgentDraftForm from '../modules/draft-form.vue'

/** Agent 配置：个人可新建、编辑、删除、对话；公开 Agent 在独立的「Agent 市场」浏览 */
defineOptions({ name: 'AiAgentConfig' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const router = useRouter() // 路由

const loading = ref(true) // 列表的加载中
const list = ref<AiAgentRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  category: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getAgentMyPage(queryParams)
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

/** 智能创建操作 */
const draftFormRef = ref()
const openDraftForm = () => {
  draftFormRef.value.open()
}

/** 草稿生成成功：打开新增表单回填，确认后再保存 */
const handleDraftSuccess = (draft: AiAgentDraftRespVO) => {
  formRef.value.open('create', undefined, draft)
}

/** 开始对话 */
const startChat = (row: AiAgentRespVO) => {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } })
}

/** 删除按钮操作 */
const handleDelete = async (row: AiAgentRespVO) => {
  try {
    await message.delConfirm('确定删除此 Agent？已有会话、消息和长期记忆会保留。')
    await deleteAgentMy(row.id!)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 打开 Agent 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
const openMarket = () => {
  router.push({ name: 'AiAgentMarket' })
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
