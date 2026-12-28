<script lang="ts" setup>
import type { SocialUserRespVO } from '@/api/system/social/user'

import { getSocialUser } from '@/api/system/social/user'
import { DICT_TYPE } from '@/utils/constants'

const dialogVisible = ref(false)
const detailData = ref<Partial<SocialUserRespVO>>({})

/** 打开弹窗 */
async function open(id: number) {
  dialogVisible.value = true
  try {
    detailData.value = await getSocialUser(id)
  } catch (error) {
    dialogVisible.value = false
    throw error
  }
}

/** 供父组件打开详情弹窗 */
defineExpose({ open })
</script>

<template>
  <Dialog v-model="dialogVisible" title="详情" width="800">
    <ElDescriptions :column="1" border>
      <ElDescriptionsItem label="社交平台" min-width="160">
        <DictTag
          v-if="detailData.type !== undefined"
          :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE"
          :value="detailData.type"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户昵称" min-width="120">
        {{ detailData.nickname }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="用户头像" min-width="120">
        <ElImage :src="detailData.avatar" class="h-30px w-30px" />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="社交 token" min-width="120">
        {{ detailData.token }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="原始 Token 数据" min-width="120">
        <ElInput
          v-model="detailData.rawTokenInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="原始 User 数据" min-width="120">
        <ElInput
          v-model="detailData.rawUserInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </ElDescriptionsItem>
      <ElDescriptionsItem label="最后一次的认证 code" min-width="120">
        {{ detailData.code }}
      </ElDescriptionsItem>
      <ElDescriptionsItem label="最后一次的认证 state" min-width="120">
        {{ detailData.state }}
      </ElDescriptionsItem>
    </ElDescriptions>
  </Dialog>
</template>
