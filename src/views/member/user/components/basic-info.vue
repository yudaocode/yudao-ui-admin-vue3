<script lang="ts" setup>
import type { MemberUserRespVO } from '@/api/member/user'

import { DescriptionsItemLabel } from '@/components/descriptions'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

withDefaults(defineProps<{ user: MemberUserRespVO; mode?: string }>(), {
  mode: 'member'
})
</script>

<template>
  <el-card shadow="never">
    <template #header>
      <slot name="header"></slot>
    </template>
    <el-row v-if="mode === 'member'">
      <el-col :span="4">
        <ElAvatar :size="140" :src="user.avatar || undefined" shape="square" />
      </el-col>
      <el-col :span="20">
        <el-descriptions :column="2">
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:user" label="用户名" />
            </template>
            {{ user.name || '空' }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:user" label="昵称" />
            </template>
            {{ user.nickname }}
          </el-descriptions-item>
          <el-descriptions-item label="手机号">
            <template #label>
              <DescriptionsItemLabel icon="ep:phone" label="手机号" />
            </template>
            {{ user.mobile }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:message" label="邮箱" />
            </template>
            {{ user.email || '空' }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="fa:mars-double" label="性别" />
            </template>
            <DictTag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="user.sex ?? 0" />
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:location" label="所在地" />
            </template>
            {{ user.areaName }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:position" label="注册 IP" />
            </template>
            {{ user.registerIp }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="fa:birthday-cake" label="生日" />
            </template>
            {{ user.birthday ? formatDateTime(user.birthday as any) : '空' }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:calendar" label="注册时间" />
            </template>
            {{ user.createTime ? formatDateTime(user.createTime as any) : '空' }}
          </el-descriptions-item>
          <el-descriptions-item>
            <template #label>
              <DescriptionsItemLabel icon="ep:calendar" label="最后登录时间" />
            </template>
            {{ user.loginDate ? formatDateTime(user.loginDate as any) : '空' }}
          </el-descriptions-item>
        </el-descriptions>
      </el-col>
    </el-row>
    <template v-if="mode === 'kefu'">
      <ElAvatar :size="140" :src="user.avatar || undefined" shape="square" />
      <el-descriptions :column="1" class="kefu-descriptions">
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:user" label="用户名" />
          </template>
          {{ user.name || '空' }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:user" label="昵称" />
          </template>
          {{ user.nickname }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:phone" label="手机号" />
          </template>
          {{ user.mobile }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:message" label="邮箱" />
          </template>
          {{ user.email || '空' }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="fa:mars-double" label="性别" />
          </template>
          <DictTag :type="DICT_TYPE.SYSTEM_USER_SEX" :value="user.sex ?? 0" />
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:location" label="所在地" />
          </template>
          {{ user.areaName }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:position" label="注册 IP" />
          </template>
          {{ user.registerIp }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="fa:birthday-cake" label="生日" />
          </template>
          {{ user.birthday ? formatDateTime(user.birthday as any) : '空' }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:calendar" label="注册时间" />
          </template>
          {{ user.createTime ? formatDateTime(user.createTime as any) : '空' }}
        </el-descriptions-item>
        <el-descriptions-item>
          <template #label>
            <DescriptionsItemLabel icon="ep:calendar" label="最后登录时间" />
          </template>
          {{ user.loginDate ? formatDateTime(user.loginDate as any) : '空' }}
        </el-descriptions-item>
      </el-descriptions>
    </template>
  </el-card>
</template>

<style lang="scss" scoped>
.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

::v-deep(.kefu-descriptions) {
  .el-descriptions__cell {
    display: flex;
    align-items: center;
    justify-content: space-between;

    .el-descriptions__label {
      display: block;
      width: 120px;
      text-align: left;
    }

    .el-descriptions__content {
      flex: 1;
      text-align: end;
    }
  }
}
</style>
