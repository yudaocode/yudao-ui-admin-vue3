<!-- 文件配置列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { FileConfigPageReqVO, FileConfigRespVO } from '@/api/infra/file-config'

import {
  deleteFileConfig,
  deleteFileConfigList,
  getFileConfigPage,
  rebuildFileUrls,
  testFileConfig,
  updateFileConfigMaster
} from '@/api/infra/file-config'
import { DICT_TYPE, InfraFileStorageEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { openWindow } from '@/utils/window'

import FileConfigForm from './modules/form.vue'

defineOptions({ name: 'InfraFileConfig' })

const message = useMessage()

const loading = ref(true)
const rebuildingId = ref<number>()
const total = ref(0)
const list = ref<FileConfigRespVO[]>([])
const queryParams = reactive<FileConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  storage: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof FileConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getFileConfigPage(queryParams)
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

/** 新增或编辑文件配置 */
function handleForm(id?: number) {
  return formRef.value?.open(id)
}

/** 删除文件配置 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteFileConfig(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的文件配置编号 */
function handleRowCheckboxChange(rows: FileConfigRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除文件配置 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteFileConfigList(checkedIds.value)
  checkedIds.value = []
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 设为主配置 */
async function handleMaster(id: number) {
  try {
    await message.confirm('是否确认修改配置编号为"' + id + '"的数据项为主配置?')
  } catch {
    return
  }
  await updateFileConfigMaster(id)
  message.success('操作成功')
  await handleRefresh()
}

/** 重建当前配置下的历史文件地址 */
async function handleRebuild(row: FileConfigRespVO) {
  if (rebuildingId.value !== undefined) {
    return
  }
  rebuildingId.value = row.id
  try {
    await message.confirm(
      `将按「${row.name}」当前配置重建历史文件地址，不会迁移文件。请确认文件已按原路径存放在目标桶中。`,
      '重建文件地址'
    )
  } catch {
    rebuildingId.value = undefined
    return
  }
  try {
    const count = await rebuildFileUrls(row.id)
    message.success(count ? `已更新 ${count} 条文件地址` : '没有需要更新的文件地址')
  } finally {
    rebuildingId.value = undefined
  }
}

/** 测试文件配置，上传成功后可访问测试文件 */
async function handleTest(id: number) {
  const response = await testFileConfig(id)
  try {
    await message.confirm('是否要访问该文件？', '测试上传成功')
  } catch {
    return
  }
  openWindow(response)
}

/** 初始化 */
onMounted(handleQuery)
</script>

<template>
  <DocAlert title="上传下载" url="https://doc.iocoder.cn/file/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="配置名" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入配置名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="存储器" prop="storage">
        <ElSelect
          v-model="queryParams.storage"
          placeholder="请选择存储器"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.INFRA_FILE_STORAGE)"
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
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['infra:file-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
        <ElButton
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['infra:file-config:delete']"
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
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="配置名" align="center" prop="name" />
      <ElTableColumn label="存储器" align="center" prop="storage">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_FILE_STORAGE" :value="scope.row.storage" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn label="主配置" align="center" prop="primary">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.master" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="320px">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['infra:file-config:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="primary"
            :disabled="scope.row.master"
            @click="handleMaster(scope.row.id)"
            v-hasPermi="['infra:file-config:update']"
          >
            主配置
          </ElButton>
          <ElButton link type="primary" @click="handleTest(scope.row.id)"> 测试 </ElButton>
          <ElButton
            v-if="scope.row.storage === InfraFileStorageEnum.S3"
            v-hasPermi="['infra:file-config:update']"
            link
            type="primary"
            :loading="rebuildingId === scope.row.id"
            :disabled="rebuildingId !== undefined"
            @click="handleRebuild(scope.row)"
          >
            重建文件地址
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['infra:file-config:delete']"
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
  <FileConfigForm ref="formRef" @success="handleRefresh" />
</template>
