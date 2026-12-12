<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImFacePackItemPageReqVO, ImFacePackItemRespVO } from '@/api/im/manager/face/item'
import type { ImFacePackRespVO } from '@/api/im/manager/face/pack'

import {
  deleteManagerFacePackItem,
  deleteManagerFacePackItemList,
  getManagerFacePackItemPage
} from '@/api/im/manager/face/item'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'

import FacePackItemForm from './item-form.vue'

defineOptions({ name: 'ImManagerFacePackItemDrawer' })

const message = useMessage()
const { t } = useI18n()

const drawerVisible = ref(false)
const drawerTitle = ref('')
const currentPackId = ref<number>(0)

const loading = ref(true)
const total = ref(0)
const list = ref<ImFacePackItemRespVO[]>([])
const queryParams = reactive<ImFacePackItemPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  packId: 0,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof FacePackItemForm>>()

/** 打开抽屉 */
function open(pack: ImFacePackRespVO) {
  drawerVisible.value = true
  drawerTitle.value = `「${pack.name}」表情管理`
  currentPackId.value = pack.id
  // 重置查询条件，加载当前表情包的表情
  queryParams.packId = pack.id
  queryParams.pageNo = 1
  queryParams.name = undefined
  queryParams.status = undefined
  void handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerFacePackItemPage(queryParams)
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
  // 抽屉绑定的 packId 不能被重置清空，否则会查到全部包的表情
  queryParams.packId = currentPackId.value
  handleQuery()
}

/** 新增或编辑表情 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除表情 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteManagerFacePackItem(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 记录勾选的表情编号 */
function handleRowCheckboxChange(rows: ImFacePackItemRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除表情 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteManagerFacePackItemList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

defineExpose({ open })
</script>

<template>
  <el-drawer v-model="drawerVisible" :title="drawerTitle" size="65%" destroy-on-close>
    <!-- 搜索 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="表情名" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入表情名"
          clearable
          @keyup.enter="handleQuery"
          class="!w-200px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-160px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['im:manager:face-pack-item:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增表情
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['im:manager:face-pack-item:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" />批量删除
        </el-button>
      </el-form-item>
    </el-form>

    <!-- 列表 -->
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="编号" align="center" prop="id" width="80" />
      <el-table-column label="表情图" align="center" prop="url" width="80">
        <template #default="scope">
          <el-image
            v-if="scope.row.url"
            :src="scope.row.url"
            :preview-src-list="[scope.row.url]"
            preview-teleported
            class="w-40px h-40px rounded"
            fit="contain"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="表情名"
        align="center"
        prop="name"
        min-width="120"
        show-overflow-tooltip
      />
      <el-table-column label="尺寸" align="center" width="100">
        <template #default="scope">
          <span v-if="scope.row.width || scope.row.height">
            {{ scope.row.width || '?' }} × {{ scope.row.height || '?' }}
          </span>
          <span v-else>—</span>
        </template>
      </el-table-column>
      <el-table-column label="排序" align="center" prop="sort" width="80" />
      <el-table-column label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="160" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['im:manager:face-pack-item:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:face-pack-item:delete']"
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

    <!-- 表单弹窗 -->
    <FacePackItemForm ref="formRef" :pack-id="currentPackId" @success="handleRefresh" />
  </el-drawer>
</template>
