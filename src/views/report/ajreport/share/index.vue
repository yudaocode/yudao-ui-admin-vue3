<template>
  <ContentWrap>
    <!-- 搜索工作栏 -->
    <el-form
      class="-mb-15px"
      :model="queryParams"
      ref="queryFormRef"
      :inline="true"
      label-width="84px"
    >
      <el-form-item label="分享编码" prop="code">
        <el-input
          v-model="queryParams.code"
          placeholder="请输入分享编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="报表编码" prop="reportCode">
        <el-input
          v-model="queryParams.reportCode"
          placeholder="请输入报表编码"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="报表名称" prop="reportName">
        <el-input
          v-model="queryParams.reportName"
          placeholder="请输入报表名称"
          clearable
          class="!w-240px"
          @keyup.enter="handleQuery"
        />
      </el-form-item>
      <el-form-item label="有效期类型" prop="validDays">
        <el-select
          v-model="queryParams.validDays"
          placeholder="请选择有效期类型"
          clearable
          class="!w-240px"
        >
          <el-option
            v-for="dict in getIntDictOptions(DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS)"
            :key="dict.value"
            :label="dict.label"
            :value="dict.value"
          />
        </el-select>
      </el-form-item>
      <el-form-item>
        <el-button @click="handleQuery"><Icon icon="ep:search" class="mr-5px" /> 搜索</el-button>
        <el-button @click="resetQuery"><Icon icon="ep:refresh" class="mr-5px" /> 重置</el-button>
        <el-button
          type="danger"
          plain
          :disabled="checkedIds.length === 0"
          @click="handleDeleteBatch"
          v-hasPermi="['report:aj:share:delete']"
        >
          <Icon icon="ep:delete" class="mr-5px" /> 批量删除
        </el-button>
      </el-form-item>
    </el-form>
  </ContentWrap>

  <!-- 列表 -->
  <ContentWrap>
    <el-table v-loading="loading" :data="list" @selection-change="handleRowCheckboxChange">
      <el-table-column type="selection" width="55" />
      <el-table-column
        label="报表编码"
        align="center"
        prop="reportCode"
        min-width="120"
        show-overflow-tooltip
      />
      <el-table-column
        label="报表名称"
        align="center"
        prop="reportName"
        min-width="120"
        show-overflow-tooltip
      />
      <el-table-column label="报表类型" align="center" prop="reportType" width="110">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.REPORT_AJ_REPORT_TYPE" :value="scope.row.reportType" />
        </template>
      </el-table-column>
      <el-table-column label="分享编码" align="center" prop="code" min-width="110" />
      <el-table-column label="有效期类型" align="center" prop="validDays" width="100">
        <template #default="scope">
          <dict-tag :type="DICT_TYPE.REPORT_AJ_SHARE_VALID_DAYS" :value="scope.row.validDays" />
        </template>
      </el-table-column>
      <el-table-column
        label="过期时间"
        align="center"
        prop="expireTime"
        width="170"
        :formatter="dateFormatter"
      />
      <el-table-column
        label="分享链接"
        align="center"
        prop="url"
        min-width="220"
        show-overflow-tooltip
      >
        <template #default="scope">
          {{ resolveShareUrl(router, scope.row.url) }}
        </template>
      </el-table-column>
      <el-table-column label="分享码" align="center" prop="passwordEnabled" width="90">
        <template #default="scope">
          {{ scope.row.passwordEnabled ? '已设置' : '未设置' }}
        </template>
      </el-table-column>
      <el-table-column label="操作" align="center" width="220" fixed="right">
        <template #default="scope">
          <el-button link type="primary" @click="handleCopyUrl(scope.row)">复制链接</el-button>
          <!-- 二维码：内容同复制的链接，不含分享码；打开时才生成 -->
          <el-popover trigger="click" placement="left" :width="192" :persistent="false">
            <template #reference>
              <el-button link type="primary">二维码</el-button>
            </template>
            <Qrcode :text="resolveShareUrl(router, scope.row.url)" :width="160" />
          </el-popover>
          <el-dropdown
            @command="(command) => handleCommand(command, scope.row)"
            v-hasPermi="['report:aj:share:delay', 'report:aj:share:delete']"
          >
            <el-button type="primary" link><Icon icon="ep:d-arrow-right" /> 更多</el-button>
            <template #dropdown>
              <el-dropdown-menu>
                <template v-if="checkPermi(['report:aj:share:delay'])">
                  <el-dropdown-item command="delay1">延期1天</el-dropdown-item>
                  <el-dropdown-item command="delay7">延期1周</el-dropdown-item>
                  <el-dropdown-item command="delay30">延期1月</el-dropdown-item>
                </template>
                <el-dropdown-item command="delete" v-if="checkPermi(['report:aj:share:delete'])">
                  删除
                </el-dropdown-item>
              </el-dropdown-menu>
            </template>
          </el-dropdown>
        </template>
      </el-table-column>
    </el-table>
    <!-- 分页 -->
    <Pagination
      :total="total"
      v-model:page="queryParams.pageNo"
      v-model:limit="queryParams.pageSize"
      @pagination="getList"
    />
  </ContentWrap>
</template>
<script lang="ts" setup>
import { DICT_TYPE, getIntDictOptions } from '@/utils/dict'
import { dateFormatter } from '@/utils/formatTime'
import { checkPermi } from '@/utils/permission'
import type { AjSharePageReqVO, AjShareRespVO } from '@/api/report/ajreport/share'
import { delayShare, deleteShare, deleteShareList, getSharePage } from '@/api/report/ajreport/share'
import { resolveShareUrl } from '../utils/constants'
import { useClipboard } from '@/hooks/web/useClipboard'
import { Qrcode } from '@/components/Qrcode'

defineOptions({ name: 'ReportAjShare' })

const message = useMessage() // 消息弹窗
const { t } = useI18n() // 国际化
const { copy: copyText } = useClipboard() // 复制到剪贴板
const router = useRouter() // 路由：按部署路径补全分享链接

const loading = ref(true) // 列表的加载中
const total = ref(0) // 列表的总页数
const list = ref<AjShareRespVO[]>([]) // 列表的数据
const queryParams = reactive<AjSharePageReqVO>({
  pageNo: 1,
  pageSize: 10,
  code: undefined,
  reportCode: undefined,
  reportName: undefined,
  validDays: undefined
})
const queryFormRef = ref() // 搜索的表单

/** 查询分享列表 */
const getList = async () => {
  loading.value = true
  try {
    const data = await getSharePage(queryParams)
    list.value = data.list
    total.value = data.total
  } finally {
    loading.value = false
  }
}

/** 搜索按钮操作 */
const handleQuery = () => {
  queryParams.pageNo = 1
  getList()
}

/** 重置按钮操作 */
const resetQuery = () => {
  queryFormRef.value.resetFields()
  handleQuery()
}

/** 复制链接 */
const handleCopyUrl = async (row: AjShareRespVO) => {
  if (await copyText(resolveShareUrl(router, row.url))) {
    message.success('已将url路径复制至剪切板！')
  } else {
    message.error('复制失败，请手动复制')
  }
}

/** 延期 */
const handleDelay = async (row: AjShareRespVO, days: number) => {
  await delayShare({ id: row.id!, validDays: days })
  message.success('延期成功！')
  await getList()
}

/** 删除按钮操作 */
const handleDelete = async (id: number) => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起删除
    await deleteShare(id)
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 更多操作 */
const handleCommand = (command: string, row: AjShareRespVO) => {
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
      handleDelete(row.id!)
      break
  }
}

/** 批量删除按钮操作 */
const checkedIds = ref<number[]>([])
const handleRowCheckboxChange = (rows: AjShareRespVO[]) => {
  checkedIds.value = rows.map((row) => row.id!)
}

const handleDeleteBatch = async () => {
  try {
    // 删除的二次确认
    await message.delConfirm()
    // 发起批量删除
    await deleteShareList(checkedIds.value)
    checkedIds.value = []
    message.success(t('common.delSuccess'))
    // 刷新列表
    await getList()
  } catch {}
}

/** 初始化 **/
onMounted(() => {
  getList()
})
</script>
