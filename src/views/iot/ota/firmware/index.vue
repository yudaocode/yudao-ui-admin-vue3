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
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 查看 OTA 固件详情 */
function handleDetail(firmwareId: number) {
  push({ name: 'IoTOtaFirmwareDetail', params: { id: firmwareId } })
}

/** 删除 OTA 固件 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteOtaFirmware(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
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
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="固件名称" prop="name">
        <el-input
          v-model="queryParams.name"
          placeholder="请输入固件名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="产品" prop="productId">
        <el-select
          v-model="queryParams.productId"
          placeholder="请选择产品"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        >
          <el-option
            v-for="product in productList"
            :key="product.id"
            :label="product.name"
            :value="product.id"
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
          class="!w-220px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['iot:ota-firmware:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table
      row-key="id"
      v-loading="loading"
      :data="list"
      :stripe="true"
      :show-overflow-tooltip="true"
    >
      <el-table-column label="固件编号" align="center" prop="id" />
      <el-table-column label="固件名称" align="center" prop="name" />
      <el-table-column label="固件版本" align="center" prop="description" />
      <el-table-column label="版本号" align="center" prop="version" />
      <el-table-column label="所属产品" align="center" prop="productId">
        <template #default="scope">
          <el-link
            @click="openProductDetail(scope.row.productId)"
            v-if="getProductName(scope.row.productId)"
          >
            {{ getProductName(scope.row.productId) }}
          </el-link>
          <span v-else>加载中...</span>
        </template>
      </el-table-column>
      <el-table-column label="固件文件" align="center" prop="fileUrl">
        <template #default="scope">
          <el-link :href="scope.row.fileUrl" target="_blank" download>
            <Icon icon="ep:download" class="mr-5px" />
            下载固件
          </el-link>
        </template>
      </el-table-column>
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center" min-width="180px">
        <template #default="scope">
          <el-button
            link
            @click="handleDetail(scope.row.id)"
            v-hasPermi="['iot:ota-firmware:query']"
          >
            详情
          </el-button>
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['iot:ota-firmware:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['iot:ota-firmware:delete']"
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

  <!-- 表单弹窗：添加/修改 -->
  <OtaFirmwareForm ref="formRef" @success="handleRefresh" />
</template>
