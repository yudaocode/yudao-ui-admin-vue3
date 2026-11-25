<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="技能名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入技能名称"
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
      <el-empty v-if="!loading && list.length === 0" description="暂无公开的技能" />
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
          <el-card shadow="hover" class="h-full" :body-style="{ padding: '16px' }">
            <!-- 名称 + 版本、文件数 -->
            <div class="flex items-start gap-12px">
              <el-avatar
                :size="40"
                shape="square"
                class="flex-shrink-0 !bg-[var(--el-color-primary-light-9)] !text-[var(--el-color-primary)]"
              >
                <Icon icon="ep:magic-stick" :size="20" />
              </el-avatar>
              <div class="min-w-0 flex-1">
                <div class="truncate text-15px font-600 leading-22px" :title="item.name">
                  {{ item.name }}
                </div>
                <div
                  class="mt-4px flex items-center gap-8px text-12px text-[var(--el-text-color-secondary)]"
                >
                  <el-tag size="small" type="info">v{{ item.version }}</el-tag>
                  <span class="flex items-center gap-2px">
                    <Icon icon="ep:document" :size="12" /> {{ item.fileCount ?? 0 }} 个文件
                  </span>
                </div>
              </div>
            </div>
            <!-- 简介：固定两行高度，超出省略，卡片等高 -->
            <div
              class="mt-12px h-40px line-clamp-2 break-all text-13px leading-20px text-[var(--el-text-color-regular)]"
              :title="item.description"
            >
              {{ item.description || '暂无描述' }}
            </div>
            <div class="mt-8px flex justify-end">
              <el-button type="primary" link @click="handleView(item)">
                <Icon icon="ep:view" class="mr-4px" /> 查看
              </el-button>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </div>
    <!-- 分页 -->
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
import { SkillApi, SkillVO } from '@/api/ai/skill'

/** AI 技能市场 */
defineOptions({ name: 'AiSkillMarket' })

const loading = ref(true) // 列表的加载中
const list = ref<SkillVO[]>([]) // 列表的数据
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
    const data = await SkillApi.getSkillPlazaPage(queryParams)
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

/** 只读查看技能文件 */
const { push } = useRouter() // 路由
const handleView = (item: SkillVO) => {
  push({
    name: 'AiSkillFile',
    params: { skillId: item.id },
    // TODO @AI：from: 'market' 才对把？
    query: { from: 'plaza', readonly: 'true' }
  })
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
