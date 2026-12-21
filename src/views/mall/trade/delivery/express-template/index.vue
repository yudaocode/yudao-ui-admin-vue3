<!-- 快递运费模板列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type {
  DeliveryExpressTemplatePageReqVO,
  DeliveryExpressTemplateRespVO
} from '@/api/mall/trade/delivery/express-template'

import {
  deleteDeliveryExpressTemplate,
  getDeliveryExpressTemplatePage
} from '@/api/mall/trade/delivery/express-template'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'

import ExpressTemplateForm from './modules/form.vue'

defineOptions({ name: 'ExpressTemplate' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<DeliveryExpressTemplateRespVO[]>([])
const queryParams = reactive<DeliveryExpressTemplatePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: '',
  chargeMode: undefined
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof ExpressTemplateForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDeliveryExpressTemplatePage(queryParams)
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

/** 新增或编辑快递运费模板 */
function handleForm(id?: number) {
  formRef.value!.open(id)
}

/** 删除快递运费模板 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDeliveryExpressTemplate(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【交易】快递发货" url="https://doc.iocoder.cn/mall/trade-delivery-express/" />

  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="100px"
    >
      <ElFormItem label="模板名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入模板名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="计费方式" prop="chargeMode">
        <ElSelect
          v-model="queryParams.chargeMode"
          placeholder="计费方式"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.EXPRESS_CHARGE_MODE)"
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
          v-hasPermi="['trade:delivery:express-template:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="编号" min-width="60" prop="id" />
      <ElTableColumn label="模板名称" min-width="100" prop="name" />
      <ElTableColumn label="计费方式" prop="chargeMode" min-width="100" align="center">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.EXPRESS_CHARGE_MODE" :value="scope.row.chargeMode" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="排序" min-width="100" prop="sort" />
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
            v-hasPermi="['trade:delivery:express-template:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['trade:delivery:express-template:delete']"
          >
            删除
          </ElButton>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>

  <!-- 表单弹窗 -->
  <ExpressTemplateForm ref="formRef" @success="handleRefresh" />
</template>
