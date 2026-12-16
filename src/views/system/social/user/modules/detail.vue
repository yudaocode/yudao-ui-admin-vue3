<script lang="ts" setup>
import type { SocialUserRespVO } from '@/api/system/social/user'

import { getSocialUser } from '@/api/system/social/user'
import { DICT_TYPE } from '@/utils/constants'

const dialogVisible = ref(false)
const detailData = ref({} as SocialUserRespVO)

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
    <el-descriptions :column="1" border>
      <el-descriptions-item label="社交平台" min-width="160">
        <DictTag :type="DICT_TYPE.SYSTEM_SOCIAL_TYPE" :value="detailData.type" />
      </el-descriptions-item>
      <el-descriptions-item label="用户昵称" min-width="120">
        {{ detailData.nickname }}
      </el-descriptions-item>
      <el-descriptions label="用户头像" min-width="120">
        <el-image :src="detailData.avatar" class="h-30px w-30px" />
      </el-descriptions>
      <el-descriptions-item label="社交 token" min-width="120">
        {{ detailData.token }}
      </el-descriptions-item>
      <el-descriptions-item label="原始 Token 数据" min-width="120">
        <el-input
          v-model="detailData.rawTokenInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="原始 User 数据" min-width="120">
        <el-input
          v-model="detailData.rawUserInfo"
          :autosize="{ maxRows: 20 }"
          :readonly="true"
          type="textarea"
        />
      </el-descriptions-item>
      <el-descriptions-item label="最后一次的认证 code" min-width="120">
        {{ detailData.code }}
      </el-descriptions-item>
      <el-descriptions-item label="最后一次的认证 state" min-width="120">
        {{ detailData.state }}
      </el-descriptions-item>
    </el-descriptions>
  </Dialog>
</template>
