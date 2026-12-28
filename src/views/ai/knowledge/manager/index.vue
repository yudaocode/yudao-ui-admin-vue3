<!-- 知识库管理列表页：只负责查询和公开、不公开，新增、编辑、删除在「我的知识库」 -->
<script setup lang="ts">
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getKnowledgePage, updateKnowledgePublicStatus } from '@/api/ai/knowledge'

import { KnowledgeForm } from '../components'

defineOptions({ name: 'AiKnowledge' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiKnowledgeRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  publicStatus: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof KnowledgeForm>>() // 查看弹窗

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getKnowledgePage(queryParams)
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

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiKnowledgeRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(
      `确认要将知识库【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`
    )
  } catch {
    return
  }
  await updateKnowledgePublicStatus(row.id!, publicStatus)
  message.success(t('common.operationSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 知识库" url="https://doc.iocoder.cn/ai/knowledge/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="95px"
    >
      <ElFormItem label="知识库名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入知识库名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="是否启用" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择是否启用"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="是否公开" prop="publicStatus">
        <ElSelect
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <ElOption label="已公开" :value="true" />
          <ElOption label="未公开" :value="false" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-220px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="知识库名称" align="center" prop="name" />
      <ElTableColumn label="知识库描述" align="center" prop="description" />
      <ElTableColumn label="向量化模型" align="center" prop="embeddingModel" />
      <ElTableColumn label="是否启用" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="创建者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.ownerName || `用户#${scope.row.userId}` }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="公开状态" align="center" width="100">
        <template #default="scope">
          <ElTag :type="scope.row.publicStatus ? 'success' : 'info'">
            {{ scope.row.publicStatus ? '已公开' : '未公开' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <ElTag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </ElTag>
            <ElTooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <ElTag type="info">+{{ scope.row.agentNames.length - 2 }}</ElTag>
            </ElTooltip>
          </template>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="140" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="formRef?.open('detail', scope.row.id)"
            v-hasPermi="['ai:knowledge:query']"
          >
            查看
          </ElButton>
          <ElButton
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai:knowledge:update']"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 查看：只读展示知识库配置（复用知识库表单） -->
  <KnowledgeForm ref="formRef" />
</template>
