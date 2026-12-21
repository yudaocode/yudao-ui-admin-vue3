<!-- OTA 固件列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { IotOtaFirmwarePageReqVO, IotOtaFirmwareRespVO } from '@/api/iot/ota/firmware'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { deleteOtaFirmware, getOtaFirmwarePage } from '@/api/iot/ota/firmware'
import { getSimpleProductList } from '@/api/iot/product/product'
import { dateTimeColumnFormatter } from '@/utils/date'

import OtaFirmwareForm from './modules/form.vue'

defineOptions({ name: 'IoTOtaFirmware' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const list = ref<IotOtaFirmwareRespVO[]>([])
const total = ref(0)
const productList = ref<IotProductRespVO[]>([])
const queryParams = reactive<IotOtaFirmwarePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  productId: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OtaFirmwareForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getOtaFirmwarePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 根据产品编号，获取产品名称 */
function getProductName(productId: number) {
  const product = productList.value.find((p) => p.id === productId)
  return product?.name || ''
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

/** 新增或编辑 OTA 固件 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看 OTA 固件详情 */
function handleDetail(firmwareId: number) {
  push({ name: 'IoTOtaFirmwareDetail', params: { id: firmwareId } })
}

/** 删除 OTA 固件 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteOtaFirmware(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 打开产品详情 */
function openProductDetail(productId: number) {
  push({ name: 'IoTProductDetail', params: { id: productId } })
}

/** 初始化 */
onMounted(async () => {
  productList.value = await getSimpleProductList()
  handleRefresh()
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
      <ElFormItem label="固件名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入固件名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="产品" prop="productId">
        <ElSelect
          v-model="queryParams.productId"
          placeholder="请选择产品"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        >
          <ElOption
            v-for="product in productList"
            :key="product.id"
            :label="product.name"
            :value="product.id"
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
          v-hasPermi="['iot:ota-firmware:create']"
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
      <ElTableColumn label="固件编号" align="center" prop="id" />
      <ElTableColumn label="固件名称" align="center" prop="name" />
      <ElTableColumn label="固件版本" align="center" prop="description" />
      <ElTableColumn label="版本号" align="center" prop="version" />
      <ElTableColumn label="所属产品" align="center" prop="productId">
        <template #default="scope">
          <ElLink
            @click="openProductDetail(scope.row.productId)"
            v-if="getProductName(scope.row.productId)"
          >
            {{ getProductName(scope.row.productId) }}
          </ElLink>
          <span v-else>加载中...</span>
        </template>
      </ElTableColumn>
      <ElTableColumn label="固件文件" align="center" prop="fileUrl">
        <template #default="scope">
          <ElLink :href="scope.row.fileUrl" target="_blank" download>
            <Icon icon="ep:download" class="mr-5px" />
            下载固件
          </ElLink>
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center" min-width="180px">
        <template #default="scope">
          <ElButton
            link
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['iot:ota-firmware:query']"
          >
            详情
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['iot:ota-firmware:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['iot:ota-firmware:delete']"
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

  <!-- 表单弹窗：添加/修改 -->
  <OtaFirmwareForm ref="formRef" @success="handleRefresh" />
</template>
