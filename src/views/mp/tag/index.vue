<!-- 公众号标签列表页 -->
<script lang="ts" setup>
import type { MpTagPageReqVO, MpTagRespVO } from '@/api/mp/tag'

import { deleteTag, getTagPage, syncTag } from '@/api/mp/tag'
import { dateTimeColumnFormatter } from '@/utils/date'
import { WxAccountSelect } from '@/views/mp/components/wx-account-select'

import TagForm from './modules/form.vue'

defineOptions({ name: 'MpTag' })

const message = useMessage()
const { t } = useI18n()

const loading = ref(true)
const total = ref(0)
const list = ref<MpTagRespVO[]>([])
const queryParams = reactive<MpTagPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountId: -1
})
const formRef = ref<InstanceType<typeof TagForm>>()

/** 切换公众号 */
function onAccountChanged(id: number) {
  queryParams.accountId = id
  queryParams.pageNo = 1
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  try {
    loading.value = true
    const data = await getTagPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 新增或编辑公众号标签 */
function handleForm(id?: number) {
  formRef.value?.open(id, queryParams.accountId)
}

/** 删除公众号标签 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
    // 发起删除
    await deleteTag(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await handleRefresh()
  } catch {
    //
  }
}

/** 同步公众号标签 */
async function handleSync() {
  try {
    await message.confirm('是否确认同步标签？')
    await syncTag(queryParams.accountId)
    message.success('同步标签成功')
    await handleRefresh()
  } catch {
    //
  }
}
</script>

<template>
  <DocAlert title="公众号标签" url="https://doc.iocoder.cn/mp/tag/" />

  <!-- 搜索工作栏 -->
  <ContentWrap>
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="68px"
    >
      <el-form-item label="公众号" prop="accountId">
        <WxAccountSelect @change="onAccountChanged" />
      </el-form-item>
      <el-form-item>
        <el-button
          type="primary"
          plain
          @click="handleForm()"
          v-hasPermi="['mp:tag:create']"
          :disabled="queryParams.accountId === -1"
        >
          <Icon icon="ep:plus" class="mr-5px" /> 新增
        </el-button>
        <el-button
          type="success"
          plain
          @click="handleSync"
          v-hasPermi="['mp:tag:sync']"
          :disabled="queryParams.accountId === -1"
        >
          <Icon icon="ep:refresh" class="mr-5px" /> 同步
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list">
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="标签名称" align="center" prop="name" />
      <el-table-column label="粉丝数" align="center" prop="count" />
      <el-table-column
        label="创建时间"
        align="center"
        prop="createTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            link
            type="primary"
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mp:tag:update']"
          >
            修改
          </el-button>
          <el-button
            link
            type="danger"
            @click="handleDelete(scope.row.id)"
            v-hasPermi="['mp:tag:delete']"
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
  <TagForm ref="formRef" @success="handleRefresh" />
</template>
