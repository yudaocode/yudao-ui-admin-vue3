<!-- 告警配置列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotAlertConfigPageReqVO, IotAlertConfigRespVO } from '@/api/iot/alert/config'

import { deleteAlertConfig, getAlertConfigPage } from '@/api/iot/alert/config'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import AlertConfigForm from './modules/form.vue'

defineOptions({ name: 'IotAlertConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<IotAlertConfigRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotAlertConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof AlertConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getAlertConfigPage(queryParams)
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

/** 新增或编辑告警配置 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除告警配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteAlertConfig(id)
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
      <ElFormItem label="配置名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入配置名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="配置状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择配置状态"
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
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['iot:alert-config:create']"
        >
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
      <ElTableColumn label="配置编号" align="center" prop="id" />
      <ElTableColumn label="配置名称" align="center" prop="name" />
      <ElTableColumn label="配置描述" align="center" prop="description" />
      <ElTableColumn label="告警级别" align="center" prop="level">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_ALERT_LEVEL" :value="scope.row.level" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="配置状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="关联场景联动规则" align="center" prop="sceneRuleIds" min-width="100">
        <template #default="scope"> {{ scope.row.sceneRuleIds?.length || 0 }} 条 </template>
      </ElTableColumn>
      <ElTableColumn label="接收人" align="center" prop="receiveUserNames" />
      <ElTableColumn label="接收类型" align="center" prop="receiveTypes">
        <template #default="scope">
          <DictTag
            v-for="(receiveType, index) in scope.row.receiveTypes"
            :key="index"
            :type="DICT_TYPE.IOT_ALERT_RECEIVE_TYPE"
            :value="receiveType"
            class="mr-1"
          />
        </template>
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
            v-hasPermi="['iot:alert-config:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['iot:alert-config:delete']"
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
  <AlertConfigForm ref="formRef" @success="handleRefresh" />
</template>
