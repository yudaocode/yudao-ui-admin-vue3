<!-- 表情包列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ImFacePackPageReqVO, ImFacePackRespVO } from '@/api/im/manager/face/pack'

import {
  deleteManagerFacePack,
  deleteManagerFacePackList,
  getManagerFacePackPage
} from '@/api/im/manager/face/pack'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import FacePackForm from './modules/form.vue'
import FacePackItemDrawer from './modules/item-drawer.vue'

defineOptions({ name: 'ImManagerFacePack' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<ImFacePackRespVO[]>([])
const queryParams = reactive<ImFacePackPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const checkedIds = ref<number[]>([])
const formRef = ref<InstanceType<typeof FacePackForm>>()
const itemDrawerRef = ref<InstanceType<typeof FacePackItemDrawer>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getManagerFacePackPage(queryParams)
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

/** 新增或编辑表情包 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除表情包 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteManagerFacePack(id)
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 记录勾选的表情包编号 */
function handleRowCheckboxChange(rows: ImFacePackRespVO[]) {
  checkedIds.value = rows.map((row) => row.id)
}

/** 批量删除表情包 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  await deleteManagerFacePackList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  await handleRefresh()
}

/** 管理表情包内的表情 */
function handleItemManage(pack: ImFacePackRespVO) {
  itemDrawerRef.value!.open(pack)
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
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
      <el-form-item label="表情包" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入表情包名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="状态" prop="status">
        <el-select v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item label="创建时间" prop="createTime">
        <el-date-picker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" />搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" />重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['im:manager:face-pack:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />新增
        </el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['im:manager:face-pack:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" />批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column label="编号" align="center" prop="id" width="100" />
      <el-table-column label="封面" align="center" prop="icon" width="80">
        <template #default="scope">
          <el-image
            v-if="scope.row.icon"
            :src="scope.row.icon"
            :preview-src-list="[scope.row.icon]"
            preview-teleported
            class="w-32px h-32px rounded"
            fit="contain"
          />
        </template>
      </el-table-column>
      <el-table-column
        label="名称"
        align="center"
        prop="name"
        min-width="120"
        show-overflow-tooltip
      />
      <el-table-column label="排序" align="center" prop="sort" width="80" />
      <el-table-column label="状态" align="center" prop="status" width="80">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleItemManage(scope.row)"
            v-hasPermi="['im:manager:face-pack-item:query']"
          >
            管理表情
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['im:manager:face-pack:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['im:manager:face-pack:delete']"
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
  <FacePackForm ref="formRef" @success="handleRefresh" />
  <FacePackItemDrawer ref="itemDrawerRef" />
</template>
