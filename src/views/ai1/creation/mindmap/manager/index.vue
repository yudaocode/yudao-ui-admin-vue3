<!-- 思维导图管理列表页 -->
<script setup lang="ts">
import type { AiMindMapRespVO } from '@/api/ai1/creation/mindmap'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { FormInstance } from 'element-plus'

import { deleteMindMap, getMindMapPage } from '@/api/ai1/creation/mindmap'
import { getSimpleUserList } from '@/api/system/user'
import { dateTimeColumnFormatter } from '@/utils/date'
import { formatTokenCount } from '@/views/ai1/utils'

import { MindMapRight } from '../components'

defineOptions({ name: 'AiMindMapManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiMindMapRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  userId: undefined,
  prompt: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const userList = ref<UserSimpleRespVO[]>([])
const previewVisible = ref(false) // drawer 的显示隐藏
const previewVisible2 = ref(false) // right 的显示隐藏
const previewContent = ref<string | undefined>('') // 预览的导图内容；生成中、失败的记录为空
const previewRow = ref<AiMindMapRespVO>() // 预览的记录，用于展示 Token 业务快照

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getMindMapPage(queryParams)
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

/** 删除按钮操作 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteMindMap(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 预览操作按钮 */
async function openPreview(row: AiMindMapRespVO) {
  previewRow.value = row
  previewVisible2.value = false
  previewVisible.value = true
  // 在 drawer 渲染完后，再渲染 right 预览，不然会报错，需要保证 width 宽度先出来
  await nextTick()
  previewVisible2.value = true
  previewContent.value = row.generatedContent
}

/** 初始化 */
onMounted(async () => {
  handleRefresh()
  // 获得用户列表
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="AI 思维导图" url="https://doc.iocoder.cn/ai/mindmap/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="用户编号" prop="userId">
        <el-select
          v-model="queryParams.userId"
          clearable
          placeholder="请输入用户编号"
          class="!w-240px"
        >
          <el-option
            v-for="item in userList"
            :key="item.id"
            :label="item.nickname"
            :value="item.id"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="提示词" prop="prompt">
        <el-input
          v-model="queryParams.prompt"
          placeholder="请输入提示词"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" width="180" fixed="left" />
      <el-table-column label="用户" align="center" prop="userId" width="180">
        <template #default="scope">
          <span>{{ userList.find((item) => item.id === scope.row.userId)?.nickname }}</span>
        </template>
      </el-table-column>
      <el-table-column label="提示词" align="center" prop="prompt" width="180" />
      <el-table-column label="思维导图" align="center" prop="generatedContent" min-width="300" />
      <el-table-column label="模型" align="center" prop="model" width="180" />
      <el-table-column label="输入 Token" align="center" prop="inputTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.inputTokens) }}</template>
      </el-table-column>
      <el-table-column label="输出 Token" align="center" prop="outputTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.outputTokens) }}</template>
      </el-table-column>
      <el-table-column label="合计 Token" align="center" prop="totalTokens" width="110">
        <template #default="scope">{{ formatTokenCount(scope.row.totalTokens) }}</template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="错误信息" align="center" prop="errorMessage" />
      <el-table-column label="操作" align="right" width="120" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openPreview(scope.row)"> 预览 </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['ai1:mind-map:delete']"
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

  <!-- 思维导图的预览 -->
  <el-drawer v-model="previewVisible" :with-header="false" size="800px">
    <MindMapRight
      v-if="previewVisible2"
      :content="previewContent"
      :input-tokens="previewRow?.inputTokens"
      :output-tokens="previewRow?.outputTokens"
      :total-tokens="previewRow?.totalTokens"
      :show-usage="true"
    />
  </el-drawer>
</template>
