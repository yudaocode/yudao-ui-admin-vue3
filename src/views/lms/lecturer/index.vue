<!-- 讲师列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { LmsLecturerPageReqVO, LmsLecturerRespVO } from '@/api/lms/lecturer'

import { deleteLecturer, getLecturerPage, updateLecturerStatus } from '@/api/lms/lecturer'
import { CommonStatusEnum, DICT_TYPE, LmsLecturerTypeOptions } from '@/utils/constants'
import { dateTimeColumnFormatter } from '@/utils/date'
import { getIntDictOptions } from '@/utils/dict'
import { checkPermi } from '@/utils/permission'

import LecturerForm from './modules/form.vue'

defineOptions({ name: 'LmsLecturer' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<LmsLecturerRespVO[]>([])
const queryParams = reactive<LmsLecturerPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  external: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof LecturerForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getLecturerPage(queryParams)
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

/** 新增或编辑讲师 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除讲师 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteLecturer(id)
  message.success('删除成功')
  await handleRefresh()
}

/** 更新讲师状态 */
async function handleStatusChange(row: LmsLecturerRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm(`确认要${text}讲师“${row.name}”吗？`)
    // 发起更新状态
    await updateLecturerStatus({ id: row.id, status: row.status })
  } catch {
    // 取消或失败时恢复开关状态
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  message.success(`${text}成功`)
  await handleRefresh()
}

/** 讲师类型的显示文本 */
function getLecturerTypeLabel(row: LmsLecturerRespVO) {
  return LmsLecturerTypeOptions.find((item) => item.value === !row.userId)?.label ?? ''
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap data-testid="lms-lecturer-search">
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="讲师姓名" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入讲师姓名"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="讲师类型" prop="external">
        <ElSelect
          v-model="queryParams.external"
          class="!w-240px"
          clearable
          placeholder="请选择讲师类型"
        >
          <ElOption
            v-for="item in LmsLecturerTypeOptions"
            :key="item.label"
            :label="item.label"
            :value="item.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" class="!w-240px" clearable placeholder="请选择状态">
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
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['lms:lecturer:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap data-testid="lms-lecturer-table">
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="讲师" min-width="130">
        <template #default="{ row }">
          <div class="flex items-center gap-8px">
            <ElAvatar :size="32" :src="row.avatar">{{ row.name?.slice(0, 1) }}</ElAvatar>
            <span>{{ row.name }}</span>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="类型" width="100">
        <template #default="{ row }">
          <ElTag :type="row.userId ? 'primary' : 'warning'">
            {{ getLecturerTypeLabel(row) }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="关联账号" min-width="96" prop="userNickname" />
      <ElTableColumn align="center" label="职位或头衔" min-width="110" prop="position" />
      <ElTableColumn align="center" label="联系电话" prop="mobile" width="120" />
      <ElTableColumn align="center" label="关联课程数" prop="courseCount" width="95" />
      <ElTableColumn align="center" label="显示顺序" prop="sort" width="80" />
      <ElTableColumn align="center" label="状态" width="76">
        <template #default="{ row }">
          <ElSwitch
            v-model="row.status"
            :active-value="CommonStatusEnum.ENABLE"
            :disabled="!checkPermi(['lms:lecturer:update'])"
            :inactive-value="CommonStatusEnum.DISABLE"
            @change="handleStatusChange(row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="165"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="120">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['lms:lecturer:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['lms:lecturer:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <LecturerForm ref="formRef" @success="handleRefresh" />
</template>
