<!-- 字典类型列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { DictTypePageReqVO, DictTypeRespVO } from '@/api/system/dict/dict.type'

import {
  deleteDictType,
  deleteDictTypeList,
  exportDictType,
  getDictTypePage
} from '@/api/system/dict/dict.type'
import { useDictStore } from '@/store/modules/dict'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import DictTypeForm from './modules/form.vue'

defineOptions({ name: 'SystemDictType' })

const message = useMessage()
const { t } = useI18n()
const dictStore = useDictStore()

const loading = ref(true)
const total = ref(0)
const list = ref<DictTypeRespVO[]>([])
const queryParams = reactive<DictTypePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  type: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof DictTypeForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDictTypePage(queryParams)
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

/** 新增或编辑字典类型 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 字典类型保存成功：刷新字典缓存和列表 */
function handleFormSuccess() {
  refreshDictCache()
  handleRefresh()
}

/** 删除字典类型 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDictType(id)
  message.success(t('common.delSuccess'))
  refreshDictCache()
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的字典类型编号 */
function handleRowCheckboxChange(rows: DictTypeRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除字典类型 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDictTypeList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  refreshDictCache()
  // 刷新列表
  await handleRefresh()
}

/** 导出字典类型 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportDictType(queryParams)
    download.excel(data, '字典类型.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 刷新字典缓存：字典变更后，让其它页面（如 BPM 流程表单的字典选择器）读取到最新数据。刷新失败不影响本次操作结果 */
function refreshDictCache() {
  dictStore.resetDict().catch((error) => console.error('[dict] 刷新字典缓存失败', error))
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="字典名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入字典名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="字典类型" prop="type">
        <ElInput
          v-model="queryParams.type"
          class="!w-240px"
          clearable
          placeholder="请输入字典类型"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择字典状态"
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
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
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
        <ElButton v-hasPermi="['system:dict:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['system:dict:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
        <ElButton
          v-hasPermi="['system:dict:delete']"
          :disabled="checkedIds.length === 0"
          plain
          type="danger"
          @click="handleDeleteBatch"
        >
          <Icon class="mr-5px" icon="ep:delete" />
          批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn align="center" label="字典编号" prop="id" />
      <ElTableColumn align="center" label="字典名称" prop="name" show-overflow-tooltip />
      <ElTableColumn align="center" label="字典类型" prop="type" width="300" />
      <ElTableColumn align="center" label="状态" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="备注" prop="remark" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['system:dict:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            修改
          </ElButton>
          <router-link :to="{ name: 'SystemDictData', params: { dictType: scope.row.type } }">
            <ElButton link type="primary">数据</ElButton>
          </router-link>
          <ElButton
            v-hasPermi="['system:dict:delete']"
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
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <DictTypeForm ref="formRef" @success="handleFormSuccess" />
</template>
