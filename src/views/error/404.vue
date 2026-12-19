<script lang="ts" setup>
defineOptions({ name: 'Error404' })
const { push } = useRouter()
</script>

<template>
  <Error @error-click="push('/')" />
</template>
