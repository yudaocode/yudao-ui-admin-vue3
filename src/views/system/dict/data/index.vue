<!-- 字典数据列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { DictDataPageReqVO, DictDataRespVO } from '@/api/system/dict/dict.data'
import type { DictTypeSimpleRespVO } from '@/api/system/dict/dict.type'

import {
  deleteDictData,
  deleteDictDataList,
  exportDictData,
  getDictDataPage
} from '@/api/system/dict/dict.data'
import { getSimpleDictTypeList } from '@/api/system/dict/dict.type'
import { useDictStore } from '@/store/modules/dict'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import DictDataForm from './modules/form.vue'

defineOptions({ name: 'SystemDictData' })

const message = useMessage()
const { t } = useI18n()
const dictStore = useDictStore()
const route = useRoute()

const loading = ref(true)
const total = ref(0)
const list = ref<DictDataRespVO[]>([])
const queryParams = reactive<DictDataPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  label: undefined,
  status: undefined,
  dictType: route.params.dictType as string
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const dictTypeList = ref<DictTypeSimpleRespVO[]>([])
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof DictDataForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDictDataPage(queryParams)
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

/** 切换字典类型后重新搜索 */
function handleDictTypeChange(dictType: string) {
  queryParams.dictType = dictType
  handleQuery()
}

/** 新增或编辑字典数据 */
function handleForm(id?: number) {
  return formRef.value?.open(id, queryParams.dictType)
}

/** 字典数据保存成功：刷新字典缓存和列表 */
function handleFormSuccess() {
  refreshDictCache()
  handleRefresh()
}

/** 删除字典数据 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDictData(id)
  message.success(t('common.delSuccess'))
  refreshDictCache()
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的字典数据编号 */
function handleRowCheckboxChange(rows: DictDataRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除字典数据 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteDictDataList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  refreshDictCache()
  // 刷新列表
  await handleRefresh()
}

/** 导出字典数据 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  exportLoading.value = true
  try {
    // 发起导出
    const data = await exportDictData(queryParams)
    download.excel(data, '字典数据.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 刷新字典缓存：字典变更后，让其它页面（如 BPM 流程表单的字典选择器）读取到最新数据。刷新失败不影响本次操作结果 */
function refreshDictCache() {
  dictStore.resetDict().catch((error) => console.error('[dict] 刷新字典缓存失败', error))
}

/** 初始化 */
onMounted(async () => {
  await handleQuery()
  // 加载字典类型选项
  dictTypeList.value = await getSimpleDictTypeList()
})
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
      <ElFormItem label="字典名称" prop="dictType">
        <ElSelect v-model="queryParams.dictType" class="!w-240px" @change="handleDictTypeChange">
          <ElOption
            v-for="item in dictTypeList"
            :key="item.type"
            :label="item.name"
            :value="item.type"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="字典标签" prop="label">
        <ElInput
          v-model="queryParams.label"
          placeholder="请输入字典标签"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="数据状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton type="primary" plain @click="handleForm()" v-hasPermi="['system:dict:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['system:dict:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:dict:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn label="字典编码" align="center" prop="id" />
      <ElTableColumn label="字典标签" align="center" prop="label" />
      <ElTableColumn label="字典键值" align="center" prop="value" />
      <ElTableColumn label="字典排序" align="center" prop="sort" />
      <ElTableColumn label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="颜色类型" align="center" prop="colorType" />
      <ElTableColumn label="CSS Class" align="center" prop="cssClass" />
      <ElTableColumn label="备注" align="center" prop="remark" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['system:dict:update']"
          >
            修改
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:dict:delete']"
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
  <DictDataForm ref="formRef" @success="handleFormSuccess" />
</template>
