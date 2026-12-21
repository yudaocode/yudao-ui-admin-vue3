<!-- 秒杀时段列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type {
  SeckillConfigPageReqVO,
  SeckillConfigRespVO
} from '@/api/mall/promotion/seckill/seckill-config'

import {
  deleteSeckillConfig,
  getSeckillConfigPage,
  updateSeckillConfigStatus
} from '@/api/mall/promotion/seckill/seckill-config'
import { DICT_TYPE, CommonStatusEnum } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import SeckillConfigForm from './modules/form.vue'

defineOptions({ name: 'PromotionSeckillConfig' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<SeckillConfigRespVO[]>([])
const total = ref(0)
const queryParams = reactive<SeckillConfigPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  status: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof SeckillConfigForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSeckillConfigPage(queryParams)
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

/** 新增或编辑秒杀时段 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除秒杀时段 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSeckillConfig(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 更新秒杀时段状态 */
async function handleStatusChange(row: SeckillConfigRespVO) {
  const text = row.status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await message.confirm('确认要' + text + '"' + row.name + '"活动吗?')
    // 发起更新状态
    await updateSeckillConfigStatus(row.id, row.status)
  } catch {
    // 取消后，进行恢复按钮
    row.status =
      row.status === CommonStatusEnum.ENABLE ? CommonStatusEnum.DISABLE : CommonStatusEnum.ENABLE
    return
  }
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【营销】秒杀活动" url="https://doc.iocoder.cn/mall/promotion-seckill/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="108px"
    >
      <ElFormItem label="秒杀时段名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入秒杀时段名称"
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
          v-hasPermi="['promotion:seckill-config:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="秒杀时段名称" align="center" prop="name" />
      <ElTableColumn label="开始时间点" align="center" prop="startTime" />
      <ElTableColumn label="结束时间点" align="center" prop="endTime" />
      <ElTableColumn label="秒杀轮播图" align="center" prop="sliderPicUrls">
        <template #default="scope">
          <ElImage
            class="h-40px max-w-40px"
            v-for="(url, index) in scope?.row.sliderPicUrls"
            :key="index"
            :src="url"
            :preview-src-list="scope?.row.sliderPicUrls"
            :initial-index="Number(index)"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="活动状态" align="center" prop="status">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.status"
            :active-value="0"
            :inactive-value="1"
            @change="handleStatusChange(scope.row)"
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
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['promotion:seckill-config:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['promotion:seckill-config:delete']"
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
  <SeckillConfigForm ref="formRef" @success="handleRefresh" />
</template>
