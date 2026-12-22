<script lang="ts" setup>
import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'
import type { MailLogRespVO } from '@/api/system/mail/log'

import { getSimpleMailAccountList } from '@/api/system/mail/account'
import { getMailLog } from '@/api/system/mail/log'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

defineOptions({ name: 'SystemMailLogDetail' })

const dialogVisible = ref(false)
const detailLoading = ref(false)
const detailData = ref<Partial<MailLogRespVO>>({})
const accountList = ref<MailAccountSimpleRespVO[]>([])

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  detailLoading.value = true
  try {
    detailData.value = {}
    detailData.value = await getMailLog(id)
    // 加载邮箱账号选项
    accountList.value = await getSimpleMailAccountList()
  } catch (error) {
    dialogVisible.value = false
    throw error
  } finally {
    detailLoading.value = false
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" :max-height="500" :scroll="true" title="邮件日志详情" width="800">
    <ElDescriptions v-loading="detailLoading" :column="1" border>
      <ElDescriptionsItem label="日志主键" min-width="120">
        {{ detailData.id }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="邮箱账号">
        {{ accountList.find((account) => account.id === detailData.accountId)?.mail }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="邮件模板">
        {{ detailData.templateId }} | {{ detailData.templateCode }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="模版发送人名称">
        {{ detailData.templateNickname }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="接收用户">
        <span v-if="detailData.userType && detailData.userId">
          <DictTag :type="DICT_TYPE.USER_TYPE" :value="detailData.userType" />
          ({{ detailData.userId }})
        </span>
        <span v-else>无</span>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="接收信息">
        <div>
          <div v-if="detailData.toMails && detailData.toMails.length > 0">
            收件：
            <span v-for="(mail, index) in detailData.toMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.toMails.length - 1">、</span>
            </span>
          </div>
          <div v-if="detailData.ccMails && detailData.ccMails.length > 0">
            抄送：
            <span v-for="(mail, index) in detailData.ccMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.ccMails.length - 1">、</span>
            </span>
          </div>
          <div v-if="detailData.bccMails && detailData.bccMails.length > 0">
            密送：
            <span v-for="(mail, index) in detailData.bccMails" :key="mail">
              {{ mail }}<span v-if="Number(index) < detailData.bccMails.length - 1">、</span>
            </span>
          </div>
        </div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="邮件标题">
        {{ detailData.templateTitle }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="邮件内容">
        <div v-dompurify-html="detailData.templateContent"></div>
      </ElDescriptionsItem>
      <ElDescriptionsItem label="邮件参数">
        {{ detailData.templateParams }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="创建时间">
        {{ formatDateTime(detailData.createTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送状态">
        <DictTag
          v-if="detailData.sendStatus !== undefined"
          :type="DICT_TYPE.SYSTEM_MAIL_SEND_STATUS"
          :value="detailData.sendStatus"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送时间">
        {{ formatDateTime(detailData.sendTime) }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送返回的消息编号">
        {{ detailData.sendMessageId }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="发送异常">
        {{ detailData.sendException }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
