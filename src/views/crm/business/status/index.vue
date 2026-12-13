<!-- 商机状态组列表页 -->
<script setup lang="ts">
import type { CrmBusinessStatusRespVO } from '@/api/crm/business/status'

import { deleteBusinessStatus, getBusinessStatusPage } from '@/api/crm/business/status'
import { dateTimeColumnFormatter } from '@/utils/date'

import BusinessStatusForm from './modules/form.vue'

defineOptions({ name: 'CrmBusinessStatus' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const list = ref<CrmBusinessStatusRespVO[]>([])
const total = ref(0)
const queryParams = reactive({
  pageNo: 1,
  pageSize: 10
})
const formRef = ref<InstanceType<typeof BusinessStatusForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBusinessStatusPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增或编辑商机状态组 */
function handleForm(type: string, id?: number) {
  formRef.value?.open(type, id)
}

/** 删除商机状态组 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteBusinessStatus(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {}
}

/** 初始化 */
onMounted(() => {
  handleRefresh()
})
</script>

<template>
  <DocAlert title="【商机】商机管理、商机状态" url="https://doc.iocoder.cn/crm/business/" />
  <DocAlert title="【通用】数据权限" url="https://doc.iocoder.cn/crm/permission/" />

  <!-- 搜索 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item>
        <el-button
          type="primary"
          plain
          @click="handleForm('create')"
          v-hasPermi="['crm:business-status:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <el-table-column label="状态组名" align="center" prop="name" />
      <el-table-column label="应用部门" align="center" prop="deptNames">
        <template #default="scope">
          <span v-if="scope.row?.deptNames?.length > 0">
            {{ scope.row.deptNames.join(' ') }}
          </span>
          <span v-else>全公司</span>
        </template>
      </el-table-column>
      <el-table-column label="创建人" align="center" prop="creator" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm('update', scope.row.id)"
            v-hasPermi="['crm:business-status:update']"
          >
            编辑
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['crm:business-status:delete']"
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

  <!-- 表单弹窗 -->
  <BusinessStatusForm ref="formRef" @success="handleRefresh" />
</template>
