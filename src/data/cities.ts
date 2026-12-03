import type { CityCatalogEntry } from '../../types/cosmos.schema';

// Compact seed tuple: [id, nameCn, provinceCn, countryCn, aliases, lat, lon, ianaTimezone]
type CitySeed = readonly [
  id: string,
  nameCn: string,
  provinceCn: string | undefined,
  countryCn: string,
  aliases: readonly string[],
  latitude: number,
  longitude: number,
  ianaTimezone: string,
];

const CHINA_CITY_SEEDS: readonly CitySeed[] = [
  // 直辖市 (4)
  ['cn-beijing', '北京', '北京市', '中国', ['Beijing', 'Peking', 'BJ', '北京市'], 39.9042, 116.4074, 'Asia/Shanghai'],
  ['cn-tianjin', '天津', '天津市', '中国', ['Tianjin', 'TJ', '天津市'], 39.0842, 117.2009, 'Asia/Shanghai'],
  ['cn-shanghai', '上海', '上海市', '中国', ['Shanghai', 'SH', '上海市'], 31.2304, 121.4737, 'Asia/Shanghai'],
  ['cn-chongqing', '重庆', '重庆市', '中国', ['Chongqing', 'Chungking', 'CQ', '重庆市'], 29.563, 106.5516, 'Asia/Shanghai'],

  // 辽宁省 (10)
  ['cn-shenyang', '沈阳', '辽宁省', '中国', ['Shenyang', 'SY', '沈阳市', '辽宁沈阳', '盛京'], 41.8057, 123.4315, 'Asia/Shanghai'],
  ['cn-dalian', '大连', '辽宁省', '中国', ['Dalian', 'DL', '大连市'], 38.914, 121.6147, 'Asia/Shanghai'],
  ['cn-anshan', '鞍山', '辽宁省', '中国', ['Anshan', '鞍山市'], 41.1078, 122.9946, 'Asia/Shanghai'],
  ['cn-fushun', '抚顺', '辽宁省', '中国', ['Fushun', '抚顺市'], 41.8808, 123.9572, 'Asia/Shanghai'],
  ['cn-benxi', '本溪', '辽宁省', '中国', ['Benxi', '本溪市'], 41.2942, 123.7665, 'Asia/Shanghai'],
  ['cn-dandong', '丹东', '辽宁省', '中国', ['Dandong', '丹东市'], 40.0005, 124.3544, 'Asia/Shanghai'],
  ['cn-jinzhou', '锦州', '辽宁省', '中国', ['Jinzhou', '锦州市'], 41.1078, 121.127, 'Asia/Shanghai'],
  ['cn-yingkou', '营口', '辽宁省', '中国', ['Yingkou', '营口市'], 40.667, 122.2354, 'Asia/Shanghai'],
  ['cn-panjin', '盘锦', '辽宁省', '中国', ['Panjin', '盘锦市'], 41.1199, 122.0707, 'Asia/Shanghai'],
  ['cn-huludao', '葫芦岛', '辽宁省', '中国', ['Huludao', '葫芦岛市'], 40.711, 120.8369, 'Asia/Shanghai'],

  // 吉林省 (6)
  ['cn-changchun', '长春', '吉林省', '中国', ['Changchun', 'CC', '长春市'], 43.8171, 125.3235, 'Asia/Shanghai'],
  ['cn-jilin', '吉林', '吉林省', '中国', ['Jilin', 'Jilin City', '吉林市'], 43.8378, 126.5495, 'Asia/Shanghai'],
  ['cn-siping', '四平', '吉林省', '中国', ['Siping', '四平市'], 43.1664, 124.3504, 'Asia/Shanghai'],
  ['cn-tonghua', '通化', '吉林省', '中国', ['Tonghua', '通化市'], 41.7284, 125.9397, 'Asia/Shanghai'],
  ['cn-songyuan', '松原', '吉林省', '中国', ['Songyuan', '松原市'], 45.1418, 124.8251, 'Asia/Shanghai'],
  ['cn-yanji', '延吉', '吉林省', '中国', ['Yanji', '延吉市', '延边'], 42.8913, 129.5089, 'Asia/Shanghai'],

  // 黑龙江省 (9)
  ['cn-harbin', '哈尔滨', '黑龙江省', '中国', ['Harbin', 'Haerbin', 'HRB', '哈尔滨市'], 45.8038, 126.5349, 'Asia/Shanghai'],
  ['cn-qiqihar', '齐齐哈尔', '黑龙江省', '中国', ['Qiqihar', 'Qiqihaer', '齐齐哈尔市'], 47.3543, 123.9182, 'Asia/Shanghai'],
  ['cn-daqing', '大庆', '黑龙江省', '中国', ['Daqing', '大庆市'], 46.5893, 125.1038, 'Asia/Shanghai'],
  ['cn-mudanjiang', '牡丹江', '黑龙江省', '中国', ['Mudanjiang', '牡丹江市'], 44.5517, 129.6332, 'Asia/Shanghai'],
  ['cn-jiamusi', '佳木斯', '黑龙江省', '中国', ['Jiamusi', '佳木斯市'], 46.7999, 130.3189, 'Asia/Shanghai'],
  ['cn-jixi', '鸡西', '黑龙江省', '中国', ['Jixi', '鸡西市'], 45.2951, 130.9693, 'Asia/Shanghai'],
  ['cn-heihe', '黑河', '黑龙江省', '中国', ['Heihe', '黑河市'], 50.2452, 127.5283, 'Asia/Shanghai'],
  ['cn-fuyuan', '抚远', '黑龙江省', '中国', ['Fuyuan', '抚远市', '抚远县'], 48.3647, 134.2958, 'Asia/Shanghai'],
  ['cn-mohe', '漠河', '黑龙江省', '中国', ['Mohe', '漠河市', '漠河县'], 52.972, 122.5362, 'Asia/Shanghai'],

  // 河北省 (8)
  ['cn-shijiazhuang', '石家庄', '河北省', '中国', ['Shijiazhuang', 'SJZ', '石家庄市'], 38.0428, 114.5149, 'Asia/Shanghai'],
  ['cn-tangshan', '唐山', '河北省', '中国', ['Tangshan', '唐山市'], 39.6309, 118.1802, 'Asia/Shanghai'],
  ['cn-qinhuangdao', '秦皇岛', '河北省', '中国', ['Qinhuangdao', '秦皇岛市'], 39.9354, 119.6005, 'Asia/Shanghai'],
  ['cn-handan', '邯郸', '河北省', '中国', ['Handan', '邯郸市'], 36.6256, 114.539, 'Asia/Shanghai'],
  ['cn-baoding', '保定', '河北省', '中国', ['Baoding', '保定市'], 38.8739, 115.4648, 'Asia/Shanghai'],
  ['cn-zhangjiakou', '张家口', '河北省', '中国', ['Zhangjiakou', '张家口市'], 40.7675, 114.8863, 'Asia/Shanghai'],
  ['cn-cangzhou', '沧州', '河北省', '中国', ['Cangzhou', '沧州市'], 38.3045, 116.8388, 'Asia/Shanghai'],
  ['cn-langfang', '廊坊', '河北省', '中国', ['Langfang', '廊坊市'], 39.538, 116.6838, 'Asia/Shanghai'],

  // 山西省 (5)
  ['cn-taiyuan', '太原', '山西省', '中国', ['Taiyuan', 'TY', '太原市'], 37.8706, 112.5489, 'Asia/Shanghai'],
  ['cn-datong', '大同', '山西省', '中国', ['Datong', '大同市'], 40.0768, 113.3001, 'Asia/Shanghai'],
  ['cn-changzhi', '长治', '山西省', '中国', ['Changzhi', '长治市'], 36.1954, 113.1163, 'Asia/Shanghai'],
  ['cn-yuncheng', '运城', '山西省', '中国', ['Yuncheng', '运城市'], 35.0264, 111.007, 'Asia/Shanghai'],
  ['cn-linfen', '临汾', '山西省', '中国', ['Linfen', '临汾市'], 36.088, 111.519, 'Asia/Shanghai'],

  // 内蒙古自治区 (6)
  ['cn-hohhot', '呼和浩特', '内蒙古自治区', '中国', ['Hohhot', 'Huhehaote', '呼和浩特市', '呼市'], 40.8426, 111.7492, 'Asia/Shanghai'],
  ['cn-baotou', '包头', '内蒙古自治区', '中国', ['Baotou', '包头市'], 40.6574, 109.8403, 'Asia/Shanghai'],
  ['cn-chifeng', '赤峰', '内蒙古自治区', '中国', ['Chifeng', '赤峰市'], 42.2578, 118.8869, 'Asia/Shanghai'],
  ['cn-ordos', '鄂尔多斯', '内蒙古自治区', '中国', ['Ordos', 'Eerduosi', '鄂尔多斯市'], 39.6083, 109.7813, 'Asia/Shanghai'],
  ['cn-hulunbuir', '呼伦贝尔', '内蒙古自治区', '中国', ['Hulunbuir', 'Hulunbeier', '呼伦贝尔市', '海拉尔'], 49.2116, 119.7657, 'Asia/Shanghai'],
  ['cn-manzhouli', '满洲里', '内蒙古自治区', '中国', ['Manzhouli', '满洲里市'], 49.5978, 117.3786, 'Asia/Shanghai'],

  // 江苏省 (11)
  ['cn-nanjing', '南京', '江苏省', '中国', ['Nanjing', 'Nanking', 'NJ', '南京市'], 32.0603, 118.7969, 'Asia/Shanghai'],
  ['cn-suzhou', '苏州', '江苏省', '中国', ['Suzhou', 'SZ', '苏州市'], 31.2989, 120.5853, 'Asia/Shanghai'],
  ['cn-wuxi', '无锡', '江苏省', '中国', ['Wuxi', '无锡市'], 31.4912, 120.3119, 'Asia/Shanghai'],
  ['cn-changzhou', '常州', '江苏省', '中国', ['Changzhou', '常州市'], 31.8107, 119.9741, 'Asia/Shanghai'],
  ['cn-xuzhou', '徐州', '江苏省', '中国', ['Xuzhou', '徐州市'], 34.2058, 117.2841, 'Asia/Shanghai'],
  ['cn-nantong', '南通', '江苏省', '中国', ['Nantong', '南通市'], 31.9802, 120.8943, 'Asia/Shanghai'],
  ['cn-yangzhou', '扬州', '江苏省', '中国', ['Yangzhou', '扬州市'], 32.3942, 119.4129, 'Asia/Shanghai'],
  ['cn-zhenjiang', '镇江', '江苏省', '中国', ['Zhenjiang', '镇江市'], 32.1878, 119.4258, 'Asia/Shanghai'],
  ['cn-yancheng', '盐城', '江苏省', '中国', ['Yancheng', '盐城市'], 33.3474, 120.1636, 'Asia/Shanghai'],
  ['cn-lianyungang', '连云港', '江苏省', '中国', ['Lianyungang', '连云港市'], 34.5967, 119.2216, 'Asia/Shanghai'],
  ['cn-huaian', '淮安', '江苏省', '中国', ['Huaian', "Huai'an", '淮安市'], 33.6104, 119.0153, 'Asia/Shanghai'],

  // 浙江省 (10)
  ['cn-hangzhou', '杭州', '浙江省', '中国', ['Hangzhou', 'HZ', '杭州市'], 30.2741, 120.1551, 'Asia/Shanghai'],
  ['cn-ningbo', '宁波', '浙江省', '中国', ['Ningbo', 'NB', '宁波市'], 29.8683, 121.544, 'Asia/Shanghai'],
  ['cn-wenzhou', '温州', '浙江省', '中国', ['Wenzhou', '温州市'], 27.9938, 120.6994, 'Asia/Shanghai'],
  ['cn-jiaxing', '嘉兴', '浙江省', '中国', ['Jiaxing', '嘉兴市'], 30.7468, 120.7555, 'Asia/Shanghai'],
  ['cn-shaoxing', '绍兴', '浙江省', '中国', ['Shaoxing', '绍兴市'], 30.0303, 120.5802, 'Asia/Shanghai'],
  ['cn-jinhua', '金华', '浙江省', '中国', ['Jinhua', '金华市'], 29.0791, 119.6474, 'Asia/Shanghai'],
  ['cn-taizhou-zj', '台州', '浙江省', '中国', ['Taizhou', '台州市'], 28.6564, 121.4208, 'Asia/Shanghai'],
  ['cn-huzhou', '湖州', '浙江省', '中国', ['Huzhou', '湖州市'], 30.8943, 120.0868, 'Asia/Shanghai'],
  ['cn-zhoushan', '舟山', '浙江省', '中国', ['Zhoushan', '舟山市'], 29.9855, 122.2072, 'Asia/Shanghai'],
  ['cn-yiwu', '义乌', '浙江省', '中国', ['Yiwu', '义乌市'], 29.3068, 120.075, 'Asia/Shanghai'],

  // 安徽省 (6)
  ['cn-hefei', '合肥', '安徽省', '中国', ['Hefei', 'HF', '合肥市'], 31.8206, 117.2272, 'Asia/Shanghai'],
  ['cn-wuhu', '芜湖', '安徽省', '中国', ['Wuhu', '芜湖市'], 31.3529, 118.4329, 'Asia/Shanghai'],
  ['cn-bengbu', '蚌埠', '安徽省', '中国', ['Bengbu', '蚌埠市'], 32.9163, 117.3897, 'Asia/Shanghai'],
  ['cn-anqing', '安庆', '安徽省', '中国', ['Anqing', '安庆市'], 30.5435, 117.0635, 'Asia/Shanghai'],
  ['cn-huangshan', '黄山', '安徽省', '中国', ['Huangshan', '黄山市'], 29.7147, 118.3375, 'Asia/Shanghai'],
  ['cn-fuyang', '阜阳', '安徽省', '中国', ['Fuyang', '阜阳市'], 32.89, 115.8142, 'Asia/Shanghai'],

  // 福建省 (6)
  ['cn-fuzhou', '福州', '福建省', '中国', ['Fuzhou', 'FZ', '福州市'], 26.0745, 119.2965, 'Asia/Shanghai'],
  ['cn-xiamen', '厦门', '福建省', '中国', ['Xiamen', 'Amoy', 'XM', '厦门市'], 24.4798, 118.0894, 'Asia/Shanghai'],
  ['cn-quanzhou', '泉州', '福建省', '中国', ['Quanzhou', '泉州市'], 24.8741, 118.6757, 'Asia/Shanghai'],
  ['cn-zhangzhou', '漳州', '福建省', '中国', ['Zhangzhou', '漳州市'], 24.513, 117.6471, 'Asia/Shanghai'],
  ['cn-putian', '莆田', '福建省', '中国', ['Putian', '莆田市'], 25.4541, 119.0078, 'Asia/Shanghai'],
  ['cn-ningde', '宁德', '福建省', '中国', ['Ningde', '宁德市'], 26.6657, 119.5479, 'Asia/Shanghai'],

  // 江西省 (5)
  ['cn-nanchang', '南昌', '江西省', '中国', ['Nanchang', 'NC', '南昌市'], 28.6829, 115.8582, 'Asia/Shanghai'],
  ['cn-ganzhou', '赣州', '江西省', '中国', ['Ganzhou', '赣州市'], 25.8318, 114.9336, 'Asia/Shanghai'],
  ['cn-jiujiang', '九江', '江西省', '中国', ['Jiujiang', '九江市'], 29.7051, 116.0019, 'Asia/Shanghai'],
  ['cn-jingdezhen', '景德镇', '江西省', '中国', ['Jingdezhen', '景德镇市'], 29.2688, 117.1784, 'Asia/Shanghai'],
  ['cn-shangrao', '上饶', '江西省', '中国', ['Shangrao', '上饶市'], 28.4549, 117.9434, 'Asia/Shanghai'],

  // 山东省 (10)
  ['cn-jinan', '济南', '山东省', '中国', ['Jinan', 'JN', '济南市'], 36.6512, 117.1201, 'Asia/Shanghai'],
  ['cn-qingdao', '青岛', '山东省', '中国', ['Qingdao', 'Tsingtao', 'QD', '青岛市'], 36.0671, 120.3826, 'Asia/Shanghai'],
  ['cn-yantai', '烟台', '山东省', '中国', ['Yantai', '烟台市'], 37.4638, 121.4479, 'Asia/Shanghai'],
  ['cn-weifang', '潍坊', '山东省', '中国', ['Weifang', '潍坊市'], 36.7067, 119.1619, 'Asia/Shanghai'],
  ['cn-zibo', '淄博', '山东省', '中国', ['Zibo', '淄博市'], 36.8135, 118.055, 'Asia/Shanghai'],
  ['cn-weihai', '威海', '山东省', '中国', ['Weihai', '威海市'], 37.5131, 122.1204, 'Asia/Shanghai'],
  ['cn-jining', '济宁', '山东省', '中国', ['Jining', '济宁市'], 35.4149, 116.5871, 'Asia/Shanghai'],
  ['cn-linyi', '临沂', '山东省', '中国', ['Linyi', '临沂市'], 35.1047, 118.3564, 'Asia/Shanghai'],
  ['cn-taian', '泰安', '山东省', '中国', ['Taian', "Tai'an", '泰安市'], 36.2003, 117.0876, 'Asia/Shanghai'],
  ['cn-rizhao', '日照', '山东省', '中国', ['Rizhao', '日照市'], 35.4167, 119.5269, 'Asia/Shanghai'],

  // 河南省 (8)
  ['cn-zhengzhou', '郑州', '河南省', '中国', ['Zhengzhou', 'ZZ', '郑州市'], 34.7466, 113.6253, 'Asia/Shanghai'],
  ['cn-luoyang', '洛阳', '河南省', '中国', ['Luoyang', '洛阳市'], 34.6197, 112.454, 'Asia/Shanghai'],
  ['cn-kaifeng', '开封', '河南省', '中国', ['Kaifeng', '开封市'], 34.7972, 114.3076, 'Asia/Shanghai'],
  ['cn-nanyang', '南阳', '河南省', '中国', ['Nanyang', '南阳市'], 32.9906, 112.5283, 'Asia/Shanghai'],
  ['cn-xinxiang', '新乡', '河南省', '中国', ['Xinxiang', '新乡市'], 35.303, 113.9268, 'Asia/Shanghai'],
  ['cn-anyang', '安阳', '河南省', '中国', ['Anyang', '安阳市'], 36.0976, 114.3928, 'Asia/Shanghai'],
  ['cn-xuchang', '许昌', '河南省', '中国', ['Xuchang', '许昌市'], 34.0355, 113.8526, 'Asia/Shanghai'],
  ['cn-shangqiu', '商丘', '河南省', '中国', ['Shangqiu', '商丘市'], 34.4142, 115.6564, 'Asia/Shanghai'],

  // 湖北省 (7)
  ['cn-wuhan', '武汉', '湖北省', '中国', ['Wuhan', 'WH', '武汉市'], 30.5928, 114.3055, 'Asia/Shanghai'],
  ['cn-yichang', '宜昌', '湖北省', '中国', ['Yichang', '宜昌市'], 30.692, 111.2865, 'Asia/Shanghai'],
  ['cn-xiangyang', '襄阳', '湖北省', '中国', ['Xiangyang', 'Xiangfan', '襄阳市'], 32.009, 112.1224, 'Asia/Shanghai'],
  ['cn-jingzhou-hb', '荆州', '湖北省', '中国', ['Jingzhou', '荆州市'], 30.3352, 112.2397, 'Asia/Shanghai'],
  ['cn-huangshi', '黄石', '湖北省', '中国', ['Huangshi', '黄石市'], 30.1997, 115.0385, 'Asia/Shanghai'],
  ['cn-shiyan', '十堰', '湖北省', '中国', ['Shiyan', '十堰市'], 32.6294, 110.798, 'Asia/Shanghai'],
  ['cn-enshi', '恩施', '湖北省', '中国', ['Enshi', '恩施市', '恩施州'], 30.2722, 109.4882, 'Asia/Shanghai'],

  // 湖南省 (7)
  ['cn-changsha', '长沙', '湖南省', '中国', ['Changsha', 'CS', '长沙市'], 28.2282, 112.9388, 'Asia/Shanghai'],
  ['cn-zhuzhou', '株洲', '湖南省', '中国', ['Zhuzhou', '株洲市'], 27.8274, 113.1338, 'Asia/Shanghai'],
  ['cn-xiangtan', '湘潭', '湖南省', '中国', ['Xiangtan', '湘潭市'], 27.8297, 112.944, 'Asia/Shanghai'],
  ['cn-hengyang', '衡阳', '湖南省', '中国', ['Hengyang', '衡阳市'], 26.8938, 112.572, 'Asia/Shanghai'],
  ['cn-yueyang', '岳阳', '湖南省', '中国', ['Yueyang', '岳阳市'], 29.3571, 113.1289, 'Asia/Shanghai'],
  ['cn-changde', '常德', '湖南省', '中国', ['Changde', '常德市'], 29.0316, 111.6985, 'Asia/Shanghai'],
  ['cn-zhangjiajie', '张家界', '湖南省', '中国', ['Zhangjiajie', '张家界市'], 29.1171, 110.4792, 'Asia/Shanghai'],

  // 广东省 (12)
  ['cn-guangzhou', '广州', '广东省', '中国', ['Guangzhou', 'Canton', 'GZ', '广州市'], 23.1291, 113.2644, 'Asia/Shanghai'],
  ['cn-shenzhen', '深圳', '广东省', '中国', ['Shenzhen', 'SZ', '深圳市'], 22.5431, 114.0579, 'Asia/Shanghai'],
  ['cn-zhuhai', '珠海', '广东省', '中国', ['Zhuhai', '珠海市'], 22.271, 113.5767, 'Asia/Shanghai'],
  ['cn-foshan', '佛山', '广东省', '中国', ['Foshan', '佛山市'], 23.0215, 113.1214, 'Asia/Shanghai'],
  ['cn-dongguan', '东莞', '广东省', '中国', ['Dongguan', '东莞市'], 23.0207, 113.7518, 'Asia/Shanghai'],
  ['cn-zhongshan', '中山', '广东省', '中国', ['Zhongshan', '中山市'], 22.5176, 113.3928, 'Asia/Shanghai'],
  ['cn-huizhou', '惠州', '广东省', '中国', ['Huizhou', '惠州市'], 23.1118, 114.4162, 'Asia/Shanghai'],
  ['cn-shantou', '汕头', '广东省', '中国', ['Shantou', 'Swatow', '汕头市'], 23.3541, 116.6819, 'Asia/Shanghai'],
  ['cn-jiangmen', '江门', '广东省', '中国', ['Jiangmen', '江门市'], 22.5787, 113.0819, 'Asia/Shanghai'],
  ['cn-zhanjiang', '湛江', '广东省', '中国', ['Zhanjiang', '湛江市'], 21.2707, 110.3594, 'Asia/Shanghai'],
  ['cn-zhaoqing', '肇庆', '广东省', '中国', ['Zhaoqing', '肇庆市'], 23.0472, 112.4651, 'Asia/Shanghai'],
  ['cn-chaozhou', '潮州', '广东省', '中国', ['Chaozhou', 'Teochew', '潮州市'], 23.657, 116.6226, 'Asia/Shanghai'],

  // 广西壮族自治区 (5)
  ['cn-nanning', '南宁', '广西壮族自治区', '中国', ['Nanning', 'NN', '南宁市'], 22.817, 108.3665, 'Asia/Shanghai'],
  ['cn-liuzhou', '柳州', '广西壮族自治区', '中国', ['Liuzhou', '柳州市'], 24.3264, 109.4281, 'Asia/Shanghai'],
  ['cn-guilin', '桂林', '广西壮族自治区', '中国', ['Guilin', '桂林市'], 25.2736, 110.29, 'Asia/Shanghai'],
  ['cn-beihai', '北海', '广西壮族自治区', '中国', ['Beihai', '北海市'], 21.4813, 109.1199, 'Asia/Shanghai'],
  ['cn-wuzhou', '梧州', '广西壮族自治区', '中国', ['Wuzhou', '梧州市'], 23.4769, 111.2792, 'Asia/Shanghai'],

  // 海南省 (3)
  ['cn-haikou', '海口', '海南省', '中国', ['Haikou', 'HK', '海口市'], 20.044, 110.1999, 'Asia/Shanghai'],
  ['cn-sanya', '三亚', '海南省', '中国', ['Sanya', '三亚市'], 18.2528, 109.512, 'Asia/Shanghai'],
  ['cn-danzhou', '儋州', '海南省', '中国', ['Danzhou', '儋州市'], 19.5209, 109.5809, 'Asia/Shanghai'],

  // 四川省 (8)
  ['cn-chengdu', '成都', '四川省', '中国', ['Chengdu', 'CD', '成都市'], 30.5728, 104.0668, 'Asia/Shanghai'],
  ['cn-mianyang', '绵阳', '四川省', '中国', ['Mianyang', '绵阳市'], 31.4675, 104.6791, 'Asia/Shanghai'],
  ['cn-deyang', '德阳', '四川省', '中国', ['Deyang', '德阳市'], 31.1274, 104.3979, 'Asia/Shanghai'],
  ['cn-yibin', '宜宾', '四川省', '中国', ['Yibin', '宜宾市'], 28.7518, 104.6434, 'Asia/Shanghai'],
  ['cn-luzhou', '泸州', '四川省', '中国', ['Luzhou', '泸州市'], 28.8718, 105.4423, 'Asia/Shanghai'],
  ['cn-leshan', '乐山', '四川省', '中国', ['Leshan', '乐山市'], 29.5521, 103.7656, 'Asia/Shanghai'],
  ['cn-nanchong', '南充', '四川省', '中国', ['Nanchong', '南充市'], 30.8378, 106.1107, 'Asia/Shanghai'],
  ['cn-xichang', '西昌', '四川省', '中国', ['Xichang', '西昌市', '凉山'], 27.8946, 102.2641, 'Asia/Shanghai'],

  // 贵州省 (4)
  ['cn-guiyang', '贵阳', '贵州省', '中国', ['Guiyang', 'GY', '贵阳市'], 26.647, 106.6302, 'Asia/Shanghai'],
  ['cn-zunyi', '遵义', '贵州省', '中国', ['Zunyi', '遵义市'], 27.7257, 106.9274, 'Asia/Shanghai'],
  ['cn-liupanshui', '六盘水', '贵州省', '中国', ['Liupanshui', '六盘水市'], 26.5927, 104.8304, 'Asia/Shanghai'],
  ['cn-anshun', '安顺', '贵州省', '中国', ['Anshun', '安顺市'], 26.2531, 105.9476, 'Asia/Shanghai'],

  // 云南省 (6)
  ['cn-kunming', '昆明', '云南省', '中国', ['Kunming', 'KM', '昆明市'], 24.8801, 102.8329, 'Asia/Shanghai'],
  ['cn-dali', '大理', '云南省', '中国', ['Dali', '大理市', '大理州'], 25.6065, 100.2676, 'Asia/Shanghai'],
  ['cn-lijiang', '丽江', '云南省', '中国', ['Lijiang', '丽江市'], 26.855, 100.2278, 'Asia/Shanghai'],
  ['cn-qujing', '曲靖', '云南省', '中国', ['Qujing', '曲靖市'], 25.49, 103.7962, 'Asia/Shanghai'],
  ['cn-jinghong', '景洪', '云南省', '中国', ['Jinghong', 'Xishuangbanna', '景洪市', '西双版纳'], 22.0082, 100.7974, 'Asia/Shanghai'],
  ['cn-shangrila', '香格里拉', '云南省', '中国', ['Shangri-La', 'Shangrila', '香格里拉市', '迪庆'], 27.8269, 99.706, 'Asia/Shanghai'],

  // 西藏自治区 (4)
  ['cn-lhasa', '拉萨', '西藏自治区', '中国', ['Lhasa', 'Lasa', '拉萨市'], 29.6525, 91.1721, 'Asia/Shanghai'],
  ['cn-shigatse', '日喀则', '西藏自治区', '中国', ['Shigatse', 'Rikaze', '日喀则市'], 29.2669, 88.8806, 'Asia/Shanghai'],
  ['cn-nyingchi', '林芝', '西藏自治区', '中国', ['Nyingchi', 'Linzhi', '林芝市'], 29.6491, 94.3615, 'Asia/Shanghai'],
  ['cn-chamdo', '昌都', '西藏自治区', '中国', ['Chamdo', 'Changdu', '昌都市'], 31.1409, 97.172, 'Asia/Shanghai'],

  // 陕西省 (6)
  ['cn-xian', '西安', '陕西省', '中国', ["Xi'an", 'Xian', 'XA', '西安市', '长安'], 34.3416, 108.9398, 'Asia/Shanghai'],
  ['cn-baoji', '宝鸡', '陕西省', '中国', ['Baoji', '宝鸡市'], 34.3619, 107.2375, 'Asia/Shanghai'],
  ['cn-xianyang', '咸阳', '陕西省', '中国', ['Xianyang', '咸阳市'], 34.3296, 108.709, 'Asia/Shanghai'],
  ['cn-yanan', '延安', '陕西省', '中国', ["Yan'an", 'Yanan', '延安市'], 36.5854, 109.4898, 'Asia/Shanghai'],
  ['cn-hanzhong', '汉中', '陕西省', '中国', ['Hanzhong', '汉中市'], 33.0675, 107.0233, 'Asia/Shanghai'],
  ['cn-yulin-sn', '榆林', '陕西省', '中国', ['Yulin', '榆林市'], 38.2853, 109.7346, 'Asia/Shanghai'],

  // 甘肃省 (5)
  ['cn-lanzhou', '兰州', '甘肃省', '中国', ['Lanzhou', 'LZ', '兰州市'], 36.0611, 103.8343, 'Asia/Shanghai'],
  ['cn-tianshui', '天水', '甘肃省', '中国', ['Tianshui', '天水市'], 34.5809, 105.7249, 'Asia/Shanghai'],
  ['cn-jiuquan', '酒泉', '甘肃省', '中国', ['Jiuquan', '酒泉市'], 39.7325, 98.4944, 'Asia/Shanghai'],
  ['cn-dunhuang', '敦煌', '甘肃省', '中国', ['Dunhuang', '敦煌市'], 40.1421, 94.662, 'Asia/Shanghai'],
  ['cn-zhangye', '张掖', '甘肃省', '中国', ['Zhangye', '张掖市'], 38.9259, 100.4498, 'Asia/Shanghai'],

  // 青海省 (3)
  ['cn-xining', '西宁', '青海省', '中国', ['Xining', 'XN', '西宁市'], 36.6171, 101.7782, 'Asia/Shanghai'],
  ['cn-golmud', '格尔木', '青海省', '中国', ['Golmud', 'Geermu', '格尔木市'], 36.4024, 94.9033, 'Asia/Shanghai'],
  ['cn-yushu', '玉树', '青海省', '中国', ['Yushu', '玉树市', '玉树州'], 33.0058, 97.0066, 'Asia/Shanghai'],

  // 宁夏回族自治区 (3)
  ['cn-yinchuan', '银川', '宁夏回族自治区', '中国', ['Yinchuan', 'YC', '银川市'], 38.4872, 106.2309, 'Asia/Shanghai'],
  ['cn-shizuishan', '石嘴山', '宁夏回族自治区', '中国', ['Shizuishan', '石嘴山市'], 38.9843, 106.383, 'Asia/Shanghai'],
  ['cn-zhongwei', '中卫', '宁夏回族自治区', '中国', ['Zhongwei', '中卫市'], 37.5002, 105.1968, 'Asia/Shanghai'],

  // 新疆维吾尔自治区 (8)
  ['cn-urumqi', '乌鲁木齐', '新疆维吾尔自治区', '中国', ['Urumqi', 'Ürümqi', 'Wulumuqi', '乌鲁木齐市', '乌市'], 43.8256, 87.6168, 'Asia/Shanghai'],
  ['cn-karamay', '克拉玛依', '新疆维吾尔自治区', '中国', ['Karamay', 'Kelamayi', '克拉玛依市'], 45.5799, 84.8892, 'Asia/Shanghai'],
  ['cn-kashgar', '喀什', '新疆维吾尔自治区', '中国', ['Kashgar', 'Kashi', '喀什市', '喀什地区'], 39.4677, 75.9898, 'Asia/Shanghai'],
  ['cn-turpan', '吐鲁番', '新疆维吾尔自治区', '中国', ['Turpan', 'Tulufan', '吐鲁番市'], 42.9513, 89.1898, 'Asia/Shanghai'],
  ['cn-yining', '伊宁', '新疆维吾尔自治区', '中国', ['Yining', 'Ghulja', '伊宁市', '伊犁'], 43.9169, 81.3242, 'Asia/Shanghai'],
  ['cn-korla', '库尔勒', '新疆维吾尔自治区', '中国', ['Korla', 'Kuerle', '库尔勒市'], 41.7641, 86.1453, 'Asia/Shanghai'],
  ['cn-aksu', '阿克苏', '新疆维吾尔自治区', '中国', ['Aksu', 'Akesu', '阿克苏市'], 41.1688, 80.2606, 'Asia/Shanghai'],
  ['cn-hami', '哈密', '新疆维吾尔自治区', '中国', ['Hami', 'Kumul', '哈密市'], 42.8185, 93.5149, 'Asia/Shanghai'],

  // 港澳特别行政区 (2)
  ['cn-hongkong', '香港', '香港特别行政区', '中国', ['Hong Kong', 'HongKong', 'HK', '香港特别行政区', '香港岛'], 22.3193, 114.1694, 'Asia/Hong_Kong'],
  ['cn-macau', '澳门', '澳门特别行政区', '中国', ['Macau', 'Macao', 'MO', '澳门特别行政区'], 22.1987, 113.5439, 'Asia/Macau'],

  // 台湾省 (6)
  ['cn-taipei', '台北', '台湾省', '中国', ['Taipei', 'Taibei', 'TPE', '台北市', '臺北'], 25.033, 121.5654, 'Asia/Taipei'],
  ['cn-kaohsiung', '高雄', '台湾省', '中国', ['Kaohsiung', 'Gaoxiong', 'KHH', '高雄市'], 22.6273, 120.3014, 'Asia/Taipei'],
  ['cn-taichung', '台中', '台湾省', '中国', ['Taichung', 'Taizhong', '台中市', '臺中'], 24.1477, 120.6736, 'Asia/Taipei'],
  ['cn-tainan', '台南', '台湾省', '中国', ['Tainan', '台南市', '臺南'], 22.9997, 120.227, 'Asia/Taipei'],
  ['cn-taoyuan', '桃园', '台湾省', '中国', ['Taoyuan', '桃园市'], 24.9936, 121.301, 'Asia/Taipei'],
  ['cn-hsinchu', '新竹', '台湾省', '中国', ['Hsinchu', 'Xinzhu', '新竹市'], 24.8138, 120.9675, 'Asia/Taipei'],
];

const GLOBAL_CITY_SEEDS: readonly CitySeed[] = [
  // 大洋洲 (8)
  ['au-sydney', '悉尼', '新南威尔士州', '澳大利亚', ['Sydney', 'SYD', '雪梨'], -33.8688, 151.2093, 'Australia/Sydney'],
  ['au-melbourne', '墨尔本', '维多利亚州', '澳大利亚', ['Melbourne', 'MEL'], -37.8136, 144.9631, 'Australia/Melbourne'],
  ['au-darwin', '达尔文', '北领地', '澳大利亚', ['Darwin', 'DRW'], -12.4634, 130.8456, 'Australia/Darwin'],
  ['au-brisbane', '布里斯班', '昆士兰州', '澳大利亚', ['Brisbane', 'BNE'], -27.4698, 153.0251, 'Australia/Brisbane'],
  ['au-perth', '珀斯', '西澳大利亚州', '澳大利亚', ['Perth', 'PER'], -31.9505, 115.8605, 'Australia/Perth'],
  ['au-adelaide', '阿德莱德', '南澳大利亚州', '澳大利亚', ['Adelaide', 'ADL'], -34.9285, 138.6007, 'Australia/Adelaide'],
  ['au-lord-howe', '豪勋爵岛', '新南威尔士州', '澳大利亚', ['Lord Howe Island', 'Lord Howe', 'LHI'], -31.5553, 159.0821, 'Australia/Lord_Howe'],
  ['nz-auckland', '奥克兰', undefined, '新西兰', ['Auckland', 'AKL'], -36.8485, 174.7633, 'Pacific/Auckland'],
  ['nz-wellington', '惠灵顿', undefined, '新西兰', ['Wellington', 'WLG'], -41.2865, 174.7762, 'Pacific/Auckland'],

  // 欧洲 (18)
  ['no-tromso', '特罗姆瑟', undefined, '挪威', ['Tromsø', 'Tromso', 'TOS'], 69.6492, 18.9553, 'Europe/Oslo'],
  ['no-oslo', '奥斯陆', undefined, '挪威', ['Oslo', 'OSL'], 59.9139, 10.7522, 'Europe/Oslo'],
  ['gb-london', '伦敦', '英格兰', '英国', ['London', 'LON', 'LHR'], 51.5074, -0.1278, 'Europe/London'],
  ['gb-edinburgh', '爱丁堡', '苏格兰', '英国', ['Edinburgh', 'EDI'], 55.9533, -3.1883, 'Europe/London'],
  ['ie-dublin', '都柏林', undefined, '爱尔兰', ['Dublin', 'DUB'], 53.3498, -6.2603, 'Europe/Dublin'],
  ['fr-paris', '巴黎', undefined, '法国', ['Paris', 'PAR', 'CDG'], 48.8566, 2.3522, 'Europe/Paris'],
  ['de-berlin', '柏林', undefined, '德国', ['Berlin', 'BER'], 52.52, 13.405, 'Europe/Berlin'],
  ['de-munich', '慕尼黑', '巴伐利亚', '德国', ['Munich', 'München', 'Munchen', 'MUC'], 48.1351, 11.582, 'Europe/Berlin'],
  ['de-frankfurt', '法兰克福', undefined, '德国', ['Frankfurt', 'FRA'], 50.1109, 8.6821, 'Europe/Berlin'],
  ['ch-zurich', '苏黎世', undefined, '瑞士', ['Zurich', 'Zürich', 'ZRH'], 47.3769, 8.5417, 'Europe/Zurich'],
  ['nl-amsterdam', '阿姆斯特丹', undefined, '荷兰', ['Amsterdam', 'AMS'], 52.3676, 4.9041, 'Europe/Amsterdam'],
  ['it-rome', '罗马', undefined, '意大利', ['Rome', 'Roma', 'ROM'], 41.9028, 12.4964, 'Europe/Rome'],
  ['es-madrid', '马德里', undefined, '西班牙', ['Madrid', 'MAD'], 40.4168, -3.7038, 'Europe/Madrid'],
  ['at-vienna', '维也纳', undefined, '奥地利', ['Vienna', 'Wien', 'VIE'], 48.2082, 16.3738, 'Europe/Vienna'],
  ['se-stockholm', '斯德哥尔摩', undefined, '瑞典', ['Stockholm', 'STO'], 59.3293, 18.0686, 'Europe/Stockholm'],
  ['fi-helsinki', '赫尔辛基', undefined, '芬兰', ['Helsinki', 'HEL'], 60.1699, 24.9384, 'Europe/Helsinki'],
  ['is-reykjavik', '雷克雅未克', undefined, '冰岛', ['Reykjavik', 'Reykjavík', 'REK'], 64.1466, -21.9426, 'Atlantic/Reykjavik'],
  ['ru-moscow', '莫斯科', undefined, '俄罗斯', ['Moscow', 'Moskva', 'MOW'], 55.7558, 37.6173, 'Europe/Moscow'],
  ['tr-istanbul', '伊斯坦布尔', undefined, '土耳其', ['Istanbul', 'IST'], 41.0082, 28.9784, 'Europe/Istanbul'],
  ['gr-athens', '雅典', undefined, '希腊', ['Athens', 'ATH'], 37.9838, 23.7275, 'Europe/Athens'],

  // 美洲 (14)
  ['us-new-york', '纽约', '纽约州', '美国', ['New York', 'New York City', 'NYC', 'NY'], 40.7128, -74.006, 'America/New_York'],
  ['us-san-francisco', '旧金山', '加利福尼亚州', '美国', ['San Francisco', 'SF', 'SFO', '三藩市'], 37.7749, -122.4194, 'America/Los_Angeles'],
  ['us-los-angeles', '洛杉矶', '加利福尼亚州', '美国', ['Los Angeles', 'LA', 'LAX'], 34.0522, -118.2437, 'America/Los_Angeles'],
  ['us-chicago', '芝加哥', '伊利诺伊州', '美国', ['Chicago', 'CHI', 'ORD'], 41.8781, -87.6298, 'America/Chicago'],
  ['us-seattle', '西雅图', '华盛顿州', '美国', ['Seattle', 'SEA'], 47.6062, -122.3321, 'America/Los_Angeles'],
  ['us-boston', '波士顿', '马萨诸塞州', '美国', ['Boston', 'BOS'], 42.3601, -71.0589, 'America/New_York'],
  ['us-washington', '华盛顿', '哥伦比亚特区', '美国', ['Washington', 'Washington DC', 'Washington, D.C.', 'DC'], 38.9072, -77.0369, 'America/New_York'],
  ['us-honolulu', '檀香山', '夏威夷州', '美国', ['Honolulu', 'Hawaii', 'HNL', '火奴鲁鲁'], 21.3069, -157.8583, 'Pacific/Honolulu'],
  ['ca-vancouver', '温哥华', '不列颠哥伦比亚省', '加拿大', ['Vancouver', 'YVR'], 49.2827, -123.1207, 'America/Vancouver'],
  ['ca-toronto', '多伦多', '安大略省', '加拿大', ['Toronto', 'YYZ'], 43.6532, -79.3832, 'America/Toronto'],
  ['ca-montreal', '蒙特利尔', '魁北克省', '加拿大', ['Montreal', 'Montréal', 'YUL'], 45.5017, -73.5673, 'America/Toronto'],
  ['mx-ciudad-juarez', '华雷斯城', '奇瓦瓦州', '墨西哥', ['Ciudad Juárez', 'Ciudad Juarez', 'Juarez', 'Juárez', 'CJS'], 31.6904, -106.4245, 'America/Ciudad_Juarez'],
  ['mx-mexico-city', '墨西哥城', undefined, '墨西哥', ['Mexico City', 'Ciudad de México', 'CDMX'], 19.4326, -99.1332, 'America/Mexico_City'],
  ['br-sao-paulo', '圣保罗', undefined, '巴西', ['São Paulo', 'Sao Paulo', 'GRU'], -23.5505, -46.6333, 'America/Sao_Paulo'],
  ['ar-buenos-aires', '布宜诺斯艾利斯', undefined, '阿根廷', ['Buenos Aires', 'BUE'], -34.6037, -58.3816, 'America/Argentina/Buenos_Aires'],
  ['cl-santiago', '圣地亚哥', undefined, '智利', ['Santiago', 'SCL'], -33.4489, -70.6693, 'America/Santiago'],

  // 亚洲（中国以外）与中东 (16)
  ['jp-tokyo', '东京', undefined, '日本', ['Tokyo', 'TYO', 'NRT', 'HND'], 35.6762, 139.6503, 'Asia/Tokyo'],
  ['jp-osaka', '大阪', undefined, '日本', ['Osaka', 'OSA', 'KIX'], 34.6937, 135.5023, 'Asia/Tokyo'],
  ['jp-kyoto', '京都', undefined, '日本', ['Kyoto'], 35.0116, 135.7681, 'Asia/Tokyo'],
  ['jp-sapporo', '札幌', '北海道', '日本', ['Sapporo', 'SPK'], 43.0618, 141.3545, 'Asia/Tokyo'],
  ['kr-seoul', '首尔', undefined, '韩国', ['Seoul', 'SEL', 'ICN', '汉城'], 37.5665, 126.978, 'Asia/Seoul'],
  ['kr-busan', '釜山', undefined, '韩国', ['Busan', 'Pusan', 'PUS'], 35.1796, 129.0756, 'Asia/Seoul'],
  ['sg-singapore', '新加坡', undefined, '新加坡', ['Singapore', 'SIN', 'SG', '狮城'], 1.3521, 103.8198, 'Asia/Singapore'],
  ['th-bangkok', '曼谷', undefined, '泰国', ['Bangkok', 'BKK'], 13.7563, 100.5018, 'Asia/Bangkok'],
  ['my-kuala-lumpur', '吉隆坡', undefined, '马来西亚', ['Kuala Lumpur', 'KL', 'KUL'], 3.139, 101.6869, 'Asia/Kuala_Lumpur'],
  ['id-jakarta', '雅加达', undefined, '印度尼西亚', ['Jakarta', 'JKT'], -6.2088, 106.8456, 'Asia/Jakarta'],
  ['ph-manila', '马尼拉', undefined, '菲律宾', ['Manila', 'MNL'], 14.5995, 120.9842, 'Asia/Manila'],
  ['vn-ho-chi-minh', '胡志明市', undefined, '越南', ['Ho Chi Minh City', 'Saigon', 'SGN', '胡志明'], 10.8231, 106.6297, 'Asia/Ho_Chi_Minh'],
  ['in-new-delhi', '新德里', undefined, '印度', ['New Delhi', 'Delhi', 'DEL', '德里'], 28.6139, 77.209, 'Asia/Kolkata'],
  ['in-mumbai', '孟买', undefined, '印度', ['Mumbai', 'Bombay', 'BOM'], 19.076, 72.8777, 'Asia/Kolkata'],
  ['ae-dubai', '迪拜', undefined, '阿联酋', ['Dubai', 'DXB'], 25.2048, 55.2708, 'Asia/Dubai'],
  ['qa-doha', '多哈', undefined, '卡塔尔', ['Doha', 'DOH'], 25.2854, 51.531, 'Asia/Qatar'],

  // 非洲 (5)
  ['ma-casablanca', '卡萨布兰卡', undefined, '摩洛哥', ['Casablanca', 'CAS'], 33.5731, -7.5898, 'Africa/Casablanca'],
  ['lr-monrovia', '蒙罗维亚', undefined, '利比里亚', ['Monrovia', 'MLW'], 6.3156, -10.8074, 'Africa/Monrovia'],
  ['eg-cairo', '开罗', undefined, '埃及', ['Cairo', 'CAI'], 30.0444, 31.2357, 'Africa/Cairo'],
  ['za-johannesburg', '约翰内斯堡', undefined, '南非', ['Johannesburg', 'JNB'], -26.2041, 28.0473, 'Africa/Johannesburg'],
  ['ke-nairobi', '内罗毕', undefined, '肯尼亚', ['Nairobi', 'NBO'], -1.2921, 36.8219, 'Africa/Nairobi'],
];

function materializeEntry(seed: CitySeed): CityCatalogEntry {
  const [id, nameCn, provinceCn, countryCn, aliases, latitude, longitude, ianaTimezone] = seed;
  return {
    id,
    nameCn,
    ...(provinceCn ? { provinceCn } : {}),
    countryCn,
    aliases: [...aliases],
    latitude,
    longitude,
    ianaTimezone,
  };
}

export const CITY_CATALOG: readonly CityCatalogEntry[] = Object.freeze([
  ...CHINA_CITY_SEEDS.map(materializeEntry),
  ...GLOBAL_CITY_SEEDS.map(materializeEntry),
]);

// ============================================================================
// Normalization, Administrative Affix Stripping & Fuzzy Search Indexing
// ============================================================================

const PROVINCE_PREFIX_RULES: ReadonlyArray<{ prefix: string; canonicalProvince: string; isMunicipalityOrSar?: boolean }> = [
  { prefix: '新疆维吾尔自治区', canonicalProvince: '新疆维吾尔自治区' },
  { prefix: '广西壮族自治区', canonicalProvince: '广西壮族自治区' },
  { prefix: '宁夏回族自治区', canonicalProvince: '宁夏回族自治区' },
  { prefix: '内蒙古自治区', canonicalProvince: '内蒙古自治区' },
  { prefix: '西藏自治区', canonicalProvince: '西藏自治区' },
  { prefix: '香港特别行政区', canonicalProvince: '香港特别行政区', isMunicipalityOrSar: true },
  { prefix: '澳门特别行政区', canonicalProvince: '澳门特别行政区', isMunicipalityOrSar: true },
  { prefix: '黑龙江省', canonicalProvince: '黑龙江省' },
  { prefix: '北京市', canonicalProvince: '北京市', isMunicipalityOrSar: true },
  { prefix: '天津市', canonicalProvince: '天津市', isMunicipalityOrSar: true },
  { prefix: '上海市', canonicalProvince: '上海市', isMunicipalityOrSar: true },
  { prefix: '重庆市', canonicalProvince: '重庆市', isMunicipalityOrSar: true },
  { prefix: '河北省', canonicalProvince: '河北省' },
  { prefix: '山西省', canonicalProvince: '山西省' },
  { prefix: '辽宁省', canonicalProvince: '辽宁省' },
  { prefix: '吉林省', canonicalProvince: '吉林省' },
  { prefix: '江苏省', canonicalProvince: '江苏省' },
  { prefix: '浙江省', canonicalProvince: '浙江省' },
  { prefix: '安徽省', canonicalProvince: '安徽省' },
  { prefix: '福建省', canonicalProvince: '福建省' },
  { prefix: '江西省', canonicalProvince: '江西省' },
  { prefix: '山东省', canonicalProvince: '山东省' },
  { prefix: '河南省', canonicalProvince: '河南省' },
  { prefix: '湖北省', canonicalProvince: '湖北省' },
  { prefix: '湖南省', canonicalProvince: '湖南省' },
  { prefix: '广东省', canonicalProvince: '广东省' },
  { prefix: '海南省', canonicalProvince: '海南省' },
  { prefix: '四川省', canonicalProvince: '四川省' },
  { prefix: '贵州省', canonicalProvince: '贵州省' },
  { prefix: '云南省', canonicalProvince: '云南省' },
  { prefix: '陕西省', canonicalProvince: '陕西省' },
  { prefix: '甘肃省', canonicalProvince: '甘肃省' },
  { prefix: '青海省', canonicalProvince: '青海省' },
  { prefix: '台湾省', canonicalProvince: '台湾省' },
];

const SHORT_PROVINCE_MAP: ReadonlyMap<string, string> = new Map([
  ['新疆', '新疆维吾尔自治区'],
  ['广西', '广西壮族自治区'],
  ['宁夏', '宁夏回族自治区'],
  ['内蒙古', '内蒙古自治区'],
  ['西藏', '西藏自治区'],
  ['黑龙江', '黑龙江省'],
  ['河北', '河北省'],
  ['山西', '山西省'],
  ['辽宁', '辽宁省'],
  ['吉林', '吉林省'],
  ['江苏', '江苏省'],
  ['浙江', '浙江省'],
  ['安徽', '安徽省'],
  ['福建', '福建省'],
  ['江西', '江西省'],
  ['山东', '山东省'],
  ['河南', '河南省'],
  ['湖北', '湖北省'],
  ['湖南', '湖南省'],
  ['广东', '广东省'],
  ['海南', '海南省'],
  ['四川', '四川省'],
  ['贵州', '贵州省'],
  ['云南', '云南省'],
  ['陕西', '陕西省'],
  ['甘肃', '甘肃省'],
  ['青海', '青海省'],
  ['台湾', '台湾省'],
]);

const COUNTRY_NAMES_SET: ReadonlySet<string> = new Set([
  '中国',
  '中华人民共和国',
  '中国大陆',
  'china',
  'prc',
  'usa',
  'us',
  'uk',
  'united states',
  'united kingdom',
  'australia',
  'norway',
  'canada',
  'japan',
  'korea',
  'mexico',
  ...CITY_CATALOG.map((c) => normalizeRaw(c.countryCn)),
]);

const GENERIC_ADMIN_STOPWORDS: ReadonlySet<string> = new Set([
  'city',
  'town',
  'province',
  'state',
  'county',
  'district',
  'region',
  'island',
  '市',
  '省',
  '区',
  '县',
]);

function normalizeRaw(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/ø/g, 'o')
    .replace(/æ/g, 'ae')
    .replace(/ß/g, 'ss')
    .replace(/ł/g, 'l')
    .replace(/đ/g, 'd')
    .replace(/['’`]/g, '')
    .replace(/[·•,，、/|()（）\-_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function stripChineseAdminSuffix(token: string): string {
  // Handle "<City>市<District>(区|县|新区)" -> "<City>"
  const cityWithDistrict = /^([\u4e00-\u9fa5]{2,8})市[\u4e00-\u9fa5]{1,8}(?:新区|区|县|旗|镇|乡|街道)$/.exec(token);
  if (cityWithDistrict?.[1]) {
    return cityWithDistrict[1];
  }

  const suffixes = [
    '特别行政区',
    '维吾尔自治区',
    '壮族自治区',
    '回族自治区',
    '自治区',
    '自治州',
    '地区',
    '新区',
    '省',
    '市',
    '区',
    '县',
    '盟',
    '旗',
  ];

  let out = token;
  for (const suffix of suffixes) {
    if (out.endsWith(suffix) && out.length - suffix.length >= 2) {
      out = out.slice(0, -suffix.length);
      break;
    }
  }
  return out;
}

interface ParsedQuery {
  rawNormalized: string;
  primaryTerm: string;
  cityCandidates: string[];
  provinceHint: string | null;
}

function parseLocationQuery(raw: string): ParsedQuery {
  const rawNormalized = normalizeRaw(raw);
  if (!rawNormalized) {
    return { rawNormalized: '', primaryTerm: '', cityCandidates: [], provinceHint: null };
  }

  const segments = rawNormalized.split(' ').filter(Boolean);
  let provinceHint: string | null = null;
  const candidateSet = new Set<string>();

  // 1. Inspect combined compact form without spaces for CJK full addresses (e.g. "中国辽宁省沈阳市和平区")
  const compact = rawNormalized.replace(/\s+/g, '');
  let cjkWork = compact
    .replace(/^中华人民共和国/, '')
    .replace(/^中国大陆/, '')
    .replace(/^中国/, '');

  for (const rule of PROVINCE_PREFIX_RULES) {
    if (cjkWork.startsWith(rule.prefix)) {
      provinceHint = rule.canonicalProvince;
      const rest = cjkWork.slice(rule.prefix.length);
      if (rule.isMunicipalityOrSar) {
        // e.g. "北京市朝阳区" -> "北京", "香港特别行政区" -> "香港"
        const baseCity = stripChineseAdminSuffix(rule.prefix);
        candidateSet.add(baseCity);
        cjkWork = baseCity;
      } else if (rest.length > 0) {
        cjkWork = rest;
        candidateSet.add(stripChineseAdminSuffix(rest));
      } else {
        candidateSet.add(rule.canonicalProvince);
      }
      break;
    }
  }

  if (cjkWork.length > 0) {
    const stripped = stripChineseAdminSuffix(cjkWork);
    if (stripped.length > 0) {
      candidateSet.add(stripped);
    }
    candidateSet.add(cjkWork);
  }

  // 2. Inspect individual space/separator-delimited segments (handles "中国 · 沈阳", "shenyang, liaoning, china")
  const meaningfulSegments: string[] = [];
  for (const seg of segments) {
    if (COUNTRY_NAMES_SET.has(seg) || GENERIC_ADMIN_STOPWORDS.has(seg)) continue;

    const fullProv = PROVINCE_PREFIX_RULES.find((r) => r.prefix === seg);
    if (fullProv) {
      provinceHint = provinceHint ?? fullProv.canonicalProvince;
      if (fullProv.isMunicipalityOrSar) {
        const base = stripChineseAdminSuffix(fullProv.prefix);
        candidateSet.add(base);
        meaningfulSegments.push(base);
      }
      continue;
    }

    const shortProv = SHORT_PROVINCE_MAP.get(seg);
    if (shortProv && segments.length > 1) {
      // Only treat short province name as province hint when there are other tokens (e.g. "辽宁 沈阳"),
      // keeping single-token "吉林" eligible to match 吉林市 or 吉林省.
      provinceHint = provinceHint ?? shortProv;
      continue;
    }

    let segWork = seg;
    for (const rule of PROVINCE_PREFIX_RULES) {
      if (segWork.startsWith(rule.prefix)) {
        provinceHint = provinceHint ?? rule.canonicalProvince;
        if (rule.isMunicipalityOrSar) {
          segWork = stripChineseAdminSuffix(rule.prefix);
        } else if (segWork.length > rule.prefix.length) {
          segWork = segWork.slice(rule.prefix.length);
        }
        break;
      }
    }

    const cleanedSeg = stripChineseAdminSuffix(segWork);
    if (cleanedSeg && !GENERIC_ADMIN_STOPWORDS.has(cleanedSeg)) {
      candidateSet.add(cleanedSeg);
      meaningfulSegments.push(cleanedSeg);
    }
    if (segWork && segWork !== cleanedSeg && !GENERIC_ADMIN_STOPWORDS.has(segWork)) {
      candidateSet.add(segWork);
    }
  }

  // Multi-word English city names (e.g. "new york", "san francisco", "ciudad juarez", "lord howe island")
  if (meaningfulSegments.length >= 2) {
    candidateSet.add(meaningfulSegments.join(' '));
    // Also add first two tokens for strings like "new york, usa" or "ciudad juarez, mexico"
    candidateSet.add(meaningfulSegments.slice(0, 2).join(' '));
  }

  // Also preserve the raw normalized string (and allow bare country searches like "日本" in searchCities)
  if (!COUNTRY_NAMES_SET.has(rawNormalized) || candidateSet.size === 0) {
    candidateSet.add(rawNormalized);
  }

  const cityCandidates = Array.from(candidateSet).filter(Boolean);
  const primaryTerm = meaningfulSegments.join(' ') || stripChineseAdminSuffix(cjkWork) || rawNormalized;

  return {
    rawNormalized,
    primaryTerm,
    cityCandidates,
    provinceHint,
  };
}

interface IndexedCity {
  entry: CityCatalogEntry;
  nameNorm: string;
  provinceNorm: string;
  provinceShortNorm: string;
  countryNorm: string;
  aliasNorms: string[];
  aliasCompactNorms: string[];
}

const INDEXED_CITIES: readonly IndexedCity[] = CITY_CATALOG.map((entry) => {
  const nameNorm = normalizeRaw(entry.nameCn);
  const provinceNorm = entry.provinceCn ? normalizeRaw(entry.provinceCn) : '';
  const provinceShortNorm = entry.provinceCn ? stripChineseAdminSuffix(provinceNorm) : '';
  const countryNorm = normalizeRaw(entry.countryCn);
  const aliasSet = new Set<string>();
  const aliasCompactSet = new Set<string>();
  for (const alias of entry.aliases) {
    const norm = normalizeRaw(alias);
    if (norm) {
      aliasSet.add(norm);
      aliasCompactSet.add(norm.replace(/\s+/g, ''));
    }
  }
  return {
    entry,
    nameNorm,
    provinceNorm,
    provinceShortNorm,
    countryNorm,
    aliasNorms: Array.from(aliasSet),
    aliasCompactNorms: Array.from(aliasCompactSet),
  };
});

function scoreCityAgainstQuery(city: IndexedCity, parsed: ParsedQuery): number {
  let best = 0;

  for (const term of parsed.cityCandidates) {
    if (!term) continue;
    const termCompact = term.replace(/\s+/g, '');

    if (city.nameNorm === term) {
      best = Math.max(best, 100);
    } else if (city.aliasNorms.includes(term) || city.aliasCompactNorms.includes(termCompact)) {
      best = Math.max(best, 96);
    } else if (term.length >= 2 && city.nameNorm.startsWith(term)) {
      best = Math.max(best, 84);
    } else if (
      term.length >= 2 &&
      (city.aliasNorms.some((a) => a.startsWith(term)) ||
        city.aliasCompactNorms.some((a) => a.startsWith(termCompact)))
    ) {
      best = Math.max(best, 80);
    } else if (term.length >= 2 && city.nameNorm.includes(term)) {
      best = Math.max(best, 72);
    } else if (
      term.length >= 2 &&
      (city.aliasNorms.some((a) => a.includes(term)) ||
        city.aliasCompactNorms.some((a) => a.includes(termCompact)))
    ) {
      best = Math.max(best, 68);
    } else if (
      city.provinceNorm &&
      (city.provinceNorm === term || city.provinceShortNorm === term || city.provinceNorm.includes(term)) &&
      term.length >= 2
    ) {
      best = Math.max(best, 48);
    } else if (city.countryNorm === term && term.length >= 2) {
      best = Math.max(best, 35);
    }
  }

  // Province hint bonus when user specified e.g. "辽宁省沈阳市" or "吉林省长春市"
  if (parsed.provinceHint && city.entry.provinceCn) {
    if (city.entry.provinceCn === parsed.provinceHint) {
      if (best >= 68) {
        best += 12;
      } else if (best === 0 && parsed.cityCandidates.length === 1 && parsed.cityCandidates[0] === parsed.provinceHint) {
        best = 50;
      }
    } else if (best > 0 && best < 100) {
      // Penalize mismatched province when an explicit province hint was provided
      best -= 15;
    }
  }

  return best;
}

/**
 * Searches the offline China + Global city catalog with fuzzy Chinese/Pinyin/English matching.
 */
export function searchCities(query: string, limit = 12): CityCatalogEntry[] {
  if (limit <= 0) {
    return [];
  }
  const trimmed = query.trim();
  if (!trimmed) {
    return CITY_CATALOG.slice(0, limit);
  }

  const parsed = parseLocationQuery(trimmed);
  if (parsed.cityCandidates.length === 0) {
    return [];
  }

  const scored: Array<{ entry: CityCatalogEntry; score: number; order: number }> = [];
  for (let i = 0; i < INDEXED_CITIES.length; i++) {
    const city = INDEXED_CITIES[i]!;
    const score = scoreCityAgainstQuery(city, parsed);
    if (score >= 35) {
      scored.push({ entry: city.entry, score, order: i });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.order - b.order);
  return scored.slice(0, limit).map((item) => item.entry);
}

/**
 * Resolves a city entry from Chinese full administrative names, short names, country-prefixed strings,
 * or English/Pinyin names. Returns null when no reliable match exists.
 */
export function resolveCityByName(name: string): CityCatalogEntry | null {
  const trimmed = name.trim();
  if (!trimmed) {
    return null;
  }

  const parsed = parseLocationQuery(trimmed);
  if (parsed.cityCandidates.length === 0) {
    return null;
  }

  let bestCity: CityCatalogEntry | null = null;
  let bestScore = 0;

  for (const city of INDEXED_CITIES) {
    const score = scoreCityAgainstQuery(city, parsed);
    if (score > bestScore) {
      bestScore = score;
      bestCity = city.entry;
    }
  }

  // Require at least a direct city/alias match (>= 68) so bare province/unmatched strings never misresolve.
  return bestScore >= 68 ? bestCity : null;
}
