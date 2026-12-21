<!-- 我的工具列表页：新增、编辑（同一弹窗内试运行）和删除；公开工具在「工具市场」浏览 -->
<script setup lang="ts">
import type { AiToolRespVO } from '@/api/ai/tool'
import type { FormInstance } from 'element-plus'

import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { DICT_TYPE, AiScriptTypeEnum } from '@/utils/constants'
import { deleteToolMy, getToolMyPage } from '@/api/ai/tool'

import ToolForm from './modules/form.vue'

defineOptions({ name: 'AiToolMy' })

const message = useMessage()
const { t } = useI18n()
const router = useRouter()

const loading = ref(true)
const list = ref<AiToolRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getToolMyPage(queryParams)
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

const formRef = ref<InstanceType<typeof ToolForm>>()
/** 新增或编辑工具 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除工具 */
async function handleDelete(row: AiToolRespVO) {
  try {
    await message.delConfirm(`是否确认删除工具【${row.name}】？`)
  } catch {
    return
  }
  await deleteToolMy(row.id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 打开工具市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  router.push({ name: 'AiToolMarket' })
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
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['ai:tool:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton @click="openMarket"> <Icon icon="ep:shop" class="mr-5px" /> 工具市场 </ElButton>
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
      <ElTableColumn label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="描述" align="center" prop="description" min-width="180" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="120px" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai:tool:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai:tool:delete']"
          >
            删除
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

  <!-- 表单弹窗：添加/修改 -->
  <ToolForm ref="formRef" @success="handleRefresh" />
</template>
