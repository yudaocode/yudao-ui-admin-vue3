<!-- 部门树表页 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { DeptListReqVO, DeptRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'

import { deleteDept, deleteDeptList, getDeptList } from '@/api/system/dept'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { eachTree, handleTree } from '@/utils/tree'

import DeptForm from './modules/form.vue'

defineOptions({ name: 'SystemDept' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<DeptRespVO[]>([])
const queryParams = reactive<DeptListReqVO>({
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const tableRef = ref<TableInstance>()
const isExpandAll = ref(true) // 是否展开，默认全部展开
const checkedIds = ref<number[]>([])
const userList = ref<UserSimpleRespVO[]>([]) // 负责人名称映射
const formRef = ref<InstanceType<typeof DeptForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDeptList(queryParams)
    list.value = handleTree(data)
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
async function handleQuery() {
  await handleRefresh()
}

/** 重置搜索条件 */
async function handleReset() {
  queryFormRef.value?.resetFields()
  await handleQuery()
}

/** 新增或编辑部门 */
function handleForm(id?: number, parentId?: number) {
  return formRef.value?.open(id, parentId)
}

/** 删除部门 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDept(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的部门编号 */
function handleRowCheckboxChange(rows: DeptRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除部门 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDeptList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 展开或折叠全部部门 */
function handleToggleExpandAll() {
  isExpandAll.value = !isExpandAll.value
  // 逐个切换父部门，不重建表格，保留已勾选的行
  eachTree(list.value, (row: DeptRespVO) => {
    if (!row.children?.length) {
      return
    }
    tableRef.value?.toggleRowExpansion(row, isExpandAll.value)
  })
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载负责人列表
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      class="-mb-15px"
      :model="queryParams"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="部门名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入部门名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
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
        <ElButton @click="handleQuery">
          <Icon icon="ep:search" class="mr-5px" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon icon="ep:refresh" class="mr-5px" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['system:dept:create']" type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
        <ElButton type="danger" plain @click="handleToggleExpandAll">
          <Icon icon="ep:sort" class="mr-5px" />
          展开/折叠
        </ElButton>
        <ElButton
          v-hasPermi="['system:dept:delete']"
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
        >
          <Icon icon="ep:delete" class="mr-5px" />
          批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable
      ref="tableRef"
      v-loading="loading"
      :data="list"
      row-key="id"
      :default-expand-all="isExpandAll"
      @selection-change="handleRowCheckboxChange"
    >
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn prop="name" label="部门名称" />
      <ElTableColumn prop="leaderUserId" label="负责人">
        <template #default="scope">
          {{ userList.find((user) => user.id === scope.row.leaderUserId)?.nickname }}
        </template>
      </ElTableColumn>
      <ElTableColumn prop="sort" label="显示顺序" />
      <ElTableColumn prop="status" label="部门状态">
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
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            v-hasPermi="['system:dept:create']"
            link
            type="primary"
            @click="handleForm(undefined, scope.row.id)"
          >
            新增下级
          </ElButton>
          <ElButton
            v-hasPermi="['system:dept:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['system:dept:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DeptForm ref="formRef" @success="handleRefresh" />
</template>
