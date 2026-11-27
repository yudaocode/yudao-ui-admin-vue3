<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="95px"
    >
      <el-form-item label="知识库名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入知识库名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
      <!-- TODO @AI：我们暂时不用 empty。。。类似其它的 market 都清理掉噢； -->
      <el-empty v-if="!loading && list.length === 0" description="市场暂无知识库" />
      <el-row :gutter="16">
        <el-col
          v-for="item in list"
          :key="item.id"
          :xs="24"
          :sm="12"
          :lg="8"
          :xl="6"
          class="mb-16px"
        >
          <!--TODO @AI：可以使用 card 组件么？ -->
          <el-card shadow="hover" class="h-full">
            <div class="flex items-center">
              <el-avatar :size="40" :src="item.avatar" class="mr-10px flex-shrink-0">
                {{ item.name?.slice(0, 1) }}
              </el-avatar>
              <div class="min-w-0 flex-1">
                <div class="truncate font-600">{{ item.name }}</div>
                <div class="truncate text-12px text-[var(--el-text-color-secondary)]">
                  {{ item.ownerName || '-' }}
                </div>
              </div>
            </div>
            <div
              class="mt-10px h-44px overflow-hidden text-13px text-[var(--el-text-color-regular)]"
            >
              {{ item.description || '暂无描述' }}
            </div>
            <div class="mt-8px flex flex-wrap gap-4px">
              <dict-tag
                :type="DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE"
                :value="item.retrievalMode!"
              />
              <el-tag v-if="item.embeddingModelName" size="small" type="info">
                {{ item.embeddingModelName }}
              </el-tag>
            </div>
            <div class="mt-8px text-12px text-[var(--el-text-color-secondary)]">
              文档 {{ item.documentCount ?? 0 }} · 分段 {{ item.chunkCount ?? 0 }} · 引用 Agent
              {{ item.agentCount ?? 0 }}
            </div>
            <div class="mt-4px text-12px text-[var(--el-text-color-secondary)]">
              更新于 {{ formatDate(item.updateTime) }}
            </div>
            <!-- TODO DONE @AI：是不是没必要搞这个？需要的地方，自己去选择，是不是可以噢？（已去掉市场“绑定到 Agent”，在 Agent 表单中选择知识库） -->
            <!-- TODO DONE @AI：这个是我们加的，还是有这样的功能噢？（是新增的快捷入口，已一并去掉） -->
            <div v-if="item.userId === currentUserId" class="mt-12px text-right">
              <el-button type="primary" plain size="small" @click="router.push('/ai/knowledge')">
                去个人管理
              </el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 分页 -->
    <!-- TODO @AI：广场的分页组件，都是 12、/24、/48 么？总结下； -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :page-sizes="[12, 24, 48]"
      @pagination="getList"
    />
  </ContentWrap>
</template>

<script setup lang="ts">
import { formatDate } from '@/utils/formatTime'
import { useUserStore } from '@/store/modules/user'
import { DICT_TYPE } from '@/utils/dict'
import { KnowledgeApi, KnowledgeMarketVO } from '@/api/ai/knowledge'

/** AI 知识库市场：只展示摘要，在 Agent 表单中选择使用 */
defineOptions({ name: 'AiKnowledgeMarket' })

const router = useRouter() // 路由：自己的库跳回个人列表

const userStore = useUserStore()
const currentUserId = computed(() => userStore.getUser.id)

const loading = ref(true) // 列表的加载中
const list = ref<KnowledgeMarketVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await KnowledgeApi.getKnowledgeMarketPage(queryParams)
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

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
