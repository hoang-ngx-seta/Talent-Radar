const cities = {
  North:
    'Bắc Ninh|Cao Bằng|Hà Nội|Hưng Yên|Hải Phòng|Lai Châu|Lào Cai|Lạng Sơn|Ninh Bình|Phú Thọ|Quảng Ninh|Sơn La|Thái Nguyên|Tuyên Quang|Điện Biên',
  Central:
    'Gia Lai|Huế|Hà Tĩnh|Khánh Hòa|Lâm Đồng|Nghệ An|Quảng Ngãi|Quảng Trị|Thanh Hóa|Đà Nẵng|Đắk Lắk',
  South: 'An Giang|Cà Mau|Cần Thơ|Hồ Chí Minh|Tây Ninh|Vĩnh Long|Đồng Nai|Đồng Tháp',
};
export const regions = Object.fromEntries(
  Object.entries(cities).flatMap(([region, list]) => list.split('|').map((city) => [city, region])),
);
