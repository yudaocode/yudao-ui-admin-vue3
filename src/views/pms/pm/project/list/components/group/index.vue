<!-- 项目分组入口页，重定向到项目列表 -->
<script lang="ts" setup>
defineOptions({ name: 'PmsProjectGroup' })

// 项目分组通过项目列表的“管理分组”弹窗维护，本入口重定向回项目列表
// TODO @AI：不用这种，可以不考虑兼容的情况。。。
const { replace } = useRouter()
replace({ name: 'PmsProjectList' })
</script>

<template>
  <div></div>
</template>
