<script lang="ts" setup>
import { UserSelect } from '@/views/system/user/components'
import { RoleSelect } from '@/views/system/role/components'
import { AJ_VIEW_SCOPE } from '@/utils/constants'

/**
 * 报表的「可见范围」表单项（数据报表、大屏的新增/编辑表单共用）：
 * 单选全部/指定；指定时选用户、角色，创建人始终可见。有更新权限、能打开这张报表的人都可以改
 */
defineOptions({ name: 'ReportAjViewScopeFormItems' })

const viewScope = defineModel<number | undefined>('viewScope')
const viewUserIds = defineModel<number[] | undefined>('viewUserIds')
const viewRoleIds = defineModel<number[] | undefined>('viewRoleIds')
</script>

<template>
  <ElFormItem label="可见范围" prop="viewScope">
    <ElRadioGroup v-model="viewScope">
      <ElRadio :value="AJ_VIEW_SCOPE.ALL">全部</ElRadio>
      <ElRadio :value="AJ_VIEW_SCOPE.SPECIFIED">指定</ElRadio>
    </ElRadioGroup>
    <div class="w-full text-12px text-[var(--el-text-color-secondary)]"> 创建人始终可见 </div>
  </ElFormItem>
  <template v-if="viewScope === AJ_VIEW_SCOPE.SPECIFIED">
    <ElFormItem label="可见用户" prop="viewUserIds">
      <UserSelect v-model="viewUserIds" multiple placeholder="请选择可见用户" />
    </ElFormItem>
    <ElFormItem label="可见角色" prop="viewRoleIds">
      <RoleSelect v-model="viewRoleIds" multiple placeholder="请选择可见角色" />
    </ElFormItem>
  </template>
</template>
