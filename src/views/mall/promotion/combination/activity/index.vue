<!-- 拼团活动列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  CombinationActivityPageItemRespVO,
  CombinationActivityPageReqVO
} from '@/api/mall/promotion/combination/combination-activity'

import {
  closeCombinationActivity,
  deleteCombinationActivity,
  getCombinationActivityPage
} from '@/api/mall/promotion/combination/combination-activity'
import { formatFenToYuan, fenToYuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDate, dateTimeColumnFormatter } from '@/utils/date'

import CombinationActivityForm from './modules/form.vue'

defineOptions({ name: 'PromotionBargainActivity' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<CombinationActivityPageItemRespVO[]>([])
const queryParams = reactive<CombinationActivityPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof CombinationActivityForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getCombinationActivityPage(queryParams)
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
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑拼团活动 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除拼团活动 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteCombinationActivity(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 关闭拼团活动 */
async function handleClose(id: number) {
  try {
    await message.confirm('确认关闭该拼团活动吗？')
    // 发起关闭
    await closeCombinationActivity(id)
    message.success('关闭成功')
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 格式化拼团价：取活动商品的最低拼团价 */
function formatCombinationPrice(products) {
  const combinationPrice = Math.min(...products.map((item) => item.combinationPrice))
  return `￥${formatFenToYuan(combinationPrice)}`
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
})
</script>

<template>
  <DocAlert title="【营销】拼团活动" url="https://doc.iocoder.cn/mall/promotion-combination/" />

  <ContentWrap>
    <!-- 搜索 -->
    <el-form
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <el-form-item label="活动名称" prop="name">
        <el-input
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入活动名称"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="活动状态" prop="status">
        <el-select
          v-model="queryParams.status"
          class="!w-240px"
          clearable
          placeholder="请选择活动状态"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </el-button>
        <el-button @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </el-button>
        <el-button
          v-hasPermi="['promotion:combination-activity:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <el-table-column label="活动编号" min-width="80" prop="id" />
      <el-table-column label="活动名称" min-width="140" prop="name" />
      <el-table-column label="活动时间" min-width="210">
        <template #default="scope">
          {{ formatDate(scope.row.startTime, 'YYYY-MM-DD') }}
          ~ {{ formatDate(scope.row.endTime, 'YYYY-MM-DD') }}
        </template>
      </el-table-column>
      <el-table-column label="商品图片" min-width="80" prop="spuName">
        <template #default="scope">
          <el-image
            :preview-src-list="[scope.row.picUrl]"
            :src="scope.row.picUrl"
            class="h-40px w-40px"
            preview-teleported
          />
        </template>
      </el-table-column>
      <el-table-column label="商品标题" min-width="300" prop="spuName" />
      <el-table-column
        :formatter="fenToYuanFormatter"
        label="原价"
        min-width="100"
        prop="marketPrice"
      />
      <el-table-column label="拼团价" min-width="100" prop="seckillPrice">
        <template #default="scope">
          {{ formatCombinationPrice(scope.row.products) }}
        </template>
      </el-table-column>
      <el-table-column label="开团组数" min-width="100" prop="groupCount" />
      <el-table-column label="成团组数" min-width="100" prop="groupSuccessCount" />
      <el-table-column label="购买次数" min-width="100" prop="recordCount" />
      <el-table-column align="center" label="活动状态" min-width="100" prop="status">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </el-table-column>
      <el-table-column
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <el-table-column align="center" fixed="right" label="操作" width="150px">
        <template #default="scope">
          <el-button
            v-hasPermi="['promotion:combination-activity:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </el-button>
          <el-button
            v-if="scope.row.status === 0"
            v-hasPermi="['promotion:combination-activity:close']"
            link
            type="danger"
            @click="handleClose(scope.row.id)"
          >
            关闭
          </el-button>
          <el-button
            v-else
            v-hasPermi="['promotion:combination-activity:delete']"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </el-button>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <CombinationActivityForm ref="formRef" @success="handleRefresh" />
</template>
