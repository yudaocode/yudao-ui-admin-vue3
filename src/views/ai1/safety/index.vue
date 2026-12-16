<!-- AI 内容安全：敏感词配置的增删改查 -->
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
      <el-form-item label="配置名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入配置名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="分类" prop="category">
        <el-select
          v-model="queryParams.category"
          placeholder="请选择分类"
          clearable
          filterable
          class="!w-240px"
        >
          <el-option v-for="item in categoryList" :key="item" :label="item" :value="item" />
        </el-select>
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
          v-hasPermi="['ai1:sensitive-word-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <!-- TODO @AI：我们项目里，不写这种噢，看看怎么简化掉； -->
    <el-alert
      class="!mb-15px"
      type="info"
      :closable="false"
      show-icon
      title="Agent 开启「敏感词过滤」后选用其中一套配置：用户的提问命中敏感词时，按配置的命中动作处理；模型的回复不做匹配，阻断、替换两种动作通过系统指令约束模型。"
    />
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="配置名称" align="left" prop="name" min-width="200">
        <template #default="scope">
          <div class="truncate">{{ scope.row.name }}</div>
          <div
            v-if="scope.row.description"
            class="truncate text-12px text-[var(--el-text-color-secondary)]"
          >
            {{ scope.row.description }}
          </div>
        </template>
      </el-table-column>
      <el-table-column label="分类" align="center" prop="category" min-width="120">
        <template #default="scope">
          <el-tag type="info">{{ scope.row.category }}</el-tag>
        </template>
      </el-table-column>
      <el-table-column label="词条数" align="center" width="90">
        <template #default="scope">
          {{ scope.row.words?.length ?? 0 }}
        </template>
      </el-table-column>
      <el-table-column label="命中动作" align="center" prop="action" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.AI_SENSITIVE_WORD_ACTION" :value="scope.row.action" />
        </template>
      </el-table-column>
      <el-table-column label="替换文本" align="center" prop="replacement" min-width="120">
        <template #default="scope">
          {{ scope.row.action === AiSensitiveWordActionEnum.REPLACE ? scope.row.replacement : '-' }}
        </template>
      </el-table-column>
      <el-table-column label="状态" align="center" prop="status" width="90">
        <template #default="scope">
          <el-switch
            v-model="scope.row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :inactive-value="CommonStatusEnum.DISABLE"
            :disabled="!checkPermi(['ai1:sensitive-word-config:update'])"
            @change="handleStatusChange(scope.row)"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="更新时间"
        align="center"
        prop="updateTime"
        :formatter="dateFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" width="130" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="openForm('update', scope.row.id)"
            v-hasPermi="['ai1:sensitive-word-config:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['ai1:sensitive-word-config:delete']"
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
  <SensitiveWordConfigForm ref="formRef" :category-list="categoryList" @success="handleSuccess" />
</template>

<script setup lang="ts">
import { getIntDictOptions, DICT_TYPE } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import { CommonStatusEnum } from '@/utils/constants'
import { SensitiveWordConfigApi, SensitiveWordConfig } from '@/api/ai1/safety'
import { AiSensitiveWordActionEnum } from '@/views/ai1/utils/constants'
import SensitiveWordConfigForm from './SensitiveWordConfigForm.vue'

/** AI 内容安全：管理员维护敏感词配置，Agent 开启敏感词过滤后选用 */
defineOptions({ name: 'AiSafety' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化

const loading = ref(true) // 列表的加载中
const list = ref<SensitiveWordConfig[]>([]) // 列表的数据
const total = ref(0) // 列表的总页数
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  name: undefined as string | undefined,
  category: undefined as string | undefined,
  status: undefined as number | undefined
})
const queryFormRef = ref() // 搜索的表单
const categoryList = ref<string[]>([]) // 全部分类：筛选、表单选择使用

/** 查询列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await SensitiveWordConfigApi.getSensitiveWordConfigPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 查询全部分类 */
const getCategoryList = async () => {
  categoryList.value = await SensitiveWordConfigApi.getSensitiveWordConfigCategoryList()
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

/** 保存成功：刷新列表与分类 */
const handleSuccess = () => {
  getList()
  getCategoryList()
}

/** 开启、停用：停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤 */
const handleStatusChange = async (row: SensitiveWordConfig) => {
  const enable = row.status === CommonStatusEnum.ENABLE
  try {
    await message.confirm(
      enable
        ? `确认要开启敏感词配置【${row.name}】吗？`
        : `确认要停用敏感词配置【${row.name}】吗？停用后 Agent 下拉不再显示，已选用的 Agent 不再过滤，重新开启即恢复。`
    )
    await SensitiveWordConfigApi.updateSensitiveWordConfigStatus(row.id!, row.status)
    message.success(t('common.updateSuccess'))
    await getList()
  } catch {
    // 取消或失败后，恢复开关
    row.status = enable ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
  }
}

/** 删除按钮操作：仍被 Agent 选用时由后端拒绝 */
// TODO @AI：参考 agents md 对齐下代码风格；
const handleDelete = async (row: SensitiveWordConfig) => {
  try {
    await message.delConfirm()
    await SensitiveWordConfigApi.deleteSensitiveWordConfig(row.id!)
    message.success(t('common.delSuccess'))
    handleSuccess()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
  // TODO @AI：category 还是基于数字数据字典把；
  getCategoryList()
})
</script>
