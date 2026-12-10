// Dữ liệu giả (VITE_USE_MOCK=true), cùng tên field với backend NestJS và trùng ID với prisma/seed.ts
export const seed = {
  stations: [
    { id: '22222222-2222-4222-8222-222222222222', code: 'HN-01', name: 'Ben xe Ha Noi', type: 'BUS_STATION', address: 'Ben xe My Dinh, Ha Noi', province: 'Ha Noi', phone: '02430000000', isActive: true },
    { id: '44444444-4444-4444-8444-444444444444', code: 'HCM-01', name: 'Ben xe Mien Dong', type: 'BUS_STATION', address: '292 Dinh Bo Linh, Binh Thanh', province: 'TP Ho Chi Minh', phone: '02830000000', isActive: true },
    { id: '23232323-2323-4232-8232-232323232323', code: 'HP-01', name: 'Ben xe Lac Long', type: 'BUS_STATION', address: '2 Cu Chinh Lan, Hong Bang', province: 'Hai Phong', phone: '02253000000', isActive: true },
    { id: '26262626-2626-4262-8262-262626262626', code: 'HN-VP', name: 'Van phong Cau Giay', type: 'OFFICE', address: '144 Xuan Thuy, Cau Giay', province: 'Ha Noi', phone: '02437000000', isActive: false },
  ],
  routes: [
    { id: '33333333-3333-4333-8333-333333333333', code: 'HN-HCM', name: 'Ha Noi - TP Ho Chi Minh', originStationId: '22222222-2222-4222-8222-222222222222', destinationStationId: '44444444-4444-4444-8444-444444444444', distanceKm: 1700, estimatedDurationMinutes: 1800, isActive: true },
    { id: '34343434-3434-4343-8343-343434343434', code: 'HN-HP', name: 'Ha Noi - Hai Phong', originStationId: '22222222-2222-4222-8222-222222222222', destinationStationId: '23232323-2323-4232-8232-232323232323', distanceKm: 120, estimatedDurationMinutes: 150, isActive: true },
  ],
  vehicles: [
    { id: '55555555-5555-4555-8555-555555555555', plateNumber: '29H-12345', vehicleType: 'TRUCK', capacityKg: 5000, capacityVolumeM3: 25, status: 'AVAILABLE', isActive: true },
    { id: '56565656-5656-4565-8565-565656565656', plateNumber: '29B-678.90', vehicleType: 'BUS', capacityKg: 1500, capacityVolumeM3: 8, status: 'AVAILABLE', isActive: true },
  ],
  // Tài xế không có tài khoản nên chế độ giả lập không cần tài khoản DRIVER
  users: [],
  drivers: [
    { id: '66666666-6666-4666-8666-666666666666', fullName: 'Le Van C', phone: '0900000003', licenseNumber: 'B2-123456', licenseClass: 'B2', defaultVehicleId: '55555555-5555-4555-8555-555555555555', isActive: true },
    { id: '67676767-6767-4676-8676-676767676767', fullName: 'Hoang Van E', phone: '0900000006', licenseNumber: 'C-654321', licenseClass: 'C', defaultVehicleId: '56565656-5656-4565-8565-565656565656', isActive: true },
  ],
  'price-rules': [
    { id: '88888888-8888-4888-8888-888888888888', routeId: '33333333-3333-4333-8333-333333333333', baseFeeVnd: 30000, pricePerKgVnd: 12000, expressMultiplier: 1.5, codFeeVnd: 10000, effectiveFrom: '2026-11-01T00:00:00.000Z', effectiveTo: null, isActive: true },
    { id: '89898989-8989-4898-8898-898989898989', routeId: '34343434-3434-4343-8343-343434343434', baseFeeVnd: 20000, pricePerKgVnd: 5000, expressMultiplier: 1.3, codFeeVnd: 8000, effectiveFrom: '2026-11-01T00:00:00.000Z', effectiveTo: null, isActive: true },
  ],
};
