<!-- 控制台工具管理：只保留查询与公开、不公开；新建、编辑、试运行由用户在「工具配置」完成 -->
<script setup lang="ts">
import type { AiToolRespVO } from '@/api/ai/tool'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, AiScriptTypeEnum } from '@/utils/constants'
import { getTool, getToolPage, updateToolPublicStatus } from '@/api/ai/tool'

import { ToolPreview } from '../components'

defineOptions({ name: 'AiToolManager' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiToolRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined,
  status: undefined,
  publicStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getToolPage(queryParams)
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

const previewRef = ref<InstanceType<typeof ToolPreview>>()
/** 预览：只读查看，含脚本代码，便于公开前审核 */
async function openPreview(row: AiToolRespVO) {
  previewRef.value?.open(await getTool(row.id))
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiToolRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(
      `确认要将工具【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`
    )
  } catch {
    return
  }
  await updateToolPublicStatus(row.id, publicStatus)
  message.success(t('common.operationSuccess'))
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Agent 自定义工具" url="https://doc.iocoder.cn/ai/tool/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="82px"
    >
      <ElFormItem label="工具名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入工具名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="脚本类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择脚本类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.AI_SCRIPT_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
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
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="工具名称" align="center" prop="name" min-width="140" />
      <ElTableColumn label="工具标识" align="center" prop="code" min-width="150" />
      <ElTableColumn label="脚本类型" align="center" prop="type" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="scope.row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="实现" align="center" min-width="160">
        <template #default="scope">
          <template v-if="scope.row.type === AiScriptTypeEnum.BEAN">
            {{ scope.row.beanName }}
          </template>
          <template v-else>脚本代码</template>
        </template>
      </ElTableColumn>
      <ElTableColumn label="调用前确认" align="center" width="100">
        <template #default="scope">
          <ElTag :type="scope.row.needConfirm ? 'warning' : 'info'">
            {{ scope.row.needConfirm ? '需确认' : '直接调用' }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="版本" align="center" prop="version" width="90" />
      <ElTableColumn label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="创建者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.userId ? `用户#${scope.row.userId}` : '-' }}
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
      <ElTableColumn label="操作" align="right" width="130" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openPreview(scope.row)"
            v-hasPermi="['ai:tool:query']"
          >
            预览
          </ElButton>
          <ElButton
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai:tool:public']"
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

  <!-- 只读预览弹窗：含脚本代码，不触发试运行 -->
  <ToolPreview ref="previewRef" />
</template>
