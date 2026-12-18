<!-- 公众号粉丝列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { MpTagSimpleRespVO } from '@/api/mp/tag'
import type { MpUserPageReqVO, MpUserRespVO } from '@/api/mp/user'

import { ref } from 'vue'

import { getSimpleTagList } from '@/api/mp/tag'
import { getUserPage, syncUser } from '@/api/mp/user'
import { dateTimeColumnFormatter } from '@/utils/date'
import { WxAccountSelect } from '@/views/mp/components/wx-account-select'

import UserForm from './modules/form.vue'

defineOptions({ name: 'MpUser' })
const emit = defineEmits<{
  change: [
    data: {
      multipleSelection: any[]
      total: number
      queryParams: object
    }
  ]
}>()

const message = useMessage()

const isDialog = ref(false) // 是不是弹窗调用
const loading = ref(true)
const total = ref(0)
const list = ref<MpUserRespVO[]>([])
const multipleSelection = ref<String[]>([])
const queryParams = reactive<MpUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  accountId: -1,
  openid: '',
  nickname: ''
})
const queryFormRef = ref<FormInstance>()
const formRef = ref<InstanceType<typeof UserForm>>()
const tagList = ref<MpTagSimpleRespVO[]>([])

/** 切换公众号 */
function onAccountChanged(id: number) {
  queryParams.accountId = id
  queryParams.pageNo = 1
  handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  try {
    multipleSelection.value = []
    loading.value = true
    const data = await getUserPage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索列表 */
function handleQuery() {
  if (queryParams.accountId === -1) {
    return // 未选中公众号时不查询
  }
  queryParams.pageNo = 1
  handleRefresh()
  if (isDialog.value) {
    emitChange()
  }
}

/** 重置搜索条件 */
function handleReset() {
  const accountId = queryParams.accountId
  queryFormRef.value?.resetFields()
  queryParams.accountId = accountId
  handleQuery()
}

/** 编辑公众号粉丝 */
function handleForm(id: number) {
  formRef.value?.open(id)
}

/** 同步公众号粉丝 */
async function handleSync() {
  try {
    await message.confirm('是否确认同步粉丝？')
    await syncUser(queryParams.accountId)
    message.success('开始从微信公众号同步粉丝信息，同步需要一段时间，建议稍后再查询')
    await handleRefresh()
  } catch {}
}

/** 通知弹窗调用方当前勾选与查询条件 */
function emitChange() {
  emit('change', { multipleSelection: multipleSelection.value, total: total.value, queryParams })
}

/** 记录勾选的粉丝 */
function handleSelectionChange(val: any[]) {
  multipleSelection.value = val
  if (isDialog.value) {
    emitChange()
  }
}

/** 初始化 */
onMounted(async () => {
  tagList.value = await getSimpleTagList()
})

/** 供父组件打开粉丝选择列表 */
defineExpose({
  open: (accountId: number) => {
    onAccountChanged(accountId)
    isDialog.value = true
  }
})
</script>

<template>
  <DocAlert title="公众号粉丝" url="https://doc.iocoder.cn/mp/user/" />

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
        <WxAccountSelect @change="onAccountChanged" :modelValue="queryParams.accountId" />
      </el-form-item>
      <el-form-item label="用户标识" prop="openid">
        <el-input
          v-model="queryParams.openid"
          placeholder="请输入用户标识"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item label="昵称" prop="nickname">
        <el-input
          v-model="queryParams.nickname"
          placeholder="请输入昵称"
          clearable
          @keyup.enter="handleQuery"
          class="!w-240px"
        />
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"> <Icon icon="ep:search" />搜索 </el-button>
        <el-button @click="handleReset"> <Icon icon="ep:refresh" />重置 </el-button>
        <el-button
          type="success"
          plain
          @click="handleSync"
          v-hasPermi="['mp:user:sync']"
          :disabled="queryParams.accountId === -1"
        >
          <Icon icon="ep:refresh" class="mr-5px" /> 同步
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleSelectionChange">
      <el-table-column type="selection" width="55" v-if="isDialog" />
      <el-table-column label="编号" align="center" prop="id" />
      <el-table-column label="用户标识" align="center" prop="openid" width="260" />
      <el-table-column label="用户头像" min-width="80px" prop="headImageUrl">
        <template #default="scope">
          <el-avatar :src="scope.row.headImageUrl" />
        </template>
      </el-table-column>
      <el-table-column label="昵称" align="center" prop="nickname" />
      <el-table-column label="备注" align="center" prop="remark" />
      <el-table-column label="标签" align="center" prop="tagIds" width="200">
        <template #default="scope">
          <span v-for="(tagId, index) in scope.row.tagIds" :key="index">
            <el-tag>{{ tagList.find((tag) => tag.tagId === tagId)?.name }} </el-tag>&nbsp;
          </span>
        </template>
      </el-table-column>
      <el-table-column label="订阅状态" align="center" prop="subscribeStatus">
        <template #default="scope">
          <el-tag v-if="scope.row.subscribeStatus === 0" type="success">已订阅</el-tag>
          <el-tag v-else type="danger">未订阅</el-tag>
        </template>
      </el-table-column>
      <el-table-column
        label="订阅时间"
        align="center"
        prop="subscribeTime"
        width="180"
        :formatter="dateTimeColumnFormatter"
      />
      <el-table-column label="操作" align="center">
        <template #default="scope">
          <el-button
            type="primary"
            link
            @click="handleForm(scope.row.id)"
            v-hasPermi="['mp:user:update']"
          >
            修改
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

  <!-- 表单弹窗：修改 -->
  <UserForm ref="formRef" @success="handleRefresh" />
</template>
