<!-- 产品列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { IotProductPageReqVO, IotProductRespVO } from '@/api/iot/product/product'

import { deleteProduct, exportProduct, getProductPage } from '@/api/iot/product/product'
import defaultPicUrl from '@/assets/iot/device.png'
import defaultIconUrl from '@/assets/iot/cube.svg'
import { DICT_TYPE, ProductStatusEnum } from '@/utils/constants'
import download from '@/utils/download'
import { dateTimeColumnFormatter } from '@/utils/date'

import { ProductForm } from './components'

defineOptions({ name: 'IoTProduct' })

const message = useMessage()
const { push } = useRouter()
const route = useRoute()

const loading = ref(true)
const activeName = ref('info')
const list = ref<IotProductRespVO[]>([])
const total = ref(0)
const queryParams = reactive<IotProductPageReqVO>({
  pageNo: 1,
  pageSize: 12,
  name: undefined,
  productKey: undefined
})
const queryFormRef = ref<FormInstance>()
const exportLoading = ref(false)
const viewMode = ref<'card' | 'list'>('card') // 视图模式：card 卡片；list 列表
const formRef = ref<InstanceType<typeof ProductForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getProductPage(queryParams)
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

/** 新增或编辑产品 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看产品详情 */
function handleDetail(id: number) {
  push({ name: 'IoTProductDetail', params: { id } })
}

/** 打开产品物模型 */
function openObjectModel(item: IotProductRespVO) {
  push({
    name: 'IoTProductDetail',
    params: { id: item.id },
    query: { tab: 'thingModel' }
  })
}

/** 删除产品 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProduct(id)
  message.success('删除成功')
  // 刷新列表
  await handleRefresh()
}

/** 导出产品 */
async function handleExport() {
  try {
    await message.exportConfirm()
  } catch {
    return
  }
  // 发起导出
  exportLoading.value = true
  try {
    const data = await exportProduct(queryParams)
    download.excel(data, '物联网产品.xls')
  } finally {
    exportLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
  // 处理 tab 参数
  const { tab } = route.query
  if (tab) {
    activeName.value = tab as string
  }
})
</script>

<template>
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="产品名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入产品名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="ProductKey" prop="productKey">
        <ElInput
          v-model="queryParams.productKey"
          class="!w-240px"
          clearable
          placeholder="请输入产品标识"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton v-hasPermi="['iot:product:create']" plain type="primary" @click="handleForm()">
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
        <ElButton
          v-hasPermi="['iot:product:export']"
          :loading="exportLoading"
          plain
          type="success"
          @click="handleExport"
        >
          <Icon class="mr-5px" icon="ep:download" />
          导出
        </ElButton>
      </ElFormItem>
      <!-- 视图切换按钮 -->
      <ElFormItem class="float-right !mr-0 !mb-0">
        <ElButtonGroup>
          <ElButton :type="viewMode === 'card' ? 'primary' : 'default'" @click="viewMode = 'card'">
            <Icon icon="ep:grid" />
          </ElButton>
          <ElButton :type="viewMode === 'list' ? 'primary' : 'default'" @click="viewMode = 'list'">
            <Icon icon="ep:list" />
          </ElButton>
        </ElButtonGroup>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 卡片视图 -->
  <ContentWrap>
    <ElRow v-if="viewMode === 'card'" :gutter="16">
      <ElCol v-for="item in list" :key="item.id" :lg="6" :md="12" :sm="12" :xs="24" class="mb-4">
        <ElCard :body-style="{ padding: '0' }" class="h-full transition-colors">
          <!-- 内容区域 -->
          <div class="p-4">
            <!-- 标题区域 -->
            <div class="flex items-center mb-3">
              <div class="mr-2.5 flex items-center">
                <ElImage :src="item.icon || defaultIconUrl" class="w-[35px] h-[35px]" />
              </div>
              <div class="text-[16px] font-600">{{ item.name }}</div>
            </div>

            <!-- 信息区域 -->
            <div class="flex items-center text-[14px]">
              <div class="flex-1">
                <div class="mb-2.5 last:mb-0">
                  <span class="text-[#717c8e] mr-2.5">产品分类</span>
                  <span class="text-[#0070ff]">{{ item.categoryName }}</span>
                </div>
                <div class="mb-2.5 last:mb-0">
                  <span class="text-[#717c8e] mr-2.5">产品类型</span>
                  <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="item.deviceType" />
                </div>
                <div class="mb-2.5 last:mb-0">
                  <span class="text-[#717c8e] mr-2.5">产品标识</span>
                  <span
                    class="text-[var(--el-text-color-primary)] inline-block align-middle overflow-hidden text-ellipsis whitespace-nowrap max-w-[140px]"
                  >
                    {{ item.productKey }}
                  </span>
                </div>
              </div>
              <div class="w-[100px] h-[100px]">
                <ElImage :src="item.picUrl || defaultPicUrl" class="w-full h-full" />
              </div>
            </div>

            <!-- 分隔线 -->
            <ElDivider class="!my-3" />

            <!-- 按钮组 -->
            <div class="flex items-center px-0">
              <ElButton
                v-hasPermi="['iot:product:update']"
                class="flex-1 !px-2 !h-[32px] text-[13px]"
                plain
                type="primary"
                @click="handleForm(item.id)"
              >
                <Icon class="mr-1" icon="ep:edit-pen" />
                编辑
              </ElButton>
              <ElButton
                class="flex-1 !px-2 !h-[32px] !ml-[10px] text-[13px]"
                plain
                type="warning"
                @click="handleDetail(item.id)"
              >
                <Icon class="mr-1" icon="ep:view" />
                详情
              </ElButton>
              <ElButton
                class="flex-1 !px-2 !h-[32px] !ml-[10px] text-[13px]"
                plain
                type="success"
                @click="openObjectModel(item)"
              >
                <Icon class="mr-1" icon="ep:scale-to-original" />
                物模型
              </ElButton>
              <div class="mx-[10px] h-[20px] w-[1px] bg-[#dcdfe6]"></div>
              <ElButton
                v-hasPermi="['iot:product:delete']"
                :disabled="item.status === ProductStatusEnum.PUBLISHED"
                class="!px-2 !h-[32px] text-[13px]"
                plain
                type="danger"
                @click="handleDelete(item.id)"
              >
                <Icon icon="ep:delete" />
              </ElButton>
            </div>
          </div>
        </ElCard>
      </ElCol>
    </ElRow>

    <!-- 列表视图 -->
    <ElTable v-else v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="ID" prop="id" />
      <ElTableColumn align="center" label="ProductKey" prop="productKey" />
      <ElTableColumn align="center" label="品类" prop="categoryName" />
      <ElTableColumn align="center" label="设备类型" prop="deviceType">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.IOT_PRODUCT_DEVICE_TYPE" :value="scope.row.deviceType" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="产品图标" prop="icon">
        <template #default="scope">
          <ElImage
            v-if="scope.row.icon"
            :preview-src-list="[scope.row.icon]"
            :src="scope.row.icon"
            class="w-40px h-40px"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="产品图片" prop="picUrl">
        <template #default="scope">
          <ElImage
            v-if="scope.row.picUrl"
            :preview-src-list="[scope.row.picUrl]"
            :src="scope.row.picUrl"
            class="w-40px h-40px"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180px"
      />
      <ElTableColumn align="center" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['iot:product:query']"
            link
            type="primary"
            @click="handleDetail(scope.row.id)"
          >
            查看
          </ElButton>
          <ElButton
            v-hasPermi="['iot:product:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton
            v-hasPermi="['iot:product:delete']"
            :disabled="scope.row.status === ProductStatusEnum.PUBLISHED"
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>

    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗：添加/修改 -->
  <ProductForm ref="formRef" @success="handleRefresh" />
</template>
