import type { RedisMonitorRespVO } from './types'
import request from '@/config/axios'

export type { RedisCommandStat, RedisInfo, RedisMonitorRespVO } from './types'

/** 获得 Redis 监控信息 */
export const getRedisMonitorInfo = async () => {
  return await request.get<RedisMonitorRespVO>({ url: '/infra/redis/get-monitor-info' })
}
