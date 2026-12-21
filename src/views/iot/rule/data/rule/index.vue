<!-- 数据流转规则列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotDataRulePageReqVO, IotDataRuleRespVO } from '@/api/iot/rule/data/rule'

import { deleteDataRule, getDataRulePage } from '@/api/iot/rule/data/rule'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import DataRuleForm from './modules/form.vue'

defineOptions({ name: 'IotDataRule' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<IotDataRuleRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotDataRulePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DataRuleForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDataRulePage(queryParams)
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
  queryFormRef.value!.resetFields()
  handleQuery()
}

/** 新增或编辑数据流转规则 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除数据流转规则 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDataRule(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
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
      <ElFormItem label="规则名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入规则名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="规则状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择规则状态"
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
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['iot:data-rule:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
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
    >
      <ElTableColumn label="规则编号" align="center" prop="id" />
      <ElTableColumn label="规则名称" align="center" prop="name" />
      <ElTableColumn label="规则描述" align="center" prop="description" />
      <ElTableColumn label="规则状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="数据源" align="center" prop="sourceConfigs">
        <template #default="scope"> {{ scope.row.sourceConfigs?.length || 0 }} 个 </template>
      </ElTableColumn>
      <ElTableColumn label="数据目的" align="center" prop="sinkIds">
        <template #default="scope"> {{ scope.row.sinkIds?.length || 0 }} 个 </template>
      </ElTableColumn>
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
            v-hasPermi="['iot:data-rule:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['iot:data-rule:delete']"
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

  <!-- 表单弹窗：新增/编辑 -->
  <DataRuleForm ref="formRef" @success="handleRefresh" />
</template>
