<!-- 我的技能列表页：新增、ZIP 导入和维护，公开技能在「Skills 市场」浏览 -->
<script setup lang="ts">
import type { AiSkillRespVO } from '@/api/ai1/skill'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteSkillMy, getSkillMyPage, importSkillMy } from '@/api/ai1/skill'

import SkillForm from './modules/form.vue'
import type { FormInstance } from 'element-plus'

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
const importInputRef = ref<HTMLInputElement>()
const importing = ref(false)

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
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** ZIP 导入：单个 ZIP 对应一个技能，根级必须有 SKILL.md；导入后默认私有 */
function triggerImport() {
  importInputRef.value?.click()
}

async function handleImportChange(event: Event) {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = '' // 允许重复选择同一个文件
  if (!file) {
    return
  }
  if (!file.name.toLowerCase().endsWith('.zip')) {
    message.warning('请选择 .zip 文件')
    return
  }
  importing.value = true
  try {
    await importSkillMy(file)
    message.success('导入成功')
    await handleRefresh()
  } finally {
    importing.value = false
  }
}

const { push } = useRouter()
/** 打开文件管理：能否修改以后端校验为准 */
function openFile(row: AiSkillRespVO) {
  push({ name: 'AiSkillFile', params: { skillId: row.id }, query: { from: 'config' } })
}

/** 删除按钮操作 */
async function handleDelete(row: AiSkillRespVO) {
  try {
    const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
    await message.delConfirm(`${agentTip}删除技能将同时删除其全部文件，是否确认删除？`)
    await deleteSkillMy(row.id!)
    message.success(t('common.delSuccess'))
    await handleRefresh()
  } catch {}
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
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['ai1:skill:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button @click="openMarket">
          <Icon icon="ep:shop" class="mr-5px" /> Skills 市场
        </el-button>
        <el-button
          type="success"
          plain
          :loading="importing"
          @click="triggerImport"
          v-hasPermi="['ai1:skill:create']"
        >
          <Icon icon="ep:upload" class="mr-5px" /> ZIP 导入
        </el-button>
        <input
          ref="importInputRef"
          type="file"
          accept=".zip,application/zip"
          class="hidden"
          @change="handleImportChange"
        />
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="技能名称" align="center" prop="name" min-width="150" />
      <el-table-column label="技能简介" align="center" prop="description" min-width="240" />
      <el-table-column label="版本" align="center" prop="version" width="90" />
      <el-table-column label="文件数" align="center" prop="fileCount" width="80" />
      <el-table-column label="引用 Agent" align="center" min-width="180">
        <template #default="scope">
          <template v-if="scope.row.agentNames?.length">
            <el-tag
              v-for="name in scope.row.agentNames.slice(0, 2)"
              :key="name"
              type="info"
              class="mr-4px"
            >
              {{ name }}
            </el-tag>
            <el-tooltip
              v-if="scope.row.agentNames.length > 2"
              :content="scope.row.agentNames.join('、')"
              placement="top"
            >
              <el-tag type="info">+{{ scope.row.agentNames.length - 2 }}</el-tag>
            </el-tooltip>
          </template>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="220px" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openFile(scope.row)">文件管理</el-button>
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['ai1:skill:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai1:skill:delete']"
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

  <!-- 表单弹窗：添加/修改 -->
  <SkillForm ref="formRef" @success="handleRefresh" />
</template>
