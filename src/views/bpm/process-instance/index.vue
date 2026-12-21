<!-- 我的流程列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BpmCategoryRespVO } from '@/api/bpm/category'
import type {
  BpmProcessInstancePageReqVO,
  BpmProcessInstanceRespVO
} from '@/api/bpm/process-instance'

import { ElMessageBox } from 'element-plus'

import { getSimpleCategoryList } from '@/api/bpm/category'
import { getProcessDefinition, getSimpleProcessDefinitionList } from '@/api/bpm/definition'
import {
  cancelProcessInstanceByStartUser,
  getProcessInstanceMyPage
} from '@/api/bpm/process-instance'
import { DICT_TYPE, BpmModelFormType, BpmProcessInstanceStatus } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

defineOptions({ name: 'BpmProcessInstanceMy' })

const router = useRouter()
const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<BpmProcessInstanceRespVO[]>([])
const processDefinitionList = ref<any[]>([])
const queryParams = reactive<BpmProcessInstancePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  processDefinitionKey: undefined,
  category: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const categoryList = ref<BpmCategoryRespVO[]>([])
const showPopover = ref(false) // 高级筛选是否展示

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProcessInstanceMyPage(queryParams)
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
  await cancelProcessInstanceByStartUser(row.id, value)
  message.success('取消成功')
  // 刷新列表
  await handleRefresh()
}

/** 重新发起流程 */
async function handleCreate(row?: BpmProcessInstanceRespVO) {
  if (row?.id) {
    const processDefinitionDetail = await getProcessDefinition(row.processDefinitionId)
    if (!processDefinitionDetail) {
      message.error('重新发起流程失败，原因：流程定义不存在')
      return
    }
    // 如果是【业务表单】，跳转到对应的发起界面
    if (processDefinitionDetail.formType === BpmModelFormType.CUSTOM) {
      await router.push({
        path: processDefinitionDetail.formCustomCreatePath,
        query: {
          id: row.businessKey
        }
      })
    } else if (processDefinitionDetail.formType === BpmModelFormType.NORMAL) {
      // 如果是【流程表单】，跳转到流程发起界面
      await router.push({
        name: 'BpmProcessInstanceCreate',
        query: { processInstanceId: row.id }
      })
    }
  }
}

/** 激活时刷新列表 */
onActivated(handleRefresh)

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  categoryList.value = await getSimpleCategoryList()
  processDefinitionList.value = await getSimpleProcessDefinitionList()
})
</script>

<template>
  <DocAlert title="流程发起、取消、重新发起" url="https://doc.iocoder.cn/bpm/process-instance/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入流程名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>

      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
      </ElFormItem>

      <ElFormItem label="" prop="category" class="absolute right-[300px]">
        <ElSelect
          v-model="queryParams.category"
          placeholder="请选择流程分类"
          clearable
          class="!w-155px"
          @change="handleQuery"
        >
          <ElOption
            v-for="category in categoryList"
            :key="category.code"
            :label="category.name"
            :value="category.code"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="" prop="status" class="absolute right-[130px]">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择流程状态"
          clearable
          class="!w-155px"
          @change="handleQuery"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>

      <!-- 高级筛选 -->
      <ElFormItem class="absolute right-0">
        <ElPopover
          :visible="showPopover"
          persistent
          :width="400"
          :show-arrow="false"
          placement="bottom-end"
        >
          <template #reference>
            <ElButton @click="showPopover = !showPopover">
              <Icon icon="ep:plus" class="mr-5px" />高级筛选
            </ElButton>
          </template>
          <ElFormItem
            label="所属流程"
            class="font-bold"
            label-position="top"
            prop="processDefinitionKey"
          >
            <ElSelect
              v-model="queryParams.processDefinitionKey"
              placeholder="请选择流程定义"
              clearable
              class="!w-390px"
              @change="handleQuery"
            >
              <ElOption
                v-for="item in processDefinitionList"
                :key="item.key"
                :label="item.name"
                :value="item.key"
              />
            </ElSelect>
          </ElFormItem>
          <ElFormItem label="发起时间" class="font-bold" label-position="top" prop="createTime">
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
          <ElFormItem class="font-bold" label-position="top">
            <div class="flex justify-end w-full">
              <ElButton @click="handleReset">清空</ElButton>
              <ElButton @click="showPopover = false">取消</ElButton>
              <ElButton type="primary" @click="handleQuery">确认</ElButton>
            </div>
          </ElFormItem>
        </ElPopover>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="流程名称" align="center" prop="name" min-width="200px" fixed="left" />
      <ElTableColumn label="摘要" prop="summary" width="180" fixed="left">
        <template #default="scope">
          <div class="flex flex-col" v-if="scope.row.summary && scope.row.summary.length > 0">
            <div v-for="(item, index) in scope.row.summary" :key="index">
              <ElText type="info"> {{ item.key }} : {{ item.value }} </ElText>
            </div>
          </div>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="流程分类"
        align="center"
        prop="categoryName"
        min-width="100"
        fixed="left"
      />
      <ElTableColumn label="流程状态" prop="status" min-width="200">
        <template #default="scope">
          <!-- 审批中状态 -->
          <template
            v-if="
              scope.row.status === BpmProcessInstanceStatus.RUNNING && scope.row.tasks?.length > 0
            "
          >
            <!-- 单人审批 -->
            <template v-if="scope.row.tasks.length === 1">
              <span>
                <ElButton link type="primary" @click="handleDetail(scope.row)">
                  {{ scope.row.tasks[0].assigneeUser?.nickname }}
                </ElButton>
                ({{ scope.row.tasks[0].name }}) 审批中
              </span>
            </template>
            <!-- 多人审批 -->
            <template v-else>
              <span>
                <ElButton link type="primary" @click="handleDetail(scope.row)">
                  {{ scope.row.tasks[0].assigneeUser?.nickname }}
                </ElButton>
                等 {{ scope.row.tasks.length }} 人 ({{ scope.row.tasks[0].name }})审批中
              </span>
            </template>
          </template>
          <!-- 非审批中状态 -->
          <template v-else>
            <DictTag :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="scope.row.status" />
          </template>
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
            v-hasPermi="['bpm:process-instance:cancel']"
            @click="handleCancel(scope.row)"
          >
            取消
          </ElButton>
          <ElButton link type="primary" v-else @click="handleCreate(scope.row)">
            重新发起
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
