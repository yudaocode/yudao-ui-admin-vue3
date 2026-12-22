<!-- 分销用户列表页 -->
<script lang="ts" setup>
import type { FormInstance } from 'element-plus'

import type { BrokerageUserPageReqVO, BrokerageUserRespVO } from '@/api/mall/trade/brokerage/user'

import {
  clearBindUser,
  getBrokerageUserPage,
  updateBrokerageEnabled
} from '@/api/mall/trade/brokerage/user'
import { fenToYuanFormatter } from '@/utils'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'

import BrokerageUserCreateForm from './modules/create-form.vue'
import BrokerageOrderListDialog from './modules/order-list-dialog.vue'
import BrokerageUserUpdateForm from './modules/update-form.vue'
import BrokerageUserListDialog from './modules/user-list-dialog.vue'

defineOptions({ name: 'TradeBrokerageUser' })

const message = useMessage()

const loading = ref(true)
const total = ref(0)
const list = ref<BrokerageUserRespVO[]>([])
const queryParams = reactive<BrokerageUserPageReqVO>({
  pageNo: 1,
  pageSize: 10,
  bindUserId: undefined,
  brokerageEnabled: true,
  createTime: []
})
const queryFormRef = ref<FormInstance>()
const listDialogRef = ref<InstanceType<typeof BrokerageUserListDialog>>()
const orderDialogRef = ref<InstanceType<typeof BrokerageOrderListDialog>>()
const updateFormRef = ref<InstanceType<typeof BrokerageUserUpdateForm>>()
const createFormRef = ref<InstanceType<typeof BrokerageUserCreateForm>>()
const canOpenUserList = computed(
  () =>
    checkPermi(['trade:brokerage-user:user-query']) && checkPermi(['trade:brokerage-user:query'])
)
const canOpenOrderList = computed(
  () =>
    checkPermi(['trade:brokerage-user:order-query']) && checkPermi(['trade:brokerage-record:query'])
)

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getBrokerageUserPage(queryParams)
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

/** 处理更多操作 */
function handleCommand(command: string, row: BrokerageUserRespVO) {
  switch (command) {
    case 'openBrokerageUserTable':
      openBrokerageUserTable(row.id)
      break
    case 'openBrokerageOrderTable':
      openBrokerageOrderTable(row.id)
      break
    case 'openUpdateBindUserForm':
      openUpdateBindUserForm(row)
      break
    case 'handleClearBindUser':
      return handleClearBindUser(row)
  }
}

/** 打开推广人列表 */
function openBrokerageUserTable(id: number) {
  listDialogRef.value!.open(id)
}

/** 打开推广订单列表 */
function openBrokerageOrderTable(id: number) {
  orderDialogRef.value!.open(id)
}

/** 打开表单：修改上级推广人 */
function openUpdateBindUserForm(row: BrokerageUserRespVO) {
  updateFormRef.value!.open(row)
}

/** 创建分销员 */
function openCreateUserForm() {
  createFormRef.value?.open()
}

/** 清除上级推广人 */
async function handleClearBindUser(row: BrokerageUserRespVO) {
  try {
    await message.confirm(`确认要清除"${row.nickname}"的上级推广人吗？`)
  } catch {
    return
  }
  // 发起修改
  await clearBindUser({ id: row.id })
  message.success('清除成功')
  // 刷新列表
  await handleRefresh()
}

/** 推广资格：开通/关闭 */
async function handleBrokerageEnabledChange(row: BrokerageUserRespVO) {
  const text = row.brokerageEnabled ? '开通' : '关闭'
  try {
    await message.confirm(`确认要${text}"${row.nickname}"的推广资格吗？`)
    // 发起修改
    await updateBrokerageEnabled({ id: row.id, enabled: row.brokerageEnabled })
  } catch {
    // 异常时，需要重置回之前的值
    row.brokerageEnabled = !row.brokerageEnabled
    return
  }
  message.success(text + '成功')
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <DocAlert title="【交易】分销返佣" url="https://doc.iocoder.cn/mall/trade-brokerage/" />

  <ContentWrap>
    <!-- 搜索 -->
    <ElForm
      ref="queryFormRef"
      :inline="true"
      :model="queryParams"
      class="-mb-15px"
      label-width="85px"
    >
      <ElFormItem label="推广员编号" prop="bindUserId">
        <ElInput
          v-model="queryParams.bindUserId"
          class="!w-240px"
          clearable
          placeholder="请输入推广员编号"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="推广资格" prop="brokerageEnabled">
        <ElSelect
          v-model="queryParams.brokerageEnabled"
          class="!w-240px"
          clearable
          placeholder="请选择推广资格"
        >
          <ElOption :value="true" label="有" />
          <ElOption :value="false" label="无" />
        </ElSelect>
      </ElFormItem>
      <ElFormItem label="创建时间" prop="createTime">
        <ElDatePicker
          v-model="queryParams.createTime"
          :default-time="[new Date('1 00:00:00'), new Date('1 23:59:59')]"
          class="!w-240px"
          end-placeholder="结束日期"
          start-placeholder="开始日期"
          type="daterange"
          value-format="YYYY-MM-DD HH:mm:ss"
        />
      </ElFormItem>
      <ElFormItem>
        <ElButton @click="handleQuery">
          <Icon class="mr-5px" icon="ep:search" />
          搜索
        </ElButton>
        <ElButton @click="handleReset">
          <Icon class="mr-5px" icon="ep:refresh" />
          重置
        </ElButton>
        <ElButton
          v-hasPermi="['trade:brokerage-user:create']"
          plain
          type="primary"
          @click="openCreateUserForm"
        >
          <Icon class="mr-5px" icon="ep:plus" />
          新增
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" :show-overflow-tooltip="true" :stripe="true">
      <ElTableColumn align="center" label="用户编号" min-width="80px" prop="id" />
      <ElTableColumn align="center" label="头像" prop="avatar" width="70px">
        <template #default="scope">
          <ElAvatar :src="scope.row.avatar" />
        </template>
      </ElTableColumn>
      <ElTableColumn align="center" label="昵称" min-width="80px" prop="nickname" />
      <ElTableColumn align="center" label="推广人数" prop="brokerageUserCount" width="80px" />
      <ElTableColumn
        align="center"
        label="推广订单数量"
        min-width="110px"
        prop="brokerageOrderCount"
      />
      <ElTableColumn
        :formatter="fenToYuanFormatter"
        align="center"
        label="推广订单金额"
        min-width="110px"
        prop="brokerageOrderPrice"
      />
      <ElTableColumn
        :formatter="fenToYuanFormatter"
        align="center"
        label="已提现金额"
        min-width="100px"
        prop="withdrawPrice"
      />
      <ElTableColumn align="center" label="已提现次数" min-width="100px" prop="withdrawCount" />
      <ElTableColumn
        :formatter="fenToYuanFormatter"
        align="center"
        label="未提现金额"
        min-width="100px"
        prop="price"
      />
      <ElTableColumn
        :formatter="fenToYuanFormatter"
        align="center"
        label="冻结中佣金"
        min-width="100px"
        prop="frozenPrice"
      />
      <ElTableColumn align="center" label="推广资格" min-width="80px" prop="brokerageEnabled">
        <template #default="scope">
          <ElSwitch
            v-model="scope.row.brokerageEnabled"
            :disabled="!checkPermi(['trade:brokerage-user:update-brokerage-enable'])"
            active-text="有"
            inactive-text="无"
            inline-prompt
            @change="handleBrokerageEnabledChange(scope.row)"
          />
        </template>
      </ElTableColumn>
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="成为推广员时间"
        prop="brokerageTime"
        width="180px"
      />
      <ElTableColumn align="center" label="上级推广员编号" prop="bindUserId" width="150px" />
      <ElTableColumn
        :formatter="dateTimeColumnFormatter"
        align="center"
        label="推广员绑定时间"
        prop="bindUserTime"
        width="180px"
      />
      <ElTableColumn align="center" fixed="right" label="操作" width="150px">
        <template #default="scope">
          <ElDropdown
            v-if="
              canOpenUserList ||
              canOpenOrderList ||
              checkPermi(['trade:brokerage-user:update-bind-user']) ||
              (scope.row.bindUserId && checkPermi(['trade:brokerage-user:clear-bind-user']))
            "
            @command="(command) => handleCommand(command, scope.row)"
          >
            <ElButton link type="primary">
              <Icon icon="ep:d-arrow-right" />
              更多
            </ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <ElDropdownItem v-if="canOpenUserList" command="openBrokerageUserTable">
                  推广人
                </ElDropdownItem>
                <ElDropdownItem v-if="canOpenOrderList" command="openBrokerageOrderTable">
                  推广订单
                </ElDropdownItem>
                <ElDropdownItem
                  v-if="checkPermi(['trade:brokerage-user:update-bind-user'])"
                  command="openUpdateBindUserForm"
                >
                  修改上级推广人
                </ElDropdownItem>
                <ElDropdownItem
                  v-if="
                    scope.row.bindUserId && checkPermi(['trade:brokerage-user:clear-bind-user'])
                  "
                  command="handleClearBindUser"
                >
                  清除上级推广人
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
        </template>
      </ElTableColumn>
    </ElTable>
    <!-- 分页 -->
    <Pagination
      v-model:limit="queryParams.pageSize"
      v-model:page="queryParams.pageNo"
      :total="total"
      @pagination="handleRefresh"
    />
  </ContentWrap>
  <!-- 修改上级推广人表单 -->
  <BrokerageUserUpdateForm ref="updateFormRef" @success="handleRefresh" />
  <!-- 推广人列表 -->
  <BrokerageUserListDialog ref="listDialogRef" />
  <!-- 推广订单列表 -->
  <BrokerageOrderListDialog ref="orderDialogRef" />
  <!-- 创建分销员 -->
  <BrokerageUserCreateForm ref="createFormRef" @success="handleRefresh" />
</template>
