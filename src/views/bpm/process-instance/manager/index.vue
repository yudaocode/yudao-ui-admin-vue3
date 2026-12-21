<!-- 流程实例管理列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmCategoryRespVO } from '@/api/bpm/category'
import type {
  BpmProcessInstancePageReqVO,
  BpmProcessInstanceRespVO
} from '@/api/bpm/process-instance'
import type { UserSimpleRespVO } from '@/api/system/user'

import { ElMessageBox } from 'element-plus'

import { getSimpleCategoryList } from '@/api/bpm/category'
import {
  cancelProcessInstanceByAdmin,
  getProcessInstanceManagerPage
} from '@/api/bpm/process-instance'
import { getSimpleUserList } from '@/api/system/user'
import { DICT_TYPE, BpmProcessInstanceStatus } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, durationColumnFormatter } from '@/utils/date'

// 它和【我的流程】的差异是，该菜单可以看全部的流程实例
defineOptions({ name: 'BpmProcessInstanceManager' })

const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmProcessInstanceRespVO[]>([])
const queryParams = reactive<BpmProcessInstancePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  startUserId: undefined,
  name: '',
  processDefinitionKey: undefined,
  category: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const categoryList = ref<BpmCategoryRespVO[]>([])
const userList = ref<UserSimpleRespVO[]>([])

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProcessInstanceManagerPage(queryParams)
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

/** 查看流程实例详情 */
function handleDetail(row: BpmProcessInstanceRespVO) {
  router.push({
    name: 'BpmProcessInstanceDetail',
    query: {
      id: row.id
    }
  })
}

/** 取消流程实例 */
async function handleCancel(row: BpmProcessInstanceRespVO) {
  // 输入取消原因
  const { value } = await ElMessageBox.prompt('请输入取消原因', '取消流程', {
    confirmButtonText: t('common.ok'),
    cancelButtonText: t('common.cancel'),
    inputPattern: /^[\s\S]*.*\S[\s\S]*$/, // 判断非空，且非空格
    inputErrorMessage: '取消原因不能为空'
  })
  // 发起取消
  await cancelProcessInstanceByAdmin(row.id, value)
  message.success('取消成功')
  // 刷新列表
  await handleRefresh()
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  categoryList.value = await getSimpleCategoryList()
  userList.value = await getSimpleUserList()
})
</script>

<template>
  <DocAlert title="工作流手册" url="https://doc.iocoder.cn/bpm/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="发起人" prop="startUserId">
        <ElSelect v-model="queryParams.startUserId" placeholder="请选择发起人" class="!w-240px">
          <ElOption
            v-for="user in userList"
            :key="user.id"
            :label="user.nickname"
            :value="user.id"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="流程名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入流程名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="所属流程" prop="processDefinitionKey">
        <ElInput
          v-model="queryParams.processDefinitionKey"
          placeholder="请输入流程定义的标识"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="流程分类" prop="category">
        <ElSelect
          v-model="queryParams.category"
          placeholder="请选择流程分类"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="category in categoryList"
            :key="category.code"
            :label="category.name"
            :value="category.code"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="流程状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择流程状态"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="发起时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="流程名称" align="center" prop="name" min-width="200px" fixed="left" />
      <ElTableColumn
        label="流程分类"
        align="center"
        prop="categoryName"
        min-width="100"
        fixed="left"
      />
      <ElTableColumn label="流程发起人" align="center" prop="startUser.nickname" width="120" />
      <ElTableColumn label="发起部门" align="center" prop="startUser.deptName" width="120" />
      <ElTableColumn label="流程状态" prop="status" width="120">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="发起时间"
        align="center"
        prop="startTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="结束时间"
        align="center"
        prop="endTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        align="center"
        label="耗时"
        prop="durationInMillis"
        width="169"
        :formatter="durationColumnFormatter"
      />
      <ElTableColumn label="当前审批任务" align="center" prop="tasks" min-width="120px">
        <template #default="scope">
          <ElButton type="primary" v-for="task in scope.row.tasks" :key="task.id" link>
            <span>{{ task.name }}</span>
          </ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="流程编号" align="center" prop="id" min-width="320px" />
      <ElTableColumn label="操作" align="center" fixed="right" width="180">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            v-hasPermi="['bpm:process-instance:query']"
            @click="handleDetail(scope.row)"
          >
            详情
          </ElButton>
          <ElButton
            link
            type="primary"
            v-if="scope.row.status === BpmProcessInstanceStatus.RUNNING"
            v-hasPermi="['bpm:process-instance:cancel-by-admin']"
            @click="handleCancel(scope.row)"
          >
            取消
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="handleRefresh"
    />
  </ContentWrap>
</template>
