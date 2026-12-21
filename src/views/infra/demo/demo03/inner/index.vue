<!-- 学生列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type {
  Demo03StudentInnerPageReqVO,
  Demo03StudentInnerRespVO
} from '@/api/infra/demo/demo03/inner'

import {
  deleteDemo03Student,
  deleteDemo03StudentList,
  exportDemo03Student,
  getDemo03StudentPage
} from '@/api/infra/demo/demo03/inner'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'
import { isEmpty } from '@/utils'

import Demo03CourseList from './modules/demo03-course-list.vue'
import Demo03GradeList from './modules/demo03-grade-list.vue'
import Demo03StudentForm from './modules/form.vue'

defineOptions({ name: 'Demo03StudentInner' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<Demo03StudentInnerRespVO[]>([])
const queryParams = reactive<Demo03StudentInnerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  sex: undefined,
  description: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof Demo03StudentForm>>()
const expandRowKeys = ref<string[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  expandRowKeys.value = []
  try {
    const data = await getDemo03StudentPage(queryParams)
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

/** 新增或编辑学生 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除学生 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDemo03Student(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的学生编号 */
function handleRowCheckboxChange(rows: Demo03StudentInnerRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除学生 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDemo03StudentList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 导出学生 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportDemo03Student(queryParams)
    download.excel(data, '学生.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="名字" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名字"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="性别" prop="sex">
        <ElSelect v-model="queryParams.sex" placeholder="请选择性别" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.SYSTEM_USER_SEX)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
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
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['infra:demo03-student:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['infra:demo03-student:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="isEmpty(checkedIds)"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:demo03-student:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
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
      :expand-row-keys="expandRowKeys"
      @selection-change="handleRowCheckboxChange"
    >
      <ElTableColumn type="selection" width="55" />
      <!-- 子表的列表 -->
      <ElTableColumn type="expand">
        <template #default="scope">
          <ElTabs model-value="demo03Course">
            <ElTabPane label="学生课程" name="demo03Course">
              <Demo03CourseList :student-id="scope.row.id" />
            </ElTabPane>
            <ElTabPane label="学生班级" name="demo03Grade">
              <Demo03GradeList :student-id="scope.row.id" />
            </ElTabPane>
          </ElTabs>
        </template>
      </ElTableColumn>
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="名字" align="center" prop="name" />
      <ElTableColumn label="性别" align="center" prop="sex">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="scope.row.sex" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="出生日期"
        align="center"
        prop="birthday"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="简介" align="center" prop="description" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" min-width="120px">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:demo03-student:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:demo03-student:delete']"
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

  <!-- 表单弹窗 -->
  <Demo03StudentForm ref="formRef" @success="handleRefresh" />
</template>
