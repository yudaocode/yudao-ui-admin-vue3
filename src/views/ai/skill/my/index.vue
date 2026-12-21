<!-- 我的技能列表页：新增、导入（ZIP、Git）和维护，公开技能在「Skills 市场」浏览 -->
<script setup lang="ts">
import type { AiSkillRespVO } from '@/api/ai/skill'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteSkillMy, getSkillMyPage } from '@/api/ai/skill'

import SkillForm from './modules/form.vue'
import SkillImportForm from './modules/import-form.vue'

defineOptions({ name: 'AiSkillConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<AiSkillRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSkillMyPage(queryParams)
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

const formRef = ref<InstanceType<typeof SkillForm>>()
/** 添加/修改操作 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

const importFormRef = ref<InstanceType<typeof SkillImportForm>>()
/** 导入：上传 ZIP 或从 Git 拉取，一次导入一个技能；导入后默认私有 */
function openImport() {
  importFormRef.value?.open()
}

const { push } = useRouter()
/** 打开文件管理：能否修改以后端校验为准 */
function openFile(row: AiSkillRespVO) {
  push({ name: 'AiSkillFile', params: { skillId: row.id }, query: { from: 'config' } })
}

/** 删除按钮操作 */
async function handleDelete(row: AiSkillRespVO) {
  const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
  try {
    await message.delConfirm(`${agentTip}删除技能将同时删除其全部文件，是否确认删除？`)
  } catch {
    return
  }
  await deleteSkillMy(row.id!)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 打开 Skills 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
function openMarket() {
  push({ name: 'AiSkillMarket' })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="技能名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入技能名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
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
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['ai:skill:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton @click="openMarket">
          <Icon icon="ep:shop" class="mr-5px" /> Skills 市场
        </ElButton>
        <ElButton type="success" plain @click="openImport" v-hasPermi="['ai:skill:create']">
          <Icon icon="ep:upload" class="mr-5px" /> 导入
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" width="80" />
      <ElTableColumn label="技能名称" align="center" prop="name" min-width="150" />
      <ElTableColumn label="技能简介" align="center" prop="description" min-width="240" />
      <ElTableColumn label="版本" align="center" prop="version" width="90" />
      <ElTableColumn label="文件数" align="center" prop="fileCount" width="80" />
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
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="right" width="220px" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="openFile(scope.row)">文件管理</ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['ai:skill:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai:skill:delete']"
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
  <SkillForm ref="formRef" @success="handleRefresh" />

  <!-- 导入弹窗：上传 ZIP、从 Git 拉取 -->
  <SkillImportForm ref="importFormRef" @success="handleRefresh" />
</template>
