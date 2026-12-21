<!-- 装修页面列表页 -->
<script setup lang="ts">
import type { FormInstance } from 'element-plus'

import type { DiyPagePageReqVO, DiyPageRespVO } from '@/api/mall/promotion/diy/page'

import { deleteDiyPage, getDiyPagePage } from '@/api/mall/promotion/diy/page'
import { dateTimeColumnFormatter } from '@/utils/date'

import DiyPageForm from './modules/form.vue'

defineOptions({ name: 'DiyPage' })

const message = useMessage()
const { t } = useI18n()
const { push } = useRouter()

const loading = ref(true)
const total = ref(0)
const list = ref<DiyPageRespVO[]>([])
const queryParams = reactive<DiyPagePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  createTime: [] as string[]
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof DiyPageForm>>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getDiyPagePage(queryParams)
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

/** 新增或编辑装修页面 */
function handleForm(id?: number) {
  formRef.value?.open(id)
}

/** 删除装修页面 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteDiyPage(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 打开装修页面 */
function handleDecorate(id: number) {
  push({ name: 'DiyPageDecorate', params: { id } })
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【营销】商城装修" url="https://doc.iocoder.cn/mall/diy/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <ElFormItem label="页面名称" prop="name">
        <ElInput
          v-model="queryParams.name"
          placeholder="请输入页面名称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          value-format="YYYY-MM-DD HH:mm:ss"
          type="daterange"
          start-placeholder="开始日期"
          end-placeholder="结束日期"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</ElButton>
        <ElButton @click="handleReset"><Icon icon="ep:refresh" class="mr-5px" /> 重置</ElButton>
        <ElButton
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['promotion:diy-page:create']"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :stripe="true" :show-overflow-tooltip="true">
      <ElTableColumn label="编号" align="center" prop="id" />
      <ElTableColumn label="预览图" align="center" prop="previewPicUrls">
        <template #default="scope">
          <ElImage
            class="h-40px max-w-40px"
            v-for="(url, index) in scope.row.previewPicUrls"
            :key="index"
            :src="url"
            :preview-src-list="scope.row.previewPicUrls"
            :initial-index="Number(index)"
            preview-teleported
          />
        </template>
      </ElTableColumn>
      <ElTableColumn label="页面名称" align="center" prop="name" />
      <ElTableColumn label="备注" align="center" prop="remark" />
      <ElTableColumn
        label="创建时间"
        align="center"
        prop="createTime"
        :formatter="dateTimeColumnFormatter"
        width="180px"
      />
      <ElTableColumn label="操作" align="center">
        <template #default="scope">
          <ElButton
            link
            type="primary"
            @click="handleDecorate(scope.row.id)"
            v-hasPermi="['promotion:diy-page:update']"
          >
            装修
          </ElButton>
          <ElButton
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['promotion:diy-page:update']"
          >
            编辑
          </ElButton>
          <ElButton
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['promotion:diy-page:delete']"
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
  <DiyPageForm ref="formRef" @success="handleRefresh" />
</template>
