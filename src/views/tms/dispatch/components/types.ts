/** 派车的运力信息 */
export interface TripCapacity {
  outsourced?: boolean // 是否外协
  carrierId?: number // 承运商编号
  vehicleId?: number // 主车编号
  trailerId?: number // 挂车编号
  driverId?: number // 司机编号
}
