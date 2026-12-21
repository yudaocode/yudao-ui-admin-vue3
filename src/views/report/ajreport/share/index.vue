<!-- 报表分享列表页 -->
<script lang="ts" setup>
import type { AjSharePageReqVO, AjShareRespVO } from '@/api/report/ajreport/share'
import type { FormInstance } from 'element-plus'

import { DICT_TYPE } from '@/utils/constants'
import { getIntDictOptions } from '@/utils/dict'
import { dateTimeColumnFormatter } from '@/utils/date'
import { checkPermi } from '@/utils/permission'
import { delayShare, deleteShare, deleteShareList, getSharePage } from '@/api/report/ajreport/share'
import { resolveShareUrl } from '@/views/report/ajreport/utils'
import { useClipboard } from '@/hooks/web/useClipboard'
import { Qrcode } from '@/components/qrcode'

defineOptions({ name: 'ReportAjShare' })

const message = useMessage()
const { t } = useI18n()
const { copy: copyText } = useClipboard()
const router = useRouter() // 路由：按部署路径补全分享链接

const loading = ref(true)
const total = ref(0)
const list = ref<AjShareRespVO[]>([])
const queryParams = reactive<AjSharePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  reportCode: undefined,
  reportName: undefined,
  validDays: undefined
})
const queryFormRef = ref<FormInstance>()

/** 刷新列表 */
async function handleRefresh() {
  loading.value = true
  try {
    const data = await getSharePage(queryParams)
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

/** 复制链接 */
async function handleCopyUrl(row: AjShareRespVO) {
  if (await copyText(resolveShareUrl(router, row.url))) {
    message.success('已将url路径复制至剪切板！')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 延期分享 */
async function handleDelay(row: AjShareRespVO, days: number) {
  await delayShare({ id: row.id!, validDays: days })
  message.success('延期成功！')
  await handleRefresh()
}

/** 删除分享 */
async function handleDelete(id: number) {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起删除
  await deleteShare(id)
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 更多操作 */
function handleCommand(command: string, row: AjShareRespVO) {
  switch (command) {
    case 'delay1':
      handleDelay(row, 1)
      break
    case 'delay7':
      handleDelay(row, 7)
      break
    case 'delay30':
      handleDelay(row, 30)
      break
    case 'delete':
      return handleDelete(row.id!)
  }
}

const checkedIds = ref<number[]>([])
/** 记录勾选的分享编号 */
function handleRowCheckboxChange(rows: AjShareRespVO[]) {
  checkedIds.value = rows.map((row) => row.id!)
}

/** 批量删除分享 */
async function handleDeleteBatch() {
  try {
    await message.delConfirm()
  } catch {
    return
  }
  // 发起批量删除
  await deleteShareList(checkedIds.value)
  checkedIds.value = []
  message.success(t('common.delSuccess'))
  // 刷新列表
  await handleRefresh()
}

/** 初始化 */
onMounted(handleRefresh)
</script>

<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <ElForm
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="84px"
    >
      <ElFormItem label="分享编码" prop="code">
        <ElInput
          v-model="queryParams.code"
          placeholder="请输入分享编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="报表编码" prop="reportCode">
        <ElInput
          v-model="queryParams.reportCode"
          placeholder="请输入报表编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="报表名称" prop="reportName">
        <ElInput
          v-model="queryParams.reportName"
          placeholder="请输入报表名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </ElFormItem>
      <ElFormItem label="有效期类型" prop="validDays">
        <ElSelect
          v-model="queryParams.validDays"
          placeholder="请选择有效期类型"
          clearable
          class="!w-240px"
        >
          <ElOption
            v-for="dict in getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)"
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
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:share:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </ElButton>
      </ElFormItem>
    </ElForm>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <ElTable v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <ElTableColumn type="selection" width="55" />
      <ElTableColumn
        label="报表编码"
        align="center"
        prop="reportCode"
        min-width="120"
        show-overflow-tooltip
      />
      <ElTableColumn
        label="报表名称"
        align="center"
        prop="reportName"
        min-width="120"
        show-overflow-tooltip
      />
      <ElTableColumn label="报表类型" align="center" prop="reportType" width="110">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.REPORT_AJ_REPORT_TYPE" :value="scope.row.reportType" />
        </template>
      </ElTableColumn>
      <ElTableColumn label="分享编码" align="center" prop="code" min-width="110" />
      <ElTableColumn label="有效期类型" align="center" prop="validDays" width="100">
        <template #default="scope">
          <DictTag :type="DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS" :value="scope.row.validDays" />
        </template>
      </ElTableColumn>
      <ElTableColumn
        label="过期时间"
        align="center"
        prop="expireTime"
        width="170"
        :formatter="dateTimeColumnFormatter"
      />
      <ElTableColumn
        label="分享链接"
        align="center"
        prop="url"
        min-width="220"
        show-overflow-tooltip
      >
        <template #default="scope">
          {{ resolveShareUrl(router, scope.row.url) }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="分享码" align="center" prop="passwordEnabled" width="90">
        <template #default="scope">
          {{ scope.row.passwordEnabled ? '已设置' : '未设置' }}
        </template>
      </ElTableColumn>
      <ElTableColumn label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <ElButton link type="primary" @click="handleCopyUrl(scope.row)">复制链接</ElButton>
          <!-- 二维码：内容同复制的链接，不含分享码；打开时才生成 -->
          <ElPopover trigger="click" placement="left" :width="192" :persistent="false">
            <template #reference>
              <ElButton link type="primary">二维码</ElButton>
            </template>
            <Qrcode :text="resolveShareUrl(router, scope.row.url)" :width="160" />
          </ElPopover>
          <ElDropdown
            @command="(command) => handleCommand(command, scope.row)"
            v-hasPermi="['report:aj:share:delay', 'report:aj:share:delete']"
          >
            <ElButton type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</ElButton>
            <template #dropdown>
              <ElDropdownMenu>
                <template v-if="checkPermi(['report:aj:share:delay'])">
                  <ElDropdownItem command="delay1">延期1天</ElDropdownItem>
                  <ElDropdownItem command="delay7">延期1周</ElDropdownItem>
                  <ElDropdownItem command="delay30">延期1月</ElDropdownItem>
                </template>
                <ElDropdownItem command="delete" v-if="checkPermi(['report:aj:share:delete'])">
                  删除
                </ElDropdownItem>
              </ElDropdownMenu>
            </template>
          </ElDropdown>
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
</template>
