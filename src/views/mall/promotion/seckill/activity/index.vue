<!-- 秒杀活动列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type {
  SeckillActivityPageReqVO,
  SeckillActivityRespVO
} from '@/api/mall/promotion/seckill/seckill-activity'
import type { SeckillConfigRespVO } from '@/api/mall/promotion/seckill/seckill-config'

import {
  closeSeckillActivity,
  deleteSeckillActivity,
  getSeckillActivityPage
} from '@/api/mall/promotion/seckill/seckill-activity'
import { getSeckillConfigList } from '@/api/mall/promotion/seckill/seckill-config'
import { formatFenToYuan, fenToYuanFormatter } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { formatDateRangeText, dateTimeColumnFormatter } from '@/utils/date'

import SeckillActivityForm from './modules/form.vue'

defineOptions({ name: 'PromotionSeckillActivity' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<SeckillActivityRespVO[]>([])
const queryParams = reactive<SeckillActivityPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof SeckillActivityForm>>()
const configList = ref<SeckillConfigRespVO[]>([]) // 时段配置精简列表

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSeckillActivityPage(queryParams)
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

/** 新增或编辑秒杀活动 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 关闭秒杀活动 */
async function handleClose(id: number) {
  try {
    await message.confirm('确认关闭该秒杀活动吗？')
  } catch {
    return
  }
  // 发起关闭
  await closeSeckillActivity(id)
  message.success('关闭成功')
  // 刷新列表
  await handleRefresh()
}

/** 删除秒杀活动 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSeckillActivity(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 格式化秒杀时段：名称[开始时间 ~ 结束时间] */
function formatConfigNames(configId) {
  const config = configList.value.find((item) => item.id === configId)
  return config != null ? `${config.name}[${config.startTime} ~ ${config.endTime}]` : ''
}

/** 格式化秒杀价：取活动商品的最低秒杀价 */
function formatSeckillPrice(products) {
  const seckillPrice = Math.min(...products.map((item) => item.seckillPrice))
  return `￥${formatFenToYuan(seckillPrice)}`
}

/** 初始化 */
onMounted(async () => {
  await handleRefresh()
  // 获得秒杀时间段
  configList.value = await getSeckillConfigList()
})
</script>

<template>
  <DocAlert title="【营销】秒杀活动" url="https://doc.iocoder.cn/mall/promotion-seckill/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="活动名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入活动名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="活动状态" prop="status">
        <ElSelect
          v-model="queryParams.status"
          placeholder="请选择活动状态"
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
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['promotion:seckill-activity:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="活动编号" prop="id" min-width="80" />
      <ElTableColumn label="活动名称" prop="name" min-width="140" />
      <ElTableColumn label="秒杀时段" prop="configIds" width="220px" :show-overflow-tooltip="false">
        <template #default="scope">
          <ElTag v-for="(configId, index) in scope.row.configIds" :key="index" class="mr-5px">
            {{ formatConfigNames(configId) }}
          </ElTag>
        </template>
      </ElTableColumn>
      <ElTableColumn label="活动时间" min-width="210">
        <template #default="scope">
          {{ formatDateRangeText(scope.row.startTime, scope.row.endTime) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="商品图片" prop="spuName" min-width="80">
        <template #default="scope">
          <ElImage
            :src="scope.row.picUrl"
            class="h-40px w-40px"
            :preview-src-list="[scope.row.picUrl]"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="商品标题" prop="spuName" min-width="300" />
      <ElTableColumn
        label="原价"
        prop="marketPrice"
        min-width="100"
        :formatter="fenToYuanFormatter"
      />
      <ElTableColumn label="原价" prop="marketPrice" min-width="100" />
      <ElTableColumn label="秒杀价" prop="seckillPrice" min-width="100">
        <template #default="scope">
          {{ formatSeckillPrice(scope.row.products) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="活动状态" align="center" prop="status" min-width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.COMMON_STATUS" :value="scope.row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="库存" align="center" prop="stock" min-width="80" />
      <ElTableColumn label="总库存" align="center" prop="totalStock" min-width="80" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" width="150px" fixed="right">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['promotion:seckill-activity:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleClose(scope.row.id)"
            v-if="scope.row.status === 0"
            v-hasPermi="['promotion:seckill-activity:close']"
          >
            关闭
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-else
            v-hasPermi="['promotion:seckill-activity:delete']"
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
  <SeckillActivityForm ref="formRef" @success="handleRefresh" />
</template>
