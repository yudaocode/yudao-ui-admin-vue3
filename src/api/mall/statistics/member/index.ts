import type { DataComparisonRespVO } from '@/api/mall/statistics/common'

import dayjs from 'dayjs'

import request from '@/config/axios'
import { formatDateTime } from '@/utils/date'

/** 会员统计 Response VO */
export interface MemberSummaryRespVO {
  userCount: number // 会员数量
  rechargeUserCount: number // 充值会员数量
  rechargePrice: number // 充值金额，单位：分
  expensePrice: number // 支出金额，单位：分
}

/** 会员分析 Request VO */
export interface MemberAnalyseReqVO {
  times?: string[] // 时间范围
}

/** 会员分析 Response VO */
export interface MemberAnalyseRespVO {
  visitUserCount: number // 访客数量
  orderUserCount: number // 下单用户数量
  payUserCount: number // 成交用户数量
  atv: number // 客单价，单位：分
  comparison: DataComparisonRespVO<MemberAnalyseDataRespVO> // 对照数据
}

/** 会员分析数据 Response VO */
export interface MemberAnalyseDataRespVO {
  registerUserCount: number // 会员数量
  visitUserCount: number // 活跃用户数量
  rechargeUserCount: number // 充值会员数量
}

/** 会员地区统计 Response VO */
export interface MemberAreaStatisticsRespVO {
  areaId: number // 省份编号
  areaName: string // 省份名称
  userCount: number // 会员数量
  orderCreateUserCount: number // 下单的会员数量
  orderPayUserCount: number // 支付订单的会员数量
  orderPayPrice: number // 订单支付金额，单位：分
}

/** 会员性别统计 Response VO */
export interface MemberSexStatisticsRespVO {
  sex: number // 性别
  userCount: number // 会员数量
}

/** 会员终端统计 Response VO */
export interface MemberTerminalStatisticsRespVO {
  terminal: number // 终端
  userCount: number // 会员数量
}

/** 会员数量统计 Response VO */
export interface MemberCountRespVO {
  visitUserCount: number // 用户访问量
  registerUserCount: number // 注册用户数量
}

/** 会员注册数量 Response VO */
export interface MemberRegisterCountRespVO {
  date: string // 日期
  count: number // 数量
}

/** 查询会员统计（实时统计） */
export const getMemberSummary = async () => {
  return await request.get<MemberSummaryRespVO>({ url: '/statistics/member/summary' })
}

/** 查询会员分析数据 */
export const getMemberAnalyse = (params: MemberAnalyseReqVO) => {
  return request.get<MemberAnalyseRespVO>({
    url: '/statistics/member/analyse',
    params: {
      times: [formatDateTime(params.times![0] as any), formatDateTime(params.times![1] as any)]
    }
  })
}

/** 查询会员统计列表（按省份） */
export const getMemberAreaStatisticsList = async () => {
  return await request.get<MemberAreaStatisticsRespVO[]>({
    url: '/statistics/member/area-statistics-list'
  })
}

/** 查询会员统计列表（按性别） */
export const getMemberSexStatisticsList = async () => {
  return await request.get<MemberSexStatisticsRespVO[]>({
    url: '/statistics/member/sex-statistics-list'
  })
}

/** 查询会员统计列表（按终端） */
export const getMemberTerminalStatisticsList = async () => {
  return await request.get<MemberTerminalStatisticsRespVO[]>({
    url: '/statistics/member/terminal-statistics-list'
  })
}

/** 查询会员数量对照 */
export const getUserCountComparison = async () => {
  return await request.get<DataComparisonRespVO<MemberCountRespVO>>({
    url: '/statistics/member/user-count-comparison'
  })
}

/** 查询会员注册数量列表 */
export const getMemberRegisterCountList = (
  beginTime: dayjs.ConfigType,
  endTime: dayjs.ConfigType
) => {
  return request.get<MemberRegisterCountRespVO[]>({
    url: '/statistics/member/register-count-list',
    params: { times: [formatDateTime(beginTime as any), formatDateTime(endTime as any)] }
  })
}
