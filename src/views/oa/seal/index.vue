<!-- 印章列表页 -->
<script setup lang="ts">
import type { OaSealRespVO } from '@/api/oa/seal'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter, dateColumnFormatter } from '@/utils/date'
import { deleteSeal, getSealPage } from '@/api/oa/seal'
import { DeptSelect } from '@/views/system/dept/components'
import { UserDialogSelect } from '@/views/system/user/components'

import OaSealDetail from './modules/oa-seal-detail.vue'
import OaSealForm from './modules/oa-seal-form.vue'

defineOptions({ name: 'OaSeal' })

const { t } = useI18n()
const message = useMessage()

const loading = ref(false)
const list = ref<OaSealRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10,
  no: '',
  name: '',
  category: undefined as number | undefined,
  deptId: undefined,
  status: undefined,
  type: undefined,
  keeperUserId: undefined,
  purchaseTime: [],
  enableTime: [],
  disableTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaSealForm>>()
const detailRef = ref<InstanceType<typeof OaSealDetail>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSealPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  queryParams.pageNo = 1
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  queryFormRef.value?.resetFields()
  handleQuery()
}

/** 新增或编辑印章 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 查看印章详情 */
function handleDetail(id: number) {
  detailRef.value?.open(id)
}

/** 删除印章 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteSeal(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】办公用品、用印管理"
    url="https://doc.iocoder.cn/oa/administration/supply-seal/"
  />
  <!-- 搜索工作栏 -->
  <ContentWrap>
    <ElForm
      ref="queryFormRef"
      :model="queryParams"
      :inline="true"
      label-width="68px"
      class="-mb-15px"
    >
      <ElFormItem label="编号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入编号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="印章分类" prop="category">
        <ElSelect
          v-model="queryParams.category"
          placeholder="请选择印章分类"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_SEAL_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="所属部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" placeholder="请选择所属部门" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_SEAL_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="印章类型" prop="type">
        <ElSelect
          v-model="queryParams.type"
          placeholder="请选择印章类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_SEAL_TYPE)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="保管人" prop="keeperUserId">
        <UserDialogSelect
          v-model="queryParams.keeperUserId"
          placeholder="请选择保管人"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="购买时间" prop="purchaseTime">
        <ElDatePicker
          v-model="queryParams.purchaseTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="启用时间" prop="enableTime">
        <ElDatePicker
          v-model="queryParams.enableTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="停用时间" prop="disableTime">
        <ElDatePicker
          v-model="queryParams.disableTime"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton v-hasPermi="['oa:seal:create']" type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>
  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="所属部门" prop="deptName" min-width="150" />
      <ElTableColumn label="印章编号" prop="no" min-width="180" />
      <ElTableColumn label="印章名称" min-width="160">
        <template #default="{ row }">
          <ElButton link type="primary" @click="handleDetail(row.id)">{{ row.name }}</ElButton>
        </template>
      </ElTableColumn>
      <ElTableColumn label="状态" width="100">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SEAL_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="印章照片" width="100">
        <template #default="{ row }">
          <ElImage
            v-if="row.picUrl"
            :src="row.picUrl"
            :preview-src-list="[row.picUrl]"
            preview-teleported
            fit="contain"
            class="h-50px w-50px"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="印章类型" min-width="110">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SEAL_TYPE" :value="row.type" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="分类" min-width="120">
        <template #default="{ row }">
          <DictTag :type="DICT_TYPE.OA_SEAL_CATEGORY" :value="row.category" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="保管人" prop="keeperName" min-width="120" />
      <ElTableColumn label="保管部门" prop="keeperDeptName" min-width="150" />
      <ElTableColumn
        label="购买日期"
        prop="purchaseTime"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn
        label="启用日期"
        prop="enableTime"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn
        label="停用日期"
        prop="disableTime"
        :formatter="dateColumnFormatter"
        width="120"
      />
      <ElTableColumn label="显示顺序" prop="sort" width="100" />
      <ElTableColumn label="备注" prop="remark" min-width="150" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" fixed="right" width="140">
        <template #default="{ row }">
          <ElButton v-hasPermi="['oa:seal:update']" link type="primary" @click="handleForm(row.id)">
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['oa:seal:delete']"
            link
            type="danger"
            @click="handleDelete(row.id)"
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
  <!-- 添加或修改印章弹窗 -->
  <OaSealForm ref="formRef" @success="handleRefresh" />
  <!-- 印章详情弹窗 -->
  <OaSealDetail ref="detailRef" />
</template>
