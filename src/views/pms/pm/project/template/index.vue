<!-- 项目模板列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  PmsProjectTemplatePageReqVO,
  PmsProjectTemplateRespVO
} from '@/api/pms/pm/project/template'

import { deleteProjectTemplate, getProjectTemplatePage } from '@/api/pms/pm/project/template'
import { DICT_TYPE, PmsProjectType } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { formatProjectType, getWorkItemTypeName } from '@/views/pms/pm/utils/format'

import ProjectTemplateForm from './modules/form.vue'

defineOptions({ name: 'PmsProjectTemplate' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<PmsProjectTemplateRespVO[]>([])
const queryParams = reactive<PmsProjectTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  projectType: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ProjectTemplateForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProjectTemplatePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑项目模板 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除项目模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteProjectTemplate(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【PMS】项目模板" url="https://doc.iocoder.cn/pms/pm/project/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="模板名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入模板名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="项目类型" prop="projectType">
        <el-select
          v-model="queryParams.projectType"
          class="!w-240px"
          clearable
          placeholder="请选择项目类型"
        >
          <el-option label="通用项目" :value="PmsProjectType.GENERAL" />
          <el-option label="敏捷开发项目" :value="PmsProjectType.AGILE" />
        </el-select>
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" />搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" />重置</el-button>
        <el-button
          v-hasPermi="['pms:pm:project-template:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon icon="ep:plus" />新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column align="center" label="模板名称" min-width="180" prop="name" />
      <el-table-column align="center" label="项目类型" prop="projectType" width="140">
        <template #default="scope">{{ formatProjectType(scope.row.projectType) }}</template>
      </el-table-column>
      <el-table-column align="center" label="事项类型" min-width="180">
        <template #default="scope">
          <el-tag v-for="type in scope.row.itemTypes" :key="type" class="mr-4px" effect="plain">
            {{ getWorkItemTypeName(type) }}
          </el-tag>
        </template>
      </el-table-column>
      <el-table-column align="center" label="状态数" width="90">
        <template #default="scope">{{ scope.row.statuses.length }}</template>
      </el-table-column>
      <el-table-column align="center" label="看板列数" width="100">
        <template #default="scope">{{ scope.row.boards.length }}</template>
      </el-table-column>
      <el-table-column align="center" label="状态" prop="status" width="90">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column align="center" label="排序" prop="sort" width="80" />
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <el-table-column align="center" fixed="right" label="操作" width="140">
        <template #default="scope">
          <el-button
            v-hasPermi="['pms:pm:project-template:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-hasPermi="['pms:pm:project-template:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ProjectTemplateForm ref="formRef" @success="handleRefresh" />
</template>
