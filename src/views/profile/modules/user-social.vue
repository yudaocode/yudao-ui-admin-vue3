<script lang="ts" setup>
import { getQueryParam } from '@/utils'
import { SystemUserSocialTypeEnum } from '@/utils/constants'
import { bindSocialUser, getBindSocialUserList, unbindSocialUser } from '@/api/system/social/user'
import { socialAuthRedirect } from '@/api/system/user/social-user'
import { buildSocialRedirectUri, clearSocialCallback, getSocialCallback } from '@/utils/social'
import { useTagsViewStore } from '@/store/modules/tagsView'

defineOptions({ name: 'UserSocial' })
defineProps<{
  activeName: string
}>()
const emit = defineEmits<{
  (e: 'update:activeName', v: string): void
}>()
const message = useMessage()
const socialUsers = ref<any[]>([])

/** 加载社交平台的绑定状态 */
async function initSocial() {
  socialUsers.value = [] // 重置避免无限增长
  // 获取已绑定的社交用户列表
  const bindSocialUserList = await getBindSocialUserList()
  // 检查该社交平台是否已绑定
  for (const i in SystemUserSocialTypeEnum) {
    const socialUser = { ...SystemUserSocialTypeEnum[i] }
    socialUsers.value.push(socialUser)
    if (bindSocialUserList && bindSocialUserList.length > 0) {
      for (const bindUser of bindSocialUserList) {
        if (socialUser.type === bindUser.type) {
          socialUser.openid = bindUser.openid
          break
        }
      }
    }
  }
}
const route = useRoute()
const { options, replace, resolve } = useRouter()
const tagsViewStore = useTagsViewStore()

/** 处理社交平台授权回调，完成绑定 */
async function bindSocial() {
  // 社交绑定：type 在回调地址里整体 encode 过一次，getQueryParam 会先 decode 再取值
  const type = getQueryParam('type')
  const { code, state } = getSocialCallback()
  if (!code) {
    return
  }
  // 清理 URL 参数，避免刷新重复触发
  clearSocialCallback(options.history)
  // 同步当前路由、标签页：history 路由时，它们仍带有 code 等参数，重新打开标签页会带回 code，所以替换为清理后的地址，并删除旧标签页
  // 注意：Profile 路由的 viewKey 为 Profile，替换后不会重建页面
  const callbackRoute = { ...route }
  if (options.history.location !== callbackRoute.fullPath) {
    await replace(options.history.location)
    tagsViewStore.delVisitedView(callbackRoute)
  }
  bindSocialUser({ type: Number(type), code, state }).then(() => {
    message.success('绑定成功')
    emit('update:activeName', 'userSocial')
  })
}

/** 跳转社交平台授权 */
function bind(row) {
  // 双层 encode 解决钉钉回调 type 参数丢失的问题
  const redirectUri = buildSocialRedirectUri(resolve('/user/profile').href, { type: row.type })
  // 进行跳转
  socialAuthRedirect(row.type, encodeURIComponent(redirectUri)).then((res) => {
    window.location.href = res
  })
}

/** 解绑社交账号 */
async function unbind(row) {
  try {
    await message.confirm(`确定解绑[${row.title}]平台的[${row.openid}]账号吗？`)
  } catch {
    return
  }
  const res = await unbindSocialUser({ type: row.type, openid: row.openid })
  if (res) {
    row.openid = undefined
  }
  message.success('解绑成功')
}

watch(
  () => route,
  () => {
    bindSocial()
  },
  {
    immediate: true
  }
)

/** 初始化 */
onMounted(initSocial)
</script>

<template>
  <ElTable :data="socialUsers" :show-header="false">
    <ElTableColumn fixed="left" title="序号" type="seq" width="60" />
    <ElTableColumn align="left" label="社交平台" width="120">
      <template #default="{ row }">
        <img :src="row.img" alt="" class="h-5 align-middle" />
        <p class="mr-5">{{ row.title }}</p>
      </template>
    </ElTableColumn>
    <ElTableColumn align="center" label="操作">
      <template #default="{ row }">
        <template v-if="row.openid">
          已绑定
          <ElButton link class="mr-5" type="primary" @click="unbind(row)">(解绑)</ElButton>
        </template>
        <template v-else>
          未绑定
          <ElButton link class="mr-5" type="primary" @click="bind(row)">(绑定)</ElButton>
        </template>
      </template>
    </ElTableColumn>
  </ElTable>
</template>
