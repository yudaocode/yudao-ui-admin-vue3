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
    // 发起删除
    await deleteDictData(id)
    message.success(t('common.delSuccess'))
    refreshDictCache()
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 记录勾选的字典数据编号 */
function handleRowCheckboxChange(rows: DictDataRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除字典数据 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
    // 发起批量删除
    await deleteDictDataList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    refreshDictCache()
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 导出字典数据 */
async function handleExport() {
  try {
    await message.exportConfirm()
    exportLoading.value = true
    // 发起导出
    const data = await exportDictData(queryParams)
    download.excel(data, '字典数据.xls')
  } catch {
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="字典名称" prop="dictType">
        <el-select v-model="queryParams.dictType" class="!w-240px" @change="handleDictTypeChange">
          <el-option
            v-for="item in dictTypeList"
            :key="item.type"
            :label="item.name"
            :value="item.type"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="字典标签" prop="label">
        <el-input
          v-model="queryParams.label"
          placeholder="请输入字典标签"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="数据状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button type="primary" plain @click="handleForm()" v-hasPermi="['system:dict:create']">
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleExport"
          :loading="exportLoading"
          v-hasPermi="['system:dict:export']"
        >
          <Icon icon="ep:download" class="mr-5px" /> 导出
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['system:dict:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="字典编码" align="center" prop="id" />
      <el-table-column label="字典标签" align="center" prop="label" />
      <el-table-column label="字典键值" align="center" prop="value" />
      <el-table-column label="字典排序" align="center" prop="sort" />
      <el-table-column label="状态" align="center" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="颜色类型" align="center" prop="colorType" />
      <el-table-column label="CSS Class" align="center" prop="cssClass" />
      <el-table-column label="备注" align="center" prop="remark" show-overflow-tooltip />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['system:dict:update']"
          >
            修改
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['system:dict:delete']"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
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
