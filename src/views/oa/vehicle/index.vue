<!-- 车辆列表页 -->
<script setup lang="ts">
import type { OaVehicleRespVO } from '@/api/oa/vehicle'
import type { FormInstance } from 'element-plus'

import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteVehicle, getVehiclePage } from '@/api/oa/vehicle'
import { DeptSelect } from '@/views/system/dept/components'
import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions, getStringDictOptions } from '@/utils/dict'

import OaVehicleForm from './modules/oa-vehicle-form.vue'

defineOptions({ name: 'OaVehicle' })

const message = useMessage()
const { t } = useI18n()
const loading = ref(false)
const list = ref<OaVehicleRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  // 搜索参数
  pageNo: 1,
  pageSize: 10,
  no: '',
  name: '',
  category: '',
  deptId: undefined,
  status: undefined,
  type: undefined,
  brandModel: undefined,
  compulsoryInsuranceExpireTime: [],
  commercialInsuranceExpireTime: [],
  inspectionExpireTime: []
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof OaVehicleForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getVehiclePage(queryParams)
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

/** 新增或编辑车辆 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除车辆 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteVehicle(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <doc-alert
    title="【行政】会议室、车辆管理"
    url="https://doc.iocoder.cn/oa/administration/meeting-vehicle/"
  />
  <!-- 搜索 -->
  <ContentWrap>
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="120px"
    >
      <ElFormItem label="所属部门" prop="deptId">
        <DeptSelect v-model="queryParams.deptId" class="!w-240px" />
      </ElFormItem>
      <ElFormItem label="车牌号" prop="no">
        <ElInput
          v-model="queryParams.no"
          placeholder="请输入车牌号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="车辆名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入车辆名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="分类" prop="category">
        <ElSelect
          v-model="queryParams.category"
          placeholder="请选择分类"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getStringDictOptions(DICT_TYPE.OA_VEHICLE_CATEGORY)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="状态" prop="status">
        <ElSelect v-model="queryParams.status" placeholder="请选择状态" clearable class="!w-240px">
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.OA_VEHICLE_STATUS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="车型" prop="type">
        <ElInput
          v-model="queryParams.type"
          placeholder="请输入车型"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="品牌型号" prop="brandModel">
        <ElInput
          v-model="queryParams.brandModel"
          placeholder="请输入品牌型号"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="交强险到期时间" prop="compulsoryInsuranceExpireTime">
        <ElDatePicker
          v-model="queryParams.compulsoryInsuranceExpireTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="商业险到期时间" prop="commercialInsuranceExpireTime">
        <ElDatePicker
          v-model="queryParams.commercialInsuranceExpireTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="年检到期时间" prop="inspectionExpireTime">
        <ElDatePicker
          v-model="queryParams.inspectionExpireTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="datetimerange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" /> 重置</ElButton>
        <ElButton v-hasPermi="['oa:vehicle:create']" type="primary" plain @click="handleForm()">
          <Icon icon="ep:plus" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="所属部门" prop="deptName" min-width="140" show-overflow-tooltip />
      <ElTableColumn label="车牌号" prop="no" min-width="140" />
      <ElTableColumn label="车辆名称" prop="name" min-width="160" show-overflow-tooltip />
      <ElTableColumn label="状态" prop="status" width="100">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.OA_VEHICLE_STATUS" :value="row.status" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="车辆照片" prop="picUrl" width="100">
        <template #default="{ row }">
          <ElImage
            v-if="row.picUrl"
            :src="row.picUrl"
            :preview-src-list="[row.picUrl]"
            preview-teleported
            fit="cover"
            class="h-40px w-40px"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="车型" prop="type" min-width="100" show-overflow-tooltip />
      <ElTableColumn label="分类" prop="category" min-width="120">
        <template #default="{ row }">
          <dict-tag :type="DICT_TYPE.OA_VEHICLE_CATEGORY" :value="row.category" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="品牌型号" prop="brandModel" min-width="130" show-overflow-tooltip />
      <ElTableColumn label="座位数" prop="seatCount" width="90" />
      <ElTableColumn label="裸车价格（元）" prop="barePrice" width="140" />
      <ElTableColumn
        label="交强险到期时间"
        prop="compulsoryInsuranceExpireTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="商业险到期时间"
        prop="commercialInsuranceExpireTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn
        label="年检到期时间"
        prop="inspectionExpireTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="显示顺序" prop="sort" width="100" />
      <ElTableColumn label="备注" prop="remark" min-width="180" show-overflow-tooltip />
      <ElTableColumn
        label="创建时间"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180"
      />
      <ElTableColumn label="操作" fixed="right" width="160">
        <template #default="{ row }">
          <ElButton
            v-hasPermi="['oa:vehicle:update']"
            link
            type="primary"
            @click="handleForm(row.id)"
          >
            修改
          </ElButton>
          <ElButton
            v-hasPermi="['oa:vehicle:delete']"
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

  <!-- 新增和修改表单 -->
  <OaVehicleForm ref="formRef" @success="handleRefresh" />
</template>
