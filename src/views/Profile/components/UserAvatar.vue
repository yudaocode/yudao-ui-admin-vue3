<script lang="ts" setup>
import type { UploadRequestOptions } from 'element-plus/es/components/upload/src/upload'
import type { CropperChangeResult, CropperUploadParams } from '@/components/cropper'
import { updateUserProfile } from '@/api/system/user/profile'
import { CropperAvatar } from '@/components/cropper'
import { useUserStore } from '@/store/modules/user'
import { useUpload } from '@/components/upload/use-upload'
import { generateUUID } from '@/utils'

defineOptions({ name: 'UserAvatar' })

withDefaults(
  defineProps<{
    img?: string // 当前头像 URL
  }>(),
  { img: '' }
)

const userStore = useUserStore()

/** 上传头像并保存到个人资料，返回头像 URL */
async function uploadAvatar({ file }: CropperUploadParams) {
  const { httpRequest } = useUpload()
  // 1. 裁剪结果为 PNG，换成唯一文件名，避免同日同名的头像相互覆盖
  const avatarFile = new File([file], `avatar_${generateUUID()}.png`, { type: file.type })
  // 2. 上传文件，得到头像 URL
  const avatar = await httpRequest({
    file: avatarFile,
    filename: avatarFile.name
  } as UploadRequestOptions)
  // 3. 保存到个人资料
  await updateUserProfile({ avatar })
  return avatar
}

/** 保存成功后同步顶栏头像 */
async function handleChange({ data }: CropperChangeResult) {
  await userStore.setUserAvatarAction(data)
}
</script>

<template>
  <div class="change-avatar">
    <CropperAvatar
      :show-btn="false"
      :upload-api="uploadAvatar"
      :value="img"
      :width="120"
      @change="handleChange"
    />
  </div>
</template>

<style lang="scss" scoped>
.change-avatar {
  img {
    display: block;
    margin-bottom: 15px;
    border-radius: 50%;
  }
}
</style>
