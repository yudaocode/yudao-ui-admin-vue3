<!-- 商品属性列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ProductPropertyPageReqVO, ProductPropertyRespVO } from '@/api/mall/product/property'

import { deleteProperty, getPropertyPage } from '@/api/mall/product/property'
import { dateTimeColumnFormatter } from '@/utils/date'

import PropertyForm from './modules/property-form.vue'

defineOptions({ name: 'ProductProperty' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<ProductPropertyRespVO[]>([])
const queryParams = reactive<ProductPropertyPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof PropertyForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPropertyPage(queryParams)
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

/** 新增或编辑商品属性 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除商品属性 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteProperty(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 跳转商品属性值列表 */
function goValueList(id: number) {
  push({ name: 'ProductPropertyValue', params: { propertyId: id } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【商品】商品属性" url="https://doc.iocoder.cn/mall/product-property/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="68px"
    >
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          class="!w-240px"
          clearable
          placeholder="请输入名称"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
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
        <ElButton
          v-hasPermi="['product:property:create']"
          plain
          type="primary"
          @click="handleForm()"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn align="center" label="编号" min-width="60" prop="id" />
      <ElTableColumn align="center" label="属性名称" prop="name" min-width="150" />
      <ElTableColumn :show-overflow-tooltip="true" align="center" label="备注" prop="remark" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="创建时间"
        prop="createTime"
        width="180"
      />
      <ElTableColumn align="center" label="操作">
        <template #default="scope">
          <ElButton
            v-hasPermi="['product:property:update']"
            link
            type="primary"
            @click="handleForm(scope.row.id)"
          >
            编辑
          </ElButton>
          <ElButton link type="primary" @click="goValueList(scope.row.id)">属性值</ElButton>
          <ElButton
            v-hasPermi="['product:property:delete']"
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

  <!-- 表单弹窗 -->
  <PropertyForm ref="formRef" @success="handleRefresh" />
</template>
