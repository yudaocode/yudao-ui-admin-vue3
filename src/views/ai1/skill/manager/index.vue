<!-- 技能管理列表页：只负责查询和公开、不公开，新增、导入、编辑、删除在「Skills 配置」 -->
<script setup lang="ts">
import type { AiSkillRespVO } from '@/api/ai1/skill'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getSkillPage, updateSkillPublicStatus } from '@/api/ai1/skill'

defineOptions({ name: 'AiSkill' })

const message = useMessage()
const { push } = useRouter()

const loading = ref(true)
const list = ref<AiSkillRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  publicStatus: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSkillPage(queryParams)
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

/** 预览：只读查看技能文件，审核权限可查看他人私有技能 */
function handlePreview(row: AiSkillRespVO) {
  push({
    name: 'AiSkillFile',
    params: { skillId: row.id },
    query: { from: 'manager', readonly: 'true' }
  })
}

/** 公开 / 不公开 */
async function handlePublicStatus(row: AiSkillRespVO) {
  const publicStatus = !row.publicStatus
  try {
    await message.confirm(
      `确认要将技能【${row.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？`
    )
    await updateSkillPublicStatus(row.id!, publicStatus)
    message.success('操作成功')
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="AI 手册" url="https://doc.iocoder.cn/ai/build/" />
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
      <el-form-item label="是否公开" prop="publicStatus">
        <el-select
          v-model="queryParams.publicStatus"
          placeholder="请选择是否公开"
          clearable
          class="!w-240px"
        >
          <el-option label="已公开" :value="true" />
          <el-option label="未公开" :value="false" />
        </el-select>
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
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="技能名称" align="center" prop="name" min-width="150" />
      <el-table-column label="技能简介" align="center" prop="description" min-width="240" />
      <el-table-column label="版本" align="center" prop="version" width="90" />
      <el-table-column label="文件数" align="center" prop="fileCount" width="80" />
      <el-table-column label="所有者" align="center" width="110">
        <template #default="scope">
          {{ scope.row.userId ? `用户#${scope.row.userId}` : '' }}
        </template>
      </el-table-column>
      <el-table-column label="公开状态" align="center" width="100">
        <template #default="scope">
          <el-tag :type="scope.row.publicStatus ? 'success' : 'info'">
            {{ scope.row.publicStatus ? '已公开' : '未公开' }}
          </el-tag>
        </template>
      </el-table-column>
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
      <el-table-column label="操作" align="right" width="130" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handlePreview(scope.row)"
            v-hasPermi="['ai1:skill:publish']"
          >
            预览
          </el-button>
          <el-button
            link
            :type="scope.row.publicStatus ? 'warning' : 'success'"
            @click="handlePublicStatus(scope.row)"
            v-hasPermi="['ai1:skill:publish']"
          >
            {{ scope.row.publicStatus ? '不公开' : '公开' }}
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
</template>
