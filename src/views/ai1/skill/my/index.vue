<template>
  <doc-alert title="Skills 技能" url="https://doc.iocoder.cn/ai/skill/" />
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
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="openForm('create')"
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
          <span v-else>-</span>
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="right" width="220px" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="openFile(scope.row)">文件管理</el-button>
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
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
      @pagination="getList"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <SkillForm ref="formRef" @success="getList" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import type { AiSkillRespVO } from '@/api/ai1/skill'
import { deleteSkillMy, getSkillMyPage, importSkillMy } from '@/api/ai1/skill'
import SkillForm from '../modules/form.vue'

/** Skills 配置：我的 AI 技能的新增、ZIP 导入、维护；公开技能在独立的「Skills 市场」浏览 */
defineOptions({ name: 'AiSkillConfig' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<AiSkillRespVO[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getSkillMyPage(queryParams)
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

/** 添加/修改操作 */
const formRef = ref()
const openForm = (type: string, id?: number) => {
  formRef.value.open(type, id)
}

/** ZIP 导入：单个 ZIP 对应一个技能，根级必须有 SKILL.md；导入后默认私有 */
const importInputRef = ref<HTMLInputElement>()
const importing = ref(false)
const triggerImport = () => {
  importInputRef.value?.click()
}
const handleImportChange = async (event: Event) => {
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
    await getList()
  } finally {
    importing.value = false
  }
}

/** 打开文件管理：能否修改以后端校验为准 */
const { push } = useRouter() // 路由
const openFile = (row: AiSkillRespVO) => {
  push({ name: 'AiSkillFile', params: { skillId: row.id }, query: { from: 'config' } })
}

/** 删除按钮操作 */
const handleDelete = async (row: AiSkillRespVO) => {
  try {
    const agentTip = row.agentNames?.length ? `被 Agent【${row.agentNames.join('、')}】引用，` : ''
    await message.delConfirm(`${agentTip}删除技能将同时删除其全部文件，是否确认删除？`)
    await deleteSkillMy(row.id!)
    message.success(t('common.delSuccess'))
    await getList()
  } catch {}
}

/** 打开 Skills 市场：独立隐藏路由，经浏览器后退或侧边菜单返回 */
const openMarket = () => {
  push({ name: 'AiSkillMarket' })
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
