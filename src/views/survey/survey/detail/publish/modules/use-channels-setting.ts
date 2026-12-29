import type { SurveySettingChannelVO } from '@/api/survey/survey'

import { getSurveySetting, updateSurveyChannelsSetting } from '@/api/survey/survey'

import { useSettingContext } from '../../use-setting-context'

/** 渠道列表整体保存 */
export function useChannelsSetting() {
  const { save, setting } = useSettingContext()

  /** 在最新的渠道列表上修改后保存，避免覆盖他人新增的渠道 */
  async function saveChannelList(
    update: (channels: SurveySettingChannelVO[]) => SurveySettingChannelVO[]
  ) {
    await save(async () => {
      const { surveyId } = setting.value
      const latest = await getSurveySetting(surveyId)
      await updateSurveyChannelsSetting({
        surveyId,
        channels: update(latest.channels)
      })
    })
  }

  return {
    saveChannelList
  }
}
