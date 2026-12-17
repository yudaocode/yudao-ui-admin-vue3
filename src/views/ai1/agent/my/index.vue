<!-- 我的 Agent 列表页：新增、编辑、删除和对话；公开 Agent 在「Agent 市场」浏览 -->
<script setup lang="ts">
import type { AiAgentDraftRespVO, AiAgentRespVO } from '@/api/ai1/agent'
import type { FormInstance } from 'element-plus'

import { deleteAgentMy, getAgentMyPage } from '@/api/ai1/agent'
import { DICT_TYPE, CommonStatusEnum, AiAgentModeEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import AgentDraftForm from './modules/draft-form.vue'

defineOptions({ name: 'AiAgentConfig' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const list = ref<AiAgentRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  category: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const draftFormRef = ref<InstanceType<typeof AgentDraftForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAgentMyPage(queryParams)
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

/** 新增或编辑 Agent：进入编排台 */
function handleForm(id?: number) {
  if (id) {
    router.push({ name: 'AiAgentDesign', params: { id } })
  } else {
    router.push({ name: 'AiAgentDesignCreate' })
  }
}

/** 新增下拉菜单：智能创建；远端 A2A 经路由 query 的 agentMode 进入编排台 */
function handleCreateCommand(command: string) {
  if (command === 'a2a') {
    router.push({ name: 'AiAgentDesignCreate', query: { agentMode: String(AiAgentModeEnum.A2A) } })
    return
  }
  openDraftForm()
}

/** 智能创建 Agent 草稿 */
function openDraftForm() {
  draftFormRef.value?.open()
}

/** 草稿生成成功：带着草稿进入编排台，检查后再保存 */
function handleDraftSuccess(draft: AiAgentDraftRespVO) {
  router.push({ name: 'AiAgentDesignCreate', state: { draft: { ...draft } } })
}

/** 开始对话 */
function startChat(row: AiAgentRespVO) {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } })
}

/** 删除 Agent */
async function handleDelete(row: AiAgentRespVO) {
  try {
    await message.delConfirm('确定删除此 Agent？已有会话、消息和长期记忆会保留。')
    // 发起删除
    await deleteAgentMy(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
}

/** 打开 Agent 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiAgentMarket' })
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
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <!-- 新增：主按钮新建本地 ReAct 并进入编排台；悬停箭头可选「智能创建」（本地 ReAct，生成草稿后带着草稿进入编排台）或「远端 A2A」 -->
        <el-dropdown
          split-button
          type="primary"
          :button-props="{ plain: true }"
          class="mx-12px"
          @click="handleForm()"
          @command="handleCreateCommand"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="draft">
                <Icon icon="ep:magic-stick" class="mr-5px" /> 智能创建
              </el-dropdown-item>
              <el-dropdown-item command="a2a">
                <Icon icon="ep:connection" class="mr-5px" /> 远端 A2A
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
          <DictTag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="scope.row.category" />
        </template>
      </el-table-column>
      <el-table-column label="模型" align="center" min-width="180">
        <template #default="scope">
          {{ [scope.row.providerName, scope.row.modelName].filter(Boolean).join(' / ') }}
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
          <el-button link type="primary" @click="handleForm(scope.row.id)"
            >编辑</el-button
          >
          <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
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

  <!-- 智能创建弹窗：生成草稿后交给编排台新增 -->
  <AgentDraftForm ref="draftFormRef" @success="handleDraftSuccess" />
</template>
