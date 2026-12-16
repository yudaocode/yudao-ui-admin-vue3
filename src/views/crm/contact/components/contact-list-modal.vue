<!-- 联系人选择弹窗 -->
<script lang="ts" setup>
import type { FormInstance, TableInstance } from 'element-plus'

import type { CrmContactPageReqVO, CrmContactRespVO } from '@/api/crm/contact'

import { getContactPageByCustomer } from '@/api/crm/contact'
import { DICT_TYPE } from '@/utils/constants'

import ContactForm from './form.vue'

defineOptions({ name: 'ContactListModal' })

const props = defineProps<{
  customerId: number // 客户编号
}>()
const emit = defineEmits<{
  success: [contactIds: number[], contacts: CrmContactRespVO[]]
}>()

const message = useMessage()
const { push } = useRouter()

const dialogVisible = ref(false)
const loading = ref(true)
const total = ref(0)
const list = ref<CrmContactRespVO[]>([])
const queryFormRef = ref<FormInstance>()
const formLoading = ref(false)
const queryParams = reactive<CrmContactPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  name: undefined,
  customerId: props.customerId
})
const formRef = ref<InstanceType<typeof ContactForm>>()
const contactRef = ref<TableInstance>()

/** 打开弹窗 */
async function open() {
  dialogVisible.value = true
  queryParams.customerId = props.customerId // 解决 props.customerId 没更新到 queryParams 上的问题
  await handleRefresh()
}

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getContactPageByCustomer(queryParams)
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

/** 新增联系人 */
function handleForm() {
  formRef.value?.open('create')
}

/** 查看联系人详情 */
function handleDetail(id: number) {
  push({ name: 'CrmContactDetail', params: { id } })
}

/** 读取表格勾选的联系人行（表格数据源为 CrmContactRespVO） */
function getSelectedContactRows() {
  return contactRef.value!.getSelectionRows() as CrmContactRespVO[]
}

/** 提交选中的联系人 */
async function submitForm() {
  const contactIds = getSelectedContactRows().map((row) => row.id)
  if (contactIds.length === 0) {
    return message.error('未选择联系人')
  }
  dialogVisible.value = false
  emit('success', contactIds, getSelectedContactRows())
}

/** 供父组件打开弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="关联联系人">
    <!-- 搜索 -->
    <ContentWrap>
      <el-form
        ref="queryFormRef"
        :inline="true"
        :model="queryParams"
        class="-mb-15px"
        label-width="90px"
      >
        <el-form-item label="联系人名称" prop="name">
          <el-input
            v-model="queryParams.name"
            class="!w-240px"
            clearable
            placeholder="请输入联系人名称"
            @keyup.enter="handleQuery"
          />
        </el-form-item>
        <el-form-item>
          <el-button @click="handleQuery">
            <Icon class="mr-5px" icon="ep:search" />
            搜索
          </el-button>
          <el-button @click="handleReset">
            <Icon class="mr-5px" icon="ep:refresh" />
            重置
          </el-button>
          <el-button v-hasPermi="['crm:business:create']" type="primary" @click="handleForm()">
            <Icon class="mr-5px" icon="ep:plus" />
            新增
          </el-button>
        </el-form-item>
      </el-form>
    </ContentWrap>

    <!-- 列表 -->
    <ContentWrap class="mt-10px">
      <el-table
        ref="contactRef"
        v-loading="loading"
        :data="list"
        :show-overflow-tooltip="true"
        :stripe="true"
      >
        <el-table-column type="selection" width="55" />
        <el-table-column align="center" fixed="left" label="姓名" prop="name">
          <template #default="scope">
            <el-link :underline="false" type="primary" @click="handleDetail(scope.row.id)">
              {{ scope.row.name }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column align="center" label="手机号" prop="mobile" />
        <el-table-column align="center" label="职位" prop="post" />
        <el-table-column align="center" label="直属上级" prop="parentName" />
        <el-table-column align="center" label="是否关键决策人" min-width="100" prop="master">
          <template #default="scope">
            <DictTag :type="DICT_TYPE.INFRA_BOOLEAN_STRING" :value="scope.row.master" />
          </template>
        </el-table-column>
      </el-table>
      <!-- 分页 -->
      <Pagination
        v-model:limit="queryParams.pageSize"
        v-model:page="queryParams.pageNo"
        :total="total"
        @pagination="handleRefresh"
      />
    </ContentWrap>
    <template #footer>
      <el-button :disabled="formLoading" type="primary" @click="submitForm">确 定</el-button>
      <el-button @click="dialogVisible = false">取 消</el-button>
    </template>

    <!-- 表单弹窗：添加 -->
    <ContactForm ref="formRef" @success="handleRefresh" />
  </Dialog>
</template>
