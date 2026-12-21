<!-- 商品属性值列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { ProductPropertyRespVO, ProductPropertyValueRespVO } from '@/api/mall/product/property'

import { deletePropertyValue, getProperty, getPropertyValuePage } from '@/api/mall/product/property'
import { useTagsViewStore } from '@/store/modules/tagsView'
import { dateTimeColumnFormatter } from '@/utils/date'
import { parseId } from '@/utils'

import ValueForm from './modules/form.vue'

defineOptions({ name: 'ProductPropertyValue' })

const message = useMessage()
const { t } = useI18n()
const { params } = useRoute()
const { push, currentRoute } = useRouter()
const { delView } = useTagsViewStore()

const loading = ref(true)
const total = ref(0)
const list = ref<ProductPropertyValueRespVO[]>([])
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  propertyId: parseId(params.propertyId) as number,
  name: undefined
})
const queryFormRef = ref<FormInstance>()
const propertyOptions = ref<ProductPropertyRespVO[]>([]) // 当前属性项，作为属性下拉选项
const formRef = ref<InstanceType<typeof ValueForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getPropertyValuePage(queryParams)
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

/** 新增或编辑商品属性值 */
function handleForm(id?: number) {
  formRef.value!.open(queryParams.propertyId, id)
}

/** 删除商品属性值 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deletePropertyValue(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(async () => {
  if (!queryParams.propertyId) {
    message.warning('参数错误，属性项不能为空！')
    delView(unref(currentRoute))
    push({ name: 'ProductProperty' })
    return
  }
  await handleRefresh()
  // 加载属性项选项
  propertyOptions.value.push(await getProperty(queryParams.propertyId))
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
      <ElFormItem label="属性项" prop="propertyId">
        <ElSelect v-model="queryParams.propertyId" class="!w-240px" disabled>
          <ElOption
            v-for="item in propertyOptions"
            :key="item.id"
            :label="item.name"
            :value="item.id!"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          plain
          type="primary"
          @click="handleForm()"
          v-hasPermi="['product:property:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" align="center" min-width="60" prop="id" />
      <ElTableColumn label="属性值名称" align="center" min-width="150" prop="name" />
      <ElTableColumn label="备注" align="center" prop="remark" :show-overflow-tooltip="true" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['product:property:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['product:property:delete']"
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
  <ValueForm ref="formRef" @success="handleRefresh" />
</template>
