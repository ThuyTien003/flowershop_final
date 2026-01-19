import { Router } from 'express';
import {
  createGHNOrderFromOrderId,
  handleGHNWebhook,
  testGHNWebhook
} from '../../controllers/order/ghn.controller.js';
import { verifyToken } from '../../middleware/auth.middleware.js';

const router = Router();

// mock districts HCM
const districts = [
  { district_id: 1442, name: 'Quận 1' },
  { district_id: 1443, name: 'Quận 2' },
  { district_id: 1444, name: 'Quận 3' },
  { district_id: 1446, name: 'Quận 4' },
  { district_id: 1447, name: 'Quận 5' },
  { district_id: 1448, name: 'Quận 6' },
  { district_id: 1449, name: 'Quận 7' },
  { district_id: 1450, name: 'Quận 8' },
  { district_id: 1452, name: 'Quận 10' },
  { district_id: 1453, name: 'Quận 11' },
  { district_id: 1455, name: 'Tân Bình' },
  { district_id: 1456, name: 'Tân Phú' },
  { district_id: 1457, name: 'Phú Nhuận' },
  { district_id: 1458, name: 'Bình Tân' },
  { district_id: 1462, name: 'Bình Thạnh' }
];

// mock wards
const wards = {
  1442: [
    { ward_code: '20110', name: 'Phường Tân Định' },
    { ward_code: '20109', name: 'Phường Phạm Ngũ Lão' },
    { ward_code: '20108', name: 'Phường Nguyễn Thái Bình' },
    { ward_code: '20107', name: 'Phường Nguyễn Cư Trinh' },
    { ward_code: '20106', name: 'Phường Đa Kao' },
    { ward_code: '20105', name: 'Phường Cô Giang' },
    { ward_code: '20104', name: 'Phường Cầu Ông Lãnh' },
    { ward_code: '20103', name: 'Phường Cầu Kho' },
    { ward_code: '20102', name: 'Phường Bến Thành' },
    { ward_code: '20101', name: 'Phường Bến Nghé' }
  ],
  1443: [
    {ward_code: '20211', name: 'Phường Thủ Thiêm'},
    {ward_code: '20210', name: 'Phường Thảo Điền'},
    {ward_code: '20209', name: 'Phường Thạnh Mỹ Lợi'},
    {ward_code: '20208', name: 'Phường Cát Lái'},
    {ward_code: '20207', name: 'Phường Bình Trưng Tây'},
    {ward_code: '20206', name: 'Phường Bình Trưng Đông'},
    {ward_code: '20205', name: 'Phường Bình Khánh'},
    {ward_code: '20204', name: 'Phường Bình An'},
    {ward_code: '20203', name: 'Phường An Phú'},
    {ward_code: '20202', name: 'Phường An Lợi Đông'},
    {ward_code: '20201', name: 'Phường An Khánh'}
  ],

  1444: [
    {ward_code: '90795', name: 'Phường Võ Thị Sáu'},
    {ward_code: '20314', name: 'Phường 14'},  
    {ward_code: '20313', name: 'Phường 13'},
    {ward_code: '20312', name: 'Phường 12'},
    {ward_code: '20311', name: 'Phường 11'},
    {ward_code: '20310', name: 'Phường 10'},  
    {ward_code: '20309', name: 'Phường 9'},
    {ward_code: '20308', name: 'Phường 8'},
    {ward_code: '20307', name: 'Phường 7'},
    {ward_code: '20306', name: 'Phường 6'},
    {ward_code: '20305', name: 'Phường 5'},
    {ward_code: '20304', name: 'Phường 4'},
    {ward_code: '20303', name: 'Phường 3'},
    {ward_code: '20302', name: 'Phường 2'},
    {ward_code: '20301', name: 'Phường 1'}
  ],

  1446: [
    {ward_code: '20415', name: 'Phường 18'},
    {ward_code: '20414', name: 'Phường 16'},
    {ward_code: '20412', name: 'Phường 14'},
    {ward_code: '20411', name: 'Phường 13'},
    {ward_code: '20410', name: 'Phường 12'},
    {ward_code: '20409', name: 'Phường 10'},
    {ward_code: '20408', name: 'Phường 9'}, 
    {ward_code: '20407', name: 'Phường 8'},
    {ward_code: '20406', name: 'Phường 6'},
    {ward_code: '20405', name: 'Phường 5'},
    {ward_code: '20404', name: 'Phường 4'},
    {ward_code: '20403', name: 'Phường 3'},
    {ward_code: '20402', name: 'Phường 2'},
    {ward_code: '20401', name: 'Phường 1'},
  ],

  1447: [
    {ward_code: '20515', name: 'Phường 15'},
    {ward_code: '20513', name: 'Phường 13'},
    {ward_code: '20512', name: 'Phường 12'},
    {ward_code: '20511', name: 'Phường 11'},
    {ward_code: '20510', name: 'Phường 10'},
    {ward_code: '20509', name: 'Phường 9'},
    {ward_code: '20508', name: 'Phường 8'},
    {ward_code: '20507', name: 'Phường 7'},
    {ward_code: '20506', name: 'Phường 6'},
    {ward_code: '20505', name: 'Phường 5'},
    {ward_code: '20504', name: 'Phường 4'},
    {ward_code: '20503', name: 'Phường 3'},
    {ward_code: '20502', name: 'Phường 2'},
    {ward_code: '20501', name: 'Phường 1'}
  ],

  1448: [
    {ward_code: '20614', name: 'Phường 14'},
    {ward_code: '20613', name: 'Phường 13'},
    {ward_code: '20612', name: 'Phường 12'},
    {ward_code: '20611', name: 'Phường 11'},
    {ward_code: '20610', name: 'Phường 10'},
    {ward_code: '20609', name: 'Phường 9'},
    {ward_code: '20608', name: 'Phường 8'},
    {ward_code: '20607', name: 'Phường 7'},
    {ward_code: '20606', name: 'Phường 6'},
    {ward_code: '20605', name: 'Phường 5'},
    {ward_code: '20604', name: 'Phường 4'},
    {ward_code: '20603', name: 'Phường 3'},
    {ward_code: '20602', name: 'Phường 2'},
    {ward_code: '20601', name: 'Phường 1'}
  ],

  1449: [
    {ward_code: '20710', name: 'Phường Tân Thuận Tây'},
    {ward_code: '20709', name: 'Phường Tân Thuận Đông'},
    {ward_code: '20708', name: 'Phường Tân Quy'},
    {ward_code: '20707', name: 'Phường Tân Phú'},
    {ward_code: '20706', name: 'Phường Tân Phong'},
    {ward_code: '20705', name: 'Phường Tân Kiểng'},
    {ward_code: '20704', name: 'Phường Tân Hưng'},
    {ward_code: '20703', name: 'Phường Phú Thuận'},
    {ward_code: '20702', name: 'Phường Phú Mỹ'},
    {ward_code: '20701', name: 'Phường Bình Thuận'}
  ],

  1450: [
    {ward_code: '910376', name: 'Phường Rạch Ông'},
    {ward_code: '910375', name: 'Phường Hung Phú'},
    {ward_code: '910374', name: 'Phường Xóm Củi'},
    {ward_code: '20816', name: 'Phường 16'},
    {ward_code: '20815', name: 'Phường 15'},
    {ward_code: '20814', name: 'Phường 14'},
    {ward_code: '20813', name: 'Phường 13'},
    {ward_code: '20812', name: 'Phường 12'},
    {ward_code: '20811', name: 'Phường 11'},
    {ward_code: '20810', name: 'Phường 10'},
    {ward_code: '20809', name: 'Phường 9'},
    {ward_code: '20808', name: 'Phường 8'},
    {ward_code: '20807', name: 'Phường 7'},
    {ward_code: '20806', name: 'Phường 6'},
    {ward_code: '20805', name: 'Phường 5'},
    {ward_code: '20804', name: 'Phường 4'},
    {ward_code: '20803', name: 'Phường 3'},
    {ward_code: '20802', name: 'Phường 2'},
    {ward_code: '20801', name: 'Phường 1'}
  ],

  1452: [
    {ward_code: '21015', name: 'Phường 15'},
    {ward_code: '21014', name: 'Phường 14'},
    {ward_code: '21013', name: 'Phường 13'},
    {ward_code: '21012', name: 'Phường 12'},
    {ward_code: '21011', name: 'Phường 11'},
    {ward_code: '21010', name: 'Phường 10'},
    {ward_code: '21009', name: 'Phường 9'},
    {ward_code: '21008', name: 'Phường 8'},
    {ward_code: '21007', name: 'Phường 7'},
    {ward_code: '21006', name: 'Phường 6'},
    {ward_code: '21005', name: 'Phường 5'},
    {ward_code: '21004', name: 'Phường 4'},
    {ward_code: '21003', name: 'Phường 3'},
    {ward_code: '21002', name: 'Phường 2'},
    {ward_code: '21001', name: 'Phường 1'}
  ],

  1453: [
    {ward_code: '21116', name: 'Phường 16'},
    {ward_code: '21115', name: 'Phường 15'},
    {ward_code: '21114', name: 'Phường 14'},
    {ward_code: '21113', name: 'Phường 13'},
    {ward_code: '21112', name: 'Phường 12'},
    {ward_code: '21111', name: 'Phường 11'},
    {ward_code: '21110', name: 'Phường 10'},
    {ward_code: '21109', name: 'Phường 9'},
    {ward_code: '21108', name: 'Phường 8'},
    {ward_code: '21107', name: 'Phường 7'},
    {ward_code: '21106', name: 'Phường 6'},
    {ward_code: '21105', name: 'Phường 5'},
    {ward_code: '21104', name: 'Phường 4'},
    {ward_code: '21103', name: 'Phường 3'},
    {ward_code: '21102', name: 'Phường 2'},
    {ward_code: '21101', name: 'Phường 1'}
  ],

  1455: [
    {ward_code: '21415', name: 'Phường 15'},
    {ward_code: '21414', name: 'Phường 14'},
    {ward_code: '21413', name: 'Phường 13'},
    {ward_code: '21412', name: 'Phường 12'},
    {ward_code: '21411', name: 'Phường 11'},
    {ward_code: '21410', name: 'Phường 10'},
    {ward_code: '21409', name: 'Phường 9'},
    {ward_code: '21408', name: 'Phường 8'},
    {ward_code: '21407', name: 'Phường 7'},
    {ward_code: '21406', name: 'Phường 6'},
    {ward_code: '21405', name: 'Phường 5'},
    {ward_code: '21404', name: 'Phường 4'},
    {ward_code: '21403', name: 'Phường 3'},
    {ward_code: '21402', name: 'Phường 2'},
    {ward_code: '21401', name: 'Phường 1'}
  ],

  1456: [
    {ward_code: '21511', name: 'Phường Tây Thạnh'},
    {ward_code: '21510', name: 'Phường Tân Thới Hòa'},
    {ward_code: '21509', name: 'Phường Tân Thành'},
    {ward_code: '21508', name: 'Phường Tân Sơn Nhì'}, 
    {ward_code: '21507', name: 'Phường Tân Quý'},
    {ward_code: '21506', name: 'Phường Sơn Kỳ'},
    {ward_code: '21505', name: 'Phường Phú Trung'},
    {ward_code: '21504', name: 'Phường Phú Thọ Hòa'},
    {ward_code: '21503', name: 'Phường Phú Thạnh'},
    {ward_code: '21502', name: 'Phường Hòa Thạnh'},
    {ward_code: '21501', name: 'Phường Hiệp Tân'}
  ],

  1457: [
    {ward_code: '21715', name: 'Phường 17'},
    {ward_code: '21714', name: 'Phường 15'},
    {ward_code: '21713', name: 'Phường 14'},
    {ward_code: '21712', name: 'Phường 13'},
    {ward_code: '21711', name: 'Phường 12'},
    {ward_code: '21710', name: 'Phường 11'},
    {ward_code: '21709', name: 'Phường 10'},
    {ward_code: '21708', name: 'Phường 9'},
    {ward_code: '21707', name: 'Phường 8'},
    {ward_code: '21706', name: 'Phường 7'},
    {ward_code: '21705', name: 'Phường 5'},
    {ward_code: '21704', name: 'Phường 4'},
    {ward_code: '21703', name: 'Phường 3'},
    {ward_code: '21702', name: 'Phường 2'},
    {ward_code: '21701', name: 'Phường 1'}
  ],

  1458: [
    {ward_code: '21910', name: 'Phường Tân Tạo A'},
    {ward_code: '21909', name: 'Phường Tân Tạo'},
    {ward_code: '21908', name: 'Phường Bình Trị Đông B'},
    {ward_code: '21907', name: 'Phường Bình Trị Đông A'},
    {ward_code: '21906', name: 'Phường Bình Trị Đông'},
    {ward_code: '21905', name: 'Phường Bình Hưng Hoà B'},
    {ward_code: '21904', name: 'Phường Bình Hưng Hoà A'},
    {ward_code: '21903', name: 'Phường Bình Hưng Hoà'},
    {ward_code: '21902', name: 'Phường An Lạc A'},
    {ward_code: '21901', name: 'Phường An Lạc'}
  ],

  1462: [
    {ward_code: '21620', name: 'Phường 28'},
    {ward_code: '21619', name: 'Phường 27'},
    {ward_code: '21618', name: 'Phường 26'},
    {ward_code: '21617', name: 'Phường 25'},
    {ward_code: '21616', name: 'Phường 24'},
    {ward_code: '21615', name: 'Phường 22'},
    {ward_code: '21614', name: 'Phường 21'},
    {ward_code: '21613', name: 'Phường 19'},
    {ward_code: '21612', name: 'Phường 17'}, 
    {ward_code: '21611', name: 'Phường 15'},   
    {ward_code: '21610', name: 'Phường 14'},
    {ward_code: '21609', name: 'Phường 13'},
    {ward_code: '21608', name: 'Phường 12'},
    {ward_code: '21607', name: 'Phường 11'},
    {ward_code: '21606', name: 'Phường 7'},
    {ward_code: '21605', name: 'Phường 6'},
    {ward_code: '21604', name: 'Phường 5'},
    {ward_code: '21603', name: 'Phường 3'},
    {ward_code: '21602', name: 'Phường 2'},
    {ward_code: '21601', name: 'Phường 1'}
  ],
  
};


// routes
// Lấy quận HCM
router.get('/districts', (req, res) => {
  res.json({ success: true, data: districts });
});

// Lấy phường theo quận
router.get('/wards', (req, res) => {
  const { district_id } = req.query;
  const list = wards[district_id] || [];
  res.json({ success: true, data: list });
});

router.post('/webhook', handleGHNWebhook);

router.post('/test-webhook', testGHNWebhook);

// Tạo đơn hàng trên GHN từ order_id
router.post('/orders/:order_id/create', verifyToken, createGHNOrderFromOrderId);


export default router;
