<!-- 知识库市场页：只展示摘要，在 Agent 表单中选择使用 -->
<script setup lang="ts">
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'
import type { FormInstance } from 'element-plus'

import { formatDate } from '@/utils/date'
import { useUserStore } from '@/store/modules/user'
import { getKnowledgeMarketPage } from '@/api/ai/knowledge'
import { MarketCard } from '@/views/ai/components'

import { KnowledgeForm } from '../components'

defineOptions({ name: 'AiKnowledgeMarket' })

const router = useRouter() // 路由：自己的库跳回个人列表

const userStore = useUserStore()
const currentUserId = computed(() => userStore.getUser.id)

const loading = ref(true)
const list = ref<AiKnowledgeRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof KnowledgeForm>>() // 查看弹窗

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getKnowledgeMarketPage(queryParams)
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

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />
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
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 卡片列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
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
          <MarketCard
            :title="item.name"
            :description="item.description"
            :avatar="item.avatar"
            icon="ep:collection"
          >
            <template #meta>
              <span class="truncate">{{ item.ownerName }}</span>
              <span>文档 {{ item.documentCount ?? 0 }}</span>
              <span>分段 {{ item.chunkCount ?? 0 }}</span>
              <span>引用 Agent {{ item.agentCount ?? 0 }}</span>
            </template>
            <template #actions>
              <span class="mr-auto text-12px text-[var(--el-text-color-secondary)]">
                更新于 {{ formatDate(item.updateTime, 'YYYY-MM-DD') }}
              </span>
              <!-- TODO DONE @AI：是不是没必要搞这个？需要的地方，自己去选择，是不是可以噢？（已去掉市场“绑定到 Agent”，在 Agent 表单中选择知识库） -->
              <!-- TODO DONE @AI：这个是我们加的，还是有这样的功能噢？（是新增的快捷入口，已一并去掉） -->
              <el-button type="primary" link @click="formRef?.open('detail', item.id)">
                <Icon icon="ep:view" class="mr-4px" /> 查看
              </el-button>
              <el-button
                v-if="item.userId === currentUserId"
                type="primary"
                link
                @click="router.push('/ai/knowledge')"
              >
                去个人管理
              </el-button>
            </template>
          </MarketCard>
        </el-col>
      </el-row>
    </div>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :page-sizes="[12, 24, 48]"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 查看：只读展示知识库配置（复用知识库表单），不含文档、分段 -->
  <KnowledgeForm ref="formRef" />
</template>
