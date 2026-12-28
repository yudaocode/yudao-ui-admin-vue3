<!-- Agent 市场页 -->
<script setup lang="ts">
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { FormInstance } from 'element-plus'

import { getAgentMarketPage } from '@/api/ai/agent'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { MarketCard } from '@/views/ai/components'

defineOptions({ name: 'AiAgentMarket' })

const router = useRouter()

const loading = ref(true)
const list = ref<AiAgentRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 12,
  name: undefined,
  category: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAgentMarketPage(queryParams)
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

/** 开始对话 */
function startChat(row: AiAgentRespVO) {
  router.push({ name: 'AiSession', query: { agentId: String(row.id) } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Agent 配置" url="https://doc.iocoder.cn/ai/agent/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="Agent 名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入 Agent 名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="分类" prop="category">
        <ElSelect
          v-model="queryParams.category"
          placeholder="请选择分类"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_AGENT_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <div v-loading="loading" class="min-h-200px">
      <ElRow :gutter="16">
        <ElCol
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
            icon="ep:cpu"
          >
            <template #meta>
              <DictTag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="item.category ?? 0" />
            </template>
            <template #actions>
              <ElButton type="primary" link @click="startChat(item)">
                <Icon icon="ep:chat-dot-round" class="mr-4px" /> 开始对话
              </ElButton>
            </template>
          </MarketCard>
        </ElCol>
      </ElRow>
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
</template>
