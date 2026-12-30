<!-- 题库管理页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ExamBankPageReqVO, ExamBankRespVO } from '@/api/exam/bank'

import { deleteBank, exportBank, getBankPage } from '@/api/exam/bank'
import { DICT_TYPE, ExamBankPracticeEnabledOptions, ExamCategoryTypeEnum } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { checkPermi } from '@/utils/permission'
import { ExamCategoryTree } from '@/views/exam/category/components'
import { DeptSelect } from '@/views/system/dept/components'

import BankForm from './modules/form.vue'

defineOptions({ name: 'ExamBank' })

const router = useRouter()
const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<ExamBankRespVO[]>([])
const queryParams = reactive<ExamBankPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  categoryId: undefined,
  deptId: undefined,
  practiceEnabled: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const categoryTreeRef = ref<InstanceType<typeof ExamCategoryTree>>()
const exportLoading = ref(false)
const formRef = ref<InstanceType<typeof BankForm>>()

/** 查询列表 */
async function getList() {
  loading.value = true
  try {
    const data = await getBankPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  queryParams.pageNo = 1
  await getList()
}

/** 重置搜索条件，同时清空左侧分类的选中状态 */
async function resetQuery() {
  queryFormRef.value?.resetFields()
  queryParams.categoryId = undefined
  categoryTreeRef.value?.reset()
  await handleQuery()
}

/** 按分类筛选 */
async function handleCategoryChange(categoryId?: number) {
  queryParams.categoryId = categoryId
  await handleQuery()
}

/** 新增或编辑题库 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 查看题库下的试题 */
function handleQuestion(id: number) {
  return router.push({ name: 'ExamQuestion', query: { bankId: id } })
}

/** 查看题库下的参考资料 */
function handleDocument(id: number) {
  return router.push({ name: 'ExamDocument', query: { bankId: id } })
}

/** 删除题库 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteBank(id)
  message.success('删除成功')
  // 刷新列表
  await getList()
}

/** 导出题库 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportBank(queryParams)
    download.excel(data, '题库列表.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(getList)
</script>

<template>
  <ElRow :gutter="16">
    <!-- 左侧分类 -->
    <ElCol :span="5" :xs="24">
      <ContentWrap>
        <ExamCategoryTree
          ref="categoryTreeRef"
          :type="ExamCategoryTypeEnum.BANK"
          @change="handleCategoryChange"
        />
      </ContentWrap>
    </ElCol>
    <ElCol :span="19" :xs="24">
      <!-- 搜索 -->
      <ContentWrap>
        <ElForm
          ref="queryFormRef"
          class="-mb-15px"
          :model="queryParams"
          :inline="true"
          label-width="68px"
        >
          <ElFormItem label="题库名称" prop="name">
            <ElInput
              v-model="queryParams.name"
              placeholder="请输入题库名称"
              clearable
              class="!w-240px"
              @keyup.enter="handleQuery"
            />
          </ElFormItem>
          <ElFormItem label="归属部门" prop="deptId">
            <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
          </ElFormItem>
          <ElFormItem label="开放刷题" prop="practiceEnabled">
            <ElSelect
              v-model="queryParams.practiceEnabled"
              placeholder="请选择是否开放刷题"
              clearable
              class="!w-240px"
            >
              <ElOption
                v-for="item in ExamBankPracticeEnabledOptions"
                :key="String(item.value)"
                :label="item.label"
                :value="item.value"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="状态" prop="status">
            <ElSelect
              v-model="queryParams.status"
              placeholder="请选择状态"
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
          <ElFormItem>
            <ElButton @click="handleQuery">
              <Icon icon="ep:search" class="mr-5px" />
              搜索
            </ElButton>
            <ElButton @click="resetQuery">
              <Icon icon="ep:refresh" class="mr-5px" />
              重置
            </ElButton>
            <ElButton v-hasPermi="['exam:bank:create']" type="primary" plain @click="handleForm()">
              <Icon icon="ep:plus" class="mr-5px" />
              新增
            </ElButton>
            <ElButton
              v-hasPermi="['exam:bank:export']"
              type="success"
              plain
              :loading="exportLoading"
              @click="handleExport"
            >
              <Icon icon="ep:download" class="mr-5px" />
              导出
            </ElButton>
          </ElFormItem>
        </ElForm>
      </ContentWrap>

      <!-- 列表 -->
      <ContentWrap>
        <ElTable v-loading="loading" :data="list">
          <ElTableColumn label="题库名称" prop="name" min-width="180" show-overflow-tooltip />
          <ElTableColumn
            label="分类"
            align="center"
            prop="categoryName"
            min-width="120"
            show-overflow-tooltip
          />
          <ElTableColumn label="归属部门" align="center" prop="deptName" min-width="100" />
          <ElTableColumn label="试题数" align="center" width="90">
            <template #default="scope">
              <ElButton
                v-if="checkPermi(['exam:question:query'])"
                link
                type="primary"
                @click="handleQuestion(scope.row.id)"
              >
                {{ scope.row.questionCount }}
              </ElButton>
              <span v-else>{{ scope.row.questionCount }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="资料数" align="center" width="90">
            <template #default="scope">
              <ElButton
                v-if="checkPermi(['exam:bank-document:query'])"
                link
                type="primary"
                @click="handleDocument(scope.row.id)"
              >
                {{ scope.row.documentCount }}
              </ElButton>
              <span v-else>{{ scope.row.documentCount }}</span>
            </template>
          </ElTableColumn>
          <ElTableColumn label="开放刷题" align="center" width="140">
            <template #default="scope">
              <ElTag v-if="!scope.row.practiceEnabled" type="info">未开放</ElTag>
              <div
                v-else-if="scope.row.practiceDeptIds?.length || scope.row.practiceUserIds?.length"
                class="flex flex-col items-center gap-4px"
              >
                <ElTag v-if="scope.row.practiceDeptIds?.length" type="warning">
                  指定部门（{{ scope.row.practiceDeptIds.length }}）
                </ElTag>
                <ElTag v-if="scope.row.practiceUserIds?.length" type="warning">
                  指定人员（{{ scope.row.practiceUserIds.length }}）
                </ElTag>
              </div>
              <ElTag v-else type="success">全员</ElTag>
            </template>
          </ElTableColumn>
          <ElTableColumn label="状态" align="center" width="90">
            <template #default="scope">
              <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
            </template>
          </ElTableColumn>
          <ElTableColumn
            label="创建时间"
            align="center"
            prop="createTime"
            width="180"
            :formatter="dateTimeColumnFormatter"
          />
          <ElTableColumn label="操作" align="center" width="130" fixed="right">
            <template #default="scope">
              <ElButton
                v-hasPermi="['exam:bank:update']"
                link
                type="primary"
                @click="handleForm(scope.row.id)"
              >
                编辑
              </ElButton>
              <ElButton
                v-hasPermi="['exam:bank:delete']"
                link
                type="danger"
                @click="handleDelete(scope.row.id)"
              >
                删除
              </ElButton>
            </template>
          </ElTableColumn>
        </ElTable>
        <!-- 分页 -->
        <Pagination
          v-model:page="queryParams.pageNo"
          v-model:limit="queryParams.pageSize"
          :total="total"
          @pagination="getList"
        />
      </ContentWrap>
    </ElCol>
  </ElRow>

  <!-- 表单弹窗 -->
  <BankForm ref="formRef" @success="getList" />
</template>
