<!-- UReport2 报表列表页 -->
<script lang="ts" setup>
import type { UReport2FilePageReqVO, UReport2FileRespVO } from '@/api/report/ureport'
import type { FormInstance } from 'element-plus'

import { dateTimeColumnFormatter } from '@/utils/date'
import { deleteUReportFile, getUReportFilePage } from '@/api/report/ureport'

import UReportFrame from './modules/frame.vue'

defineOptions({ name: 'UReport' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<UReport2FileRespVO[]>([])
const queryParams = reactive<UReport2FilePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getUReportFilePage(queryParams)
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

const frameRef = ref<InstanceType<typeof UReportFrame>>()
/** 新建、设计、预览操作 */
function openFrame(type: 'design' | 'preview', name?: string) {
  frameRef.value?.open(type, name)
}

/** 删除 UReport2 报表模板 */
async function handleDelete(row: UReport2FileRespVO) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteUReportFile(row.id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="UReport2 报表" url="https://doc.iocoder.cn/report/ureport/" />

  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="报表名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入报表名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="openFrame('design')"
          v-hasPermi="['report:ureport:design']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新建
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list">
      <ElTableColumn label="报表名称" align="center" prop="name" min-width="200" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="更新时间"
        align="center"
        prop="updateTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn label="操作" align="center" width="200">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="openFrame('design', scope.row.name)"
            v-hasPermi="['report:ureport:design']"
          >
            设计
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="openFrame('preview', scope.row.name)"
            v-hasPermi="['report:ureport:query', 'report:ureport:design']"
          >
            预览
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row)"
            v-hasPermi="['report:ureport:design']"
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

  <!-- 设计器、预览弹窗 -->
  <UReportFrame ref="frameRef" @success="handleRefresh" />
</template>
