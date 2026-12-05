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

  // 辽宁省 (14 地级市全量)
  ['cn-shenyang', '沈阳', '辽宁省', '中国', ['Shenyang', 'SY', '沈阳市', '辽宁沈阳', '盛京'], 41.8057, 123.4315, 'Asia/Shanghai'],
  ['cn-dalian', '大连', '辽宁省', '中国', ['Dalian', 'DL', '大连市'], 38.914, 121.6147, 'Asia/Shanghai'],
  ['cn-anshan', '鞍山', '辽宁省', '中国', ['Anshan', '鞍山市'], 41.1078, 122.9946, 'Asia/Shanghai'],
  ['cn-fushun', '抚顺', '辽宁省', '中国', ['Fushun', '抚顺市'], 41.8808, 123.9572, 'Asia/Shanghai'],
  ['cn-benxi', '本溪', '辽宁省', '中国', ['Benxi', '本溪市'], 41.2942, 123.7665, 'Asia/Shanghai'],
  ['cn-dandong', '丹东', '辽宁省', '中国', ['Dandong', '丹东市'], 40.0005, 124.3544, 'Asia/Shanghai'],
  ['cn-jinzhou', '锦州', '辽宁省', '中国', ['Jinzhou', '锦州市'], 41.1078, 121.127, 'Asia/Shanghai'],
  ['cn-yingkou', '营口', '辽宁省', '中国', ['Yingkou', '营口市'], 40.667, 122.2354, 'Asia/Shanghai'],
  ['cn-fuxin', '阜新', '辽宁省', '中国', ['Fuxin', '阜新市'], 42.0216, 121.6703, 'Asia/Shanghai'],
  ['cn-liaoyang', '辽阳', '辽宁省', '中国', ['Liaoyang', '辽阳市'], 41.2673, 123.2369, 'Asia/Shanghai'],
  ['cn-panjin', '盘锦', '辽宁省', '中国', ['Panjin', '盘锦市'], 41.1199, 122.0707, 'Asia/Shanghai'],
  ['cn-tieling', '铁岭', '辽宁省', '中国', ['Tieling', '铁岭市'], 42.223, 123.7262, 'Asia/Shanghai'],
  ['cn-chaoyang-ln', '朝阳', '辽宁省', '中国', ['Chaoyang', '朝阳市', '辽宁朝阳'], 41.5737, 120.4504, 'Asia/Shanghai'],
  ['cn-huludao', '葫芦岛', '辽宁省', '中国', ['Huludao', '葫芦岛市'], 40.711, 120.8369, 'Asia/Shanghai'],

  // 吉林省 (9 地级行政区全量)
  ['cn-changchun', '长春', '吉林省', '中国', ['Changchun', 'CC', '长春市'], 43.8171, 125.3235, 'Asia/Shanghai'],
  ['cn-jilin', '吉林', '吉林省', '中国', ['Jilin', 'Jilin City', '吉林市'], 43.8378, 126.5495, 'Asia/Shanghai'],
  ['cn-siping', '四平', '吉林省', '中国', ['Siping', '四平市'], 43.1664, 124.3504, 'Asia/Shanghai'],
  ['cn-liaoyuan', '辽源', '吉林省', '中国', ['Liaoyuan', '辽源市'], 42.8879, 125.1435, 'Asia/Shanghai'],
  ['cn-tonghua', '通化', '吉林省', '中国', ['Tonghua', '通化市'], 41.7284, 125.9397, 'Asia/Shanghai'],
  ['cn-baishan', '白山', '吉林省', '中国', ['Baishan', '白山市'], 41.9399, 126.4236, 'Asia/Shanghai'],
  ['cn-songyuan', '松原', '吉林省', '中国', ['Songyuan', '松原市'], 45.1418, 124.8251, 'Asia/Shanghai'],
  ['cn-baicheng', '白城', '吉林省', '中国', ['Baicheng', '白城市'], 45.6196, 122.839, 'Asia/Shanghai'],
  ['cn-yanji', '延吉', '吉林省', '中国', ['Yanji', 'Yanbian', '延吉市', '延边', '延边州', '延边朝鲜族自治州'], 42.8913, 129.5089, 'Asia/Shanghai'],

  // 黑龙江省 (13 地级行政区全量 + 抚远/漠河)
  ['cn-harbin', '哈尔滨', '黑龙江省', '中国', ['Harbin', 'Haerbin', 'HRB', '哈尔滨市'], 45.8038, 126.5349, 'Asia/Shanghai'],
  ['cn-qiqihar', '齐齐哈尔', '黑龙江省', '中国', ['Qiqihar', 'Qiqihaer', '齐齐哈尔市'], 47.3543, 123.9182, 'Asia/Shanghai'],
  ['cn-jixi', '鸡西', '黑龙江省', '中国', ['Jixi', '鸡西市'], 45.2951, 130.9693, 'Asia/Shanghai'],
  ['cn-hegang', '鹤岗', '黑龙江省', '中国', ['Hegang', '鹤岗市'], 47.3499, 130.2981, 'Asia/Shanghai'],
  ['cn-shuangyashan', '双鸭山', '黑龙江省', '中国', ['Shuangyashan', '双鸭山市'], 46.6469, 131.1595, 'Asia/Shanghai'],
  ['cn-daqing', '大庆', '黑龙江省', '中国', ['Daqing', '大庆市'], 46.5893, 125.1038, 'Asia/Shanghai'],
  ['cn-yichun-hlj', '伊春', '黑龙江省', '中国', ['Yichun', '伊春市'], 47.7275, 128.8405, 'Asia/Shanghai'],
  ['cn-jiamusi', '佳木斯', '黑龙江省', '中国', ['Jiamusi', '佳木斯市'], 46.7999, 130.3189, 'Asia/Shanghai'],
  ['cn-qitaihe', '七台河', '黑龙江省', '中国', ['Qitaihe', '七台河市'], 45.7713, 131.0031, 'Asia/Shanghai'],
  ['cn-mudanjiang', '牡丹江', '黑龙江省', '中国', ['Mudanjiang', '牡丹江市'], 44.5517, 129.6332, 'Asia/Shanghai'],
  ['cn-heihe', '黑河', '黑龙江省', '中国', ['Heihe', '黑河市'], 50.2452, 127.5283, 'Asia/Shanghai'],
  ['cn-suihua', '绥化', '黑龙江省', '中国', ['Suihua', '绥化市'], 46.6538, 126.9688, 'Asia/Shanghai'],
  ['cn-daxinganling', '大兴安岭地区', '黑龙江省', '中国', ['Daxinganling', 'Jiagedaqi', '大兴安岭', '加格达奇'], 50.4252, 124.118, 'Asia/Shanghai'],
  ['cn-fuyuan', '抚远', '黑龙江省', '中国', ['Fuyuan', '抚远市', '抚远县'], 48.3647, 134.2958, 'Asia/Shanghai'],
  ['cn-mohe', '漠河', '黑龙江省', '中国', ['Mohe', '漠河市', '漠河县'], 52.972, 122.5362, 'Asia/Shanghai'],

  // 河北省 (11 地级市全量)
  ['cn-shijiazhuang', '石家庄', '河北省', '中国', ['Shijiazhuang', 'SJZ', '石家庄市'], 38.0428, 114.5149, 'Asia/Shanghai'],
  ['cn-tangshan', '唐山', '河北省', '中国', ['Tangshan', '唐山市'], 39.6309, 118.1802, 'Asia/Shanghai'],
  ['cn-qinhuangdao', '秦皇岛', '河北省', '中国', ['Qinhuangdao', '秦皇岛市'], 39.9354, 119.6005, 'Asia/Shanghai'],
  ['cn-handan', '邯郸', '河北省', '中国', ['Handan', '邯郸市'], 36.6256, 114.539, 'Asia/Shanghai'],
  ['cn-xingtai', '邢台', '河北省', '中国', ['Xingtai', '邢台市'], 37.0706, 114.5048, 'Asia/Shanghai'],
  ['cn-baoding', '保定', '河北省', '中国', ['Baoding', '保定市', '雄安'], 38.8739, 115.4648, 'Asia/Shanghai'],
  ['cn-zhangjiakou', '张家口', '河北省', '中国', ['Zhangjiakou', '张家口市'], 40.7675, 114.8863, 'Asia/Shanghai'],
  ['cn-chengde', '承德', '河北省', '中国', ['Chengde', '承德市'], 40.9541, 117.9624, 'Asia/Shanghai'],
  ['cn-cangzhou', '沧州', '河北省', '中国', ['Cangzhou', '沧州市'], 38.3045, 116.8388, 'Asia/Shanghai'],
  ['cn-langfang', '廊坊', '河北省', '中国', ['Langfang', '廊坊市'], 39.538, 116.6838, 'Asia/Shanghai'],
  ['cn-hengshui', '衡水', '河北省', '中国', ['Hengshui', '衡水市'], 37.7394, 115.6702, 'Asia/Shanghai'],

  // 山西省 (11 地级市全量)
  ['cn-taiyuan', '太原', '山西省', '中国', ['Taiyuan', 'TY', '太原市'], 37.8706, 112.5489, 'Asia/Shanghai'],
  ['cn-datong', '大同', '山西省', '中国', ['Datong', '大同市'], 40.0768, 113.3001, 'Asia/Shanghai'],
  ['cn-yangquan', '阳泉', '山西省', '中国', ['Yangquan', '阳泉市'], 37.8567, 113.5805, 'Asia/Shanghai'],
  ['cn-changzhi', '长治', '山西省', '中国', ['Changzhi', '长治市'], 36.1954, 113.1163, 'Asia/Shanghai'],
  ['cn-jincheng', '晋城', '山西省', '中国', ['Jincheng', '晋城市'], 35.4909, 112.8513, 'Asia/Shanghai'],
  ['cn-shuozhou', '朔州', '山西省', '中国', ['Shuozhou', '朔州市'], 39.3316, 112.4328, 'Asia/Shanghai'],
  ['cn-jinzhong', '晋中', '山西省', '中国', ['Jinzhong', 'Yuci', '晋中市', '榆次'], 37.687, 112.7527, 'Asia/Shanghai'],
  ['cn-yuncheng', '运城', '山西省', '中国', ['Yuncheng', '运城市'], 35.0264, 111.007, 'Asia/Shanghai'],
  ['cn-xinzhou', '忻州', '山西省', '中国', ['Xinzhou', '忻州市'], 38.4167, 112.7342, 'Asia/Shanghai'],
  ['cn-linfen', '临汾', '山西省', '中国', ['Linfen', '临汾市'], 36.088, 111.519, 'Asia/Shanghai'],
  ['cn-lvliang', '吕梁', '山西省', '中国', ['Lvliang', 'Luliang', 'Lishi', '吕梁市', '离石'], 37.5183, 111.1443, 'Asia/Shanghai'],

  // 内蒙古自治区 (12 地级行政区全量：9 地级市 + 3 盟 + 满洲里)
  ['cn-hohhot', '呼和浩特', '内蒙古自治区', '中国', ['Hohhot', 'Huhehaote', '呼和浩特市', '呼市'], 40.8426, 111.7492, 'Asia/Shanghai'],
  ['cn-baotou', '包头', '内蒙古自治区', '中国', ['Baotou', '包头市'], 40.6574, 109.8403, 'Asia/Shanghai'],
  ['cn-wuhai', '乌海', '内蒙古自治区', '中国', ['Wuhai', '乌海市'], 39.655, 106.7942, 'Asia/Shanghai'],
  ['cn-chifeng', '赤峰', '内蒙古自治区', '中国', ['Chifeng', '赤峰市'], 42.2578, 118.8869, 'Asia/Shanghai'],
  ['cn-tongliao', '通辽', '内蒙古自治区', '中国', ['Tongliao', '通辽市', '哲里木', '科尔沁'], 43.6525, 122.2442, 'Asia/Shanghai'],
  ['cn-ordos', '鄂尔多斯', '内蒙古自治区', '中国', ['Ordos', 'Eerduosi', '鄂尔多斯市', '东胜'], 39.6083, 109.7813, 'Asia/Shanghai'],
  ['cn-hulunbuir', '呼伦贝尔', '内蒙古自治区', '中国', ['Hulunbuir', 'Hulunbeier', 'Hailar', '呼伦贝尔市', '海拉尔'], 49.2116, 119.7657, 'Asia/Shanghai'],
  ['cn-bayannur', '巴彦淖尔', '内蒙古自治区', '中国', ['Bayannur', 'Bayannaoer', 'Linhe', '巴彦淖尔市', '临河'], 40.7432, 107.3877, 'Asia/Shanghai'],
  ['cn-ulanqab', '乌兰察布', '内蒙古自治区', '中国', ['Ulanqab', 'Wulanchabu', 'Jining', '乌兰察布市', '集宁'], 40.9948, 113.1326, 'Asia/Shanghai'],
  ['cn-hinggan', '兴安盟', '内蒙古自治区', '中国', ['Hinggan', 'Xinganmeng', 'Ulanhot', 'Wulanhaote', '兴安', '乌兰浩特', '乌兰浩特市'], 46.0776, 122.0377, 'Asia/Shanghai'],
  ['cn-xilingol', '锡林郭勒盟', '内蒙古自治区', '中国', ['Xilingol', 'Xilinguole', 'Xilinhot', 'Xilinhaote', '锡林郭勒', '锡林浩特', '锡林浩特市'], 43.9334, 116.0482, 'Asia/Shanghai'],
  ['cn-alxa', '阿拉善盟', '内蒙古自治区', '中国', ['Alxa', 'Alashan', 'Bayanhot', '阿拉善', '巴彦浩特', '阿拉善左旗'], 38.8519, 105.729, 'Asia/Shanghai'],
  ['cn-manzhouli', '满洲里', '内蒙古自治区', '中国', ['Manzhouli', '满洲里市'], 49.5978, 117.3786, 'Asia/Shanghai'],

  // 江苏省 (13 地级市全量)
  ['cn-nanjing', '南京', '江苏省', '中国', ['Nanjing', 'Nanking', 'NJ', '南京市'], 32.0603, 118.7969, 'Asia/Shanghai'],
  ['cn-wuxi', '无锡', '江苏省', '中国', ['Wuxi', '无锡市'], 31.4912, 120.3119, 'Asia/Shanghai'],
  ['cn-xuzhou', '徐州', '江苏省', '中国', ['Xuzhou', '徐州市'], 34.2058, 117.2841, 'Asia/Shanghai'],
  ['cn-changzhou', '常州', '江苏省', '中国', ['Changzhou', '常州市'], 31.8107, 119.9741, 'Asia/Shanghai'],
  ['cn-suzhou', '苏州', '江苏省', '中国', ['Suzhou', 'SZ', '苏州市', '昆山'], 31.2989, 120.5853, 'Asia/Shanghai'],
  ['cn-nantong', '南通', '江苏省', '中国', ['Nantong', '南通市'], 31.9802, 120.8943, 'Asia/Shanghai'],
  ['cn-lianyungang', '连云港', '江苏省', '中国', ['Lianyungang', '连云港市'], 34.5967, 119.2216, 'Asia/Shanghai'],
  ['cn-huaian', '淮安', '江苏省', '中国', ['Huaian', "Huai'an", '淮安市'], 33.6104, 119.0153, 'Asia/Shanghai'],
  ['cn-yancheng', '盐城', '江苏省', '中国', ['Yancheng', '盐城市'], 33.3474, 120.1636, 'Asia/Shanghai'],
  ['cn-yangzhou', '扬州', '江苏省', '中国', ['Yangzhou', '扬州市'], 32.3942, 119.4129, 'Asia/Shanghai'],
  ['cn-zhenjiang', '镇江', '江苏省', '中国', ['Zhenjiang', '镇江市'], 32.1878, 119.4258, 'Asia/Shanghai'],
  ['cn-taizhou-js', '泰州', '江苏省', '中国', ['Taizhou Jiangsu', '泰州市'], 32.4558, 119.9231, 'Asia/Shanghai'],
  ['cn-suqian', '宿迁', '江苏省', '中国', ['Suqian', '宿迁市'], 33.9632, 118.2755, 'Asia/Shanghai'],

  // 浙江省 (11 地级市全量 + 义乌)
  ['cn-hangzhou', '杭州', '浙江省', '中国', ['Hangzhou', 'HZ', '杭州市'], 30.2741, 120.1551, 'Asia/Shanghai'],
  ['cn-ningbo', '宁波', '浙江省', '中国', ['Ningbo', 'NB', '宁波市'], 29.8683, 121.544, 'Asia/Shanghai'],
  ['cn-wenzhou', '温州', '浙江省', '中国', ['Wenzhou', '温州市'], 27.9938, 120.6994, 'Asia/Shanghai'],
  ['cn-jiaxing', '嘉兴', '浙江省', '中国', ['Jiaxing', '嘉兴市'], 30.7468, 120.7555, 'Asia/Shanghai'],
  ['cn-huzhou', '湖州', '浙江省', '中国', ['Huzhou', '湖州市'], 30.8943, 120.0868, 'Asia/Shanghai'],
  ['cn-shaoxing', '绍兴', '浙江省', '中国', ['Shaoxing', '绍兴市'], 30.0303, 120.5802, 'Asia/Shanghai'],
  ['cn-jinhua', '金华', '浙江省', '中国', ['Jinhua', '金华市'], 29.0791, 119.6474, 'Asia/Shanghai'],
  ['cn-quzhou', '衢州', '浙江省', '中国', ['Quzhou', '衢州市'], 28.9701, 118.8595, 'Asia/Shanghai'],
  ['cn-zhoushan', '舟山', '浙江省', '中国', ['Zhoushan', '舟山市'], 29.9855, 122.2072, 'Asia/Shanghai'],
  ['cn-taizhou-zj', '台州', '浙江省', '中国', ['Taizhou', 'Taizhou Zhejiang', '台州市'], 28.6564, 121.4208, 'Asia/Shanghai'],
  ['cn-lishui', '丽水', '浙江省', '中国', ['Lishui', '丽水市'], 28.4676, 119.9228, 'Asia/Shanghai'],
  ['cn-yiwu', '义乌', '浙江省', '中国', ['Yiwu', '义乌市'], 29.3068, 120.075, 'Asia/Shanghai'],

  // 安徽省 (16 地级市全量)
  ['cn-hefei', '合肥', '安徽省', '中国', ['Hefei', 'HF', '合肥市'], 31.8206, 117.2272, 'Asia/Shanghai'],
  ['cn-wuhu', '芜湖', '安徽省', '中国', ['Wuhu', '芜湖市'], 31.3529, 118.4329, 'Asia/Shanghai'],
  ['cn-bengbu', '蚌埠', '安徽省', '中国', ['Bengbu', '蚌埠市'], 32.9163, 117.3897, 'Asia/Shanghai'],
  ['cn-huainan', '淮南', '安徽省', '中国', ['Huainan', '淮南市'], 32.6255, 116.9999, 'Asia/Shanghai'],
  ['cn-maanshan', '马鞍山', '安徽省', '中国', ['Maanshan', "Ma'anshan", '马鞍山市'], 31.6705, 118.5068, 'Asia/Shanghai'],
  ['cn-huaibei', '淮北', '安徽省', '中国', ['Huaibei', '淮北市'], 33.9558, 116.7983, 'Asia/Shanghai'],
  ['cn-tongling', '铜陵', '安徽省', '中国', ['Tongling', '铜陵市'], 30.9445, 117.8121, 'Asia/Shanghai'],
  ['cn-anqing', '安庆', '安徽省', '中国', ['Anqing', '安庆市'], 30.5435, 117.0635, 'Asia/Shanghai'],
  ['cn-huangshan', '黄山', '安徽省', '中国', ['Huangshan', '黄山市'], 29.7147, 118.3375, 'Asia/Shanghai'],
  ['cn-chuzhou', '滁州', '安徽省', '中国', ['Chuzhou', '滁州市'], 32.2557, 118.3335, 'Asia/Shanghai'],
  ['cn-fuyang', '阜阳', '安徽省', '中国', ['Fuyang', '阜阳市'], 32.89, 115.8142, 'Asia/Shanghai'],
  ['cn-suzhou-ah', '宿州', '安徽省', '中国', ['Suzhou Anhui', '宿州市'], 33.6461, 116.9641, 'Asia/Shanghai'],
  ['cn-luan', '六安', '安徽省', '中国', ['Luan', "Lu'an", '六安市'], 31.7337, 116.5197, 'Asia/Shanghai'],
  ['cn-bozhou', '亳州', '安徽省', '中国', ['Bozhou', '亳州市'], 33.8446, 115.7787, 'Asia/Shanghai'],
  ['cn-chizhou', '池州', '安徽省', '中国', ['Chizhou', '池州市'], 30.6648, 117.4916, 'Asia/Shanghai'],
  ['cn-xuancheng', '宣城', '安徽省', '中国', ['Xuancheng', '宣城市'], 30.9407, 118.7588, 'Asia/Shanghai'],

  // 福建省 (9 地级市全量)
  ['cn-fuzhou', '福州', '福建省', '中国', ['Fuzhou', 'FZ', '福州市'], 26.0745, 119.2965, 'Asia/Shanghai'],
  ['cn-xiamen', '厦门', '福建省', '中国', ['Xiamen', 'Amoy', 'XM', '厦门市'], 24.4798, 118.0894, 'Asia/Shanghai'],
  ['cn-putian', '莆田', '福建省', '中国', ['Putian', '莆田市'], 25.4541, 119.0078, 'Asia/Shanghai'],
  ['cn-sanming', '三明', '福建省', '中国', ['Sanming', '三明市'], 26.2634, 117.6387, 'Asia/Shanghai'],
  ['cn-quanzhou', '泉州', '福建省', '中国', ['Quanzhou', '泉州市'], 24.8741, 118.6757, 'Asia/Shanghai'],
  ['cn-zhangzhou', '漳州', '福建省', '中国', ['Zhangzhou', '漳州市'], 24.513, 117.6471, 'Asia/Shanghai'],
  ['cn-nanping', '南平', '福建省', '中国', ['Nanping', '南平市'], 26.6418, 118.1777, 'Asia/Shanghai'],
  ['cn-longyan', '龙岩', '福建省', '中国', ['Longyan', '龙岩市'], 25.0751, 117.0177, 'Asia/Shanghai'],
  ['cn-ningde', '宁德', '福建省', '中国', ['Ningde', '宁德市'], 26.6657, 119.5479, 'Asia/Shanghai'],

  // 江西省 (11 地级市全量)
  ['cn-nanchang', '南昌', '江西省', '中国', ['Nanchang', 'NC', '南昌市'], 28.6829, 115.8582, 'Asia/Shanghai'],
  ['cn-jingdezhen', '景德镇', '江西省', '中国', ['Jingdezhen', '景德镇市'], 29.2688, 117.1784, 'Asia/Shanghai'],
  ['cn-pingxiang', '萍乡', '江西省', '中国', ['Pingxiang', '萍乡市'], 27.6229, 113.8547, 'Asia/Shanghai'],
  ['cn-jiujiang', '九江', '江西省', '中国', ['Jiujiang', '九江市'], 29.7051, 116.0019, 'Asia/Shanghai'],
  ['cn-xinyu', '新余', '江西省', '中国', ['Xinyu', '新余市'], 27.8178, 114.9174, 'Asia/Shanghai'],
  ['cn-yingtan', '鹰潭', '江西省', '中国', ['Yingtan', '鹰潭市'], 28.2602, 117.0692, 'Asia/Shanghai'],
  ['cn-ganzhou', '赣州', '江西省', '中国', ['Ganzhou', '赣州市'], 25.8318, 114.9336, 'Asia/Shanghai'],
  ['cn-jian', '吉安', '江西省', '中国', ['Jian', "Ji'an", '吉安市'], 27.113, 114.9929, 'Asia/Shanghai'],
  ['cn-yichun-jx', '宜春', '江西省', '中国', ['Yichun Jiangxi', '宜春市'], 27.8156, 114.4168, 'Asia/Shanghai'],
  ['cn-fuzhou-jx', '抚州', '江西省', '中国', ['Fuzhou Jiangxi', '抚州市'], 27.9492, 116.3584, 'Asia/Shanghai'],
  ['cn-shangrao', '上饶', '江西省', '中国', ['Shangrao', '上饶市'], 28.4549, 117.9434, 'Asia/Shanghai'],

  // 山东省 (16 地级市全量)
  ['cn-jinan', '济南', '山东省', '中国', ['Jinan', 'JN', '济南市'], 36.6512, 117.1201, 'Asia/Shanghai'],
  ['cn-qingdao', '青岛', '山东省', '中国', ['Qingdao', 'Tsingtao', 'QD', '青岛市'], 36.0671, 120.3826, 'Asia/Shanghai'],
  ['cn-zibo', '淄博', '山东省', '中国', ['Zibo', '淄博市'], 36.8135, 118.055, 'Asia/Shanghai'],
  ['cn-zaozhuang', '枣庄', '山东省', '中国', ['Zaozhuang', '枣庄市'], 34.8105, 117.3237, 'Asia/Shanghai'],
  ['cn-dongying', '东营', '山东省', '中国', ['Dongying', '东营市'], 37.4348, 118.6747, 'Asia/Shanghai'],
  ['cn-yantai', '烟台', '山东省', '中国', ['Yantai', '烟台市'], 37.4638, 121.4479, 'Asia/Shanghai'],
  ['cn-weifang', '潍坊', '山东省', '中国', ['Weifang', '潍坊市'], 36.7067, 119.1619, 'Asia/Shanghai'],
  ['cn-jining', '济宁', '山东省', '中国', ['Jining', '济宁市'], 35.4149, 116.5871, 'Asia/Shanghai'],
  ['cn-taian', '泰安', '山东省', '中国', ['Taian', "Tai'an", '泰安市'], 36.2003, 117.0876, 'Asia/Shanghai'],
  ['cn-weihai', '威海', '山东省', '中国', ['Weihai', '威海市'], 37.5131, 122.1204, 'Asia/Shanghai'],
  ['cn-rizhao', '日照', '山东省', '中国', ['Rizhao', '日照市'], 35.4167, 119.5269, 'Asia/Shanghai'],
  ['cn-linyi', '临沂', '山东省', '中国', ['Linyi', '临沂市'], 35.1047, 118.3564, 'Asia/Shanghai'],
  ['cn-dezhou', '德州', '山东省', '中国', ['Dezhou', '德州市'], 37.4341, 116.3575, 'Asia/Shanghai'],
  ['cn-liaocheng', '聊城', '山东省', '中国', ['Liaocheng', '聊城市'], 36.4567, 115.9854, 'Asia/Shanghai'],
  ['cn-binzhou', '滨州', '山东省', '中国', ['Binzhou', '滨州市'], 37.382, 117.9707, 'Asia/Shanghai'],
  ['cn-heze', '菏泽', '山东省', '中国', ['Heze', '菏泽市'], 35.2338, 115.4807, 'Asia/Shanghai'],

  // 河南省 (17 地级市 + 济源全量)
  ['cn-zhengzhou', '郑州', '河南省', '中国', ['Zhengzhou', 'ZZ', '郑州市'], 34.7466, 113.6253, 'Asia/Shanghai'],
  ['cn-kaifeng', '开封', '河南省', '中国', ['Kaifeng', '开封市'], 34.7972, 114.3076, 'Asia/Shanghai'],
  ['cn-luoyang', '洛阳', '河南省', '中国', ['Luoyang', '洛阳市'], 34.6197, 112.454, 'Asia/Shanghai'],
  ['cn-pingdingshan', '平顶山', '河南省', '中国', ['Pingdingshan', '平顶山市'], 33.7662, 113.1928, 'Asia/Shanghai'],
  ['cn-anyang', '安阳', '河南省', '中国', ['Anyang', '安阳市'], 36.0976, 114.3928, 'Asia/Shanghai'],
  ['cn-hebi', '鹤壁', '河南省', '中国', ['Hebi', '鹤壁市'], 35.7472, 114.2973, 'Asia/Shanghai'],
  ['cn-xinxiang', '新乡', '河南省', '中国', ['Xinxiang', '新乡市'], 35.303, 113.9268, 'Asia/Shanghai'],
  ['cn-jiaozuo', '焦作', '河南省', '中国', ['Jiaozuo', '焦作市'], 35.2159, 113.2418, 'Asia/Shanghai'],
  ['cn-puyang', '濮阳', '河南省', '中国', ['Puyang', '濮阳市'], 35.7621, 115.0293, 'Asia/Shanghai'],
  ['cn-xuchang', '许昌', '河南省', '中国', ['Xuchang', '许昌市'], 34.0355, 113.8526, 'Asia/Shanghai'],
  ['cn-luohe', '漯河', '河南省', '中国', ['Luohe', '漯河市'], 33.5814, 114.0165, 'Asia/Shanghai'],
  ['cn-sanmenxia', '三门峡', '河南省', '中国', ['Sanmenxia', '三门峡市'], 34.7724, 111.2002, 'Asia/Shanghai'],
  ['cn-nanyang', '南阳', '河南省', '中国', ['Nanyang', '南阳市'], 32.9906, 112.5283, 'Asia/Shanghai'],
  ['cn-shangqiu', '商丘', '河南省', '中国', ['Shangqiu', '商丘市'], 34.4142, 115.6564, 'Asia/Shanghai'],
  ['cn-xinyang', '信阳', '河南省', '中国', ['Xinyang', '信阳市'], 32.147, 114.0913, 'Asia/Shanghai'],
  ['cn-zhoukou', '周口', '河南省', '中国', ['Zhoukou', '周口市'], 33.6261, 114.6969, 'Asia/Shanghai'],
  ['cn-zhumadian', '驻马店', '河南省', '中国', ['Zhumadian', '驻马店市'], 33.0115, 114.0223, 'Asia/Shanghai'],
  ['cn-jiyuan', '济源', '河南省', '中国', ['Jiyuan', '济源市'], 35.0671, 112.6027, 'Asia/Shanghai'],

  // 湖北省 (13 地级行政区 + 仙桃/潜江/天门/神农架全量)
  ['cn-wuhan', '武汉', '湖北省', '中国', ['Wuhan', 'WH', '武汉市'], 30.5928, 114.3055, 'Asia/Shanghai'],
  ['cn-huangshi', '黄石', '湖北省', '中国', ['Huangshi', '黄石市'], 30.1997, 115.0385, 'Asia/Shanghai'],
  ['cn-shiyan', '十堰', '湖北省', '中国', ['Shiyan', '十堰市'], 32.6294, 110.798, 'Asia/Shanghai'],
  ['cn-yichang', '宜昌', '湖北省', '中国', ['Yichang', '宜昌市'], 30.692, 111.2865, 'Asia/Shanghai'],
  ['cn-xiangyang', '襄阳', '湖北省', '中国', ['Xiangyang', 'Xiangfan', '襄阳市', '襄樊'], 32.009, 112.1224, 'Asia/Shanghai'],
  ['cn-ezhou', '鄂州', '湖北省', '中国', ['Ezhou', '鄂州市'], 30.3919, 114.8948, 'Asia/Shanghai'],
  ['cn-jingmen', '荆门', '湖北省', '中国', ['Jingmen', '荆门市'], 31.0354, 112.1993, 'Asia/Shanghai'],
  ['cn-xiaogan', '孝感', '湖北省', '中国', ['Xiaogan', '孝感市'], 30.9246, 113.9169, 'Asia/Shanghai'],
  ['cn-jingzhou-hb', '荆州', '湖北省', '中国', ['Jingzhou', '荆州市'], 30.3352, 112.2397, 'Asia/Shanghai'],
  ['cn-huanggang', '黄冈', '湖北省', '中国', ['Huanggang', '黄冈市'], 30.4539, 114.8723, 'Asia/Shanghai'],
  ['cn-xianning', '咸宁', '湖北省', '中国', ['Xianning', '咸宁市'], 29.8414, 114.3225, 'Asia/Shanghai'],
  ['cn-suizhou', '随州', '湖北省', '中国', ['Suizhou', '随州市'], 31.6902, 113.3825, 'Asia/Shanghai'],
  ['cn-enshi', '恩施', '湖北省', '中国', ['Enshi', '恩施市', '恩施州', '恩施土家族苗族自治州'], 30.2722, 109.4882, 'Asia/Shanghai'],
  ['cn-xiantao', '仙桃', '湖北省', '中国', ['Xiantao', '仙桃市'], 30.3625, 113.454, 'Asia/Shanghai'],
  ['cn-qianjiang', '潜江', '湖北省', '中国', ['Qianjiang', '潜江市'], 30.4015, 112.8993, 'Asia/Shanghai'],
  ['cn-tianmen', '天门', '湖北省', '中国', ['Tianmen', '天门市'], 30.6634, 113.1661, 'Asia/Shanghai'],
  ['cn-shennongjia', '神农架林区', '湖北省', '中国', ['Shennongjia', '神农架'], 31.7445, 110.6761, 'Asia/Shanghai'],

  // 湖南省 (14 地级行政区全量)
  ['cn-changsha', '长沙', '湖南省', '中国', ['Changsha', 'CS', '长沙市'], 28.2282, 112.9388, 'Asia/Shanghai'],
  ['cn-zhuzhou', '株洲', '湖南省', '中国', ['Zhuzhou', '株洲市'], 27.8274, 113.1338, 'Asia/Shanghai'],
  ['cn-xiangtan', '湘潭', '湖南省', '中国', ['Xiangtan', '湘潭市'], 27.8297, 112.944, 'Asia/Shanghai'],
  ['cn-hengyang', '衡阳', '湖南省', '中国', ['Hengyang', '衡阳市'], 26.8938, 112.572, 'Asia/Shanghai'],
  ['cn-shaoyang', '邵阳', '湖南省', '中国', ['Shaoyang', '邵阳市'], 27.2389, 111.4678, 'Asia/Shanghai'],
  ['cn-yueyang', '岳阳', '湖南省', '中国', ['Yueyang', '岳阳市'], 29.3571, 113.1289, 'Asia/Shanghai'],
  ['cn-changde', '常德', '湖南省', '中国', ['Changde', '常德市'], 29.0316, 111.6985, 'Asia/Shanghai'],
  ['cn-zhangjiajie', '张家界', '湖南省', '中国', ['Zhangjiajie', '张家界市'], 29.1171, 110.4792, 'Asia/Shanghai'],
  ['cn-yiyang', '益阳', '湖南省', '中国', ['Yiyang', '益阳市'], 28.5539, 112.3552, 'Asia/Shanghai'],
  ['cn-chenzhou', '郴州', '湖南省', '中国', ['Chenzhou', '郴州市'], 25.7705, 113.0147, 'Asia/Shanghai'],
  ['cn-yongzhou', '永州', '湖南省', '中国', ['Yongzhou', '永州市'], 26.4203, 111.6134, 'Asia/Shanghai'],
  ['cn-huaihua', '怀化', '湖南省', '中国', ['Huaihua', '怀化市'], 27.5697, 109.9985, 'Asia/Shanghai'],
  ['cn-loudi', '娄底', '湖南省', '中国', ['Loudi', '娄底市'], 27.6973, 111.9945, 'Asia/Shanghai'],
  ['cn-xiangxi', '湘西州', '湖南省', '中国', ['Xiangxi', 'Jishou', '湘西', '湘西土家族苗族自治州', '吉首', '吉首市'], 28.3119, 109.7392, 'Asia/Shanghai'],

  // 广东省 (21 地级市全量)
  ['cn-guangzhou', '广州', '广东省', '中国', ['Guangzhou', 'Canton', 'GZ', '广州市'], 23.1291, 113.2644, 'Asia/Shanghai'],
  ['cn-shaoguan', '韶关', '广东省', '中国', ['Shaoguan', '韶关市'], 24.8104, 113.5975, 'Asia/Shanghai'],
  ['cn-shenzhen', '深圳', '广东省', '中国', ['Shenzhen', 'SZ', '深圳市'], 22.5431, 114.0579, 'Asia/Shanghai'],
  ['cn-zhuhai', '珠海', '广东省', '中国', ['Zhuhai', '珠海市'], 22.271, 113.5767, 'Asia/Shanghai'],
  ['cn-shantou', '汕头', '广东省', '中国', ['Shantou', 'Swatow', '汕头市'], 23.3541, 116.6819, 'Asia/Shanghai'],
  ['cn-foshan', '佛山', '广东省', '中国', ['Foshan', '佛山市'], 23.0215, 113.1214, 'Asia/Shanghai'],
  ['cn-jiangmen', '江门', '广东省', '中国', ['Jiangmen', '江门市'], 22.5787, 113.0819, 'Asia/Shanghai'],
  ['cn-zhanjiang', '湛江', '广东省', '中国', ['Zhanjiang', '湛江市'], 21.2707, 110.3594, 'Asia/Shanghai'],
  ['cn-maoming', '茂名', '广东省', '中国', ['Maoming', '茂名市'], 21.663, 110.9255, 'Asia/Shanghai'],
  ['cn-zhaoqing', '肇庆', '广东省', '中国', ['Zhaoqing', '肇庆市'], 23.0472, 112.4651, 'Asia/Shanghai'],
  ['cn-huizhou', '惠州', '广东省', '中国', ['Huizhou', '惠州市'], 23.1118, 114.4162, 'Asia/Shanghai'],
  ['cn-meizhou', '梅州', '广东省', '中国', ['Meizhou', '梅州市'], 24.2886, 116.1222, 'Asia/Shanghai'],
  ['cn-shanwei', '汕尾', '广东省', '中国', ['Shanwei', '汕尾市'], 22.7862, 115.3753, 'Asia/Shanghai'],
  ['cn-heyuan', '河源', '广东省', '中国', ['Heyuan', '河源市'], 23.7435, 114.7004, 'Asia/Shanghai'],
  ['cn-yangjiang', '阳江', '广东省', '中国', ['Yangjiang', '阳江市'], 21.858, 111.9822, 'Asia/Shanghai'],
  ['cn-qingyuan', '清远', '广东省', '中国', ['Qingyuan', '清远市'], 23.6818, 113.056, 'Asia/Shanghai'],
  ['cn-dongguan', '东莞', '广东省', '中国', ['Dongguan', '东莞市'], 23.0207, 113.7518, 'Asia/Shanghai'],
  ['cn-zhongshan', '中山', '广东省', '中国', ['Zhongshan', '中山市'], 22.5176, 113.3928, 'Asia/Shanghai'],
  ['cn-chaozhou', '潮州', '广东省', '中国', ['Chaozhou', 'Teochew', '潮州市'], 23.657, 116.6226, 'Asia/Shanghai'],
  ['cn-jieyang', '揭阳', '广东省', '中国', ['Jieyang', '揭阳市'], 23.5498, 116.3728, 'Asia/Shanghai'],
  ['cn-yunfu', '云浮', '广东省', '中国', ['Yunfu', '云浮市'], 22.915, 112.0445, 'Asia/Shanghai'],

  // 广西壮族自治区 (14 地级市全量)
  ['cn-nanning', '南宁', '广西壮族自治区', '中国', ['Nanning', 'NN', '南宁市'], 22.817, 108.3665, 'Asia/Shanghai'],
  ['cn-liuzhou', '柳州', '广西壮族自治区', '中国', ['Liuzhou', '柳州市'], 24.3264, 109.4281, 'Asia/Shanghai'],
  ['cn-guilin', '桂林', '广西壮族自治区', '中国', ['Guilin', '桂林市'], 25.2736, 110.29, 'Asia/Shanghai'],
  ['cn-wuzhou', '梧州', '广西壮族自治区', '中国', ['Wuzhou', '梧州市'], 23.4769, 111.2792, 'Asia/Shanghai'],
  ['cn-beihai', '北海', '广西壮族自治区', '中国', ['Beihai', '北海市'], 21.4813, 109.1199, 'Asia/Shanghai'],
  ['cn-fangchenggang', '防城港', '广西壮族自治区', '中国', ['Fangchenggang', '防城港市'], 21.6869, 108.3547, 'Asia/Shanghai'],
  ['cn-qinzhou', '钦州', '广西壮族自治区', '中国', ['Qinzhou', '钦州市'], 21.981, 108.6545, 'Asia/Shanghai'],
  ['cn-guigang', '贵港', '广西壮族自治区', '中国', ['Guigang', '贵港市'], 23.1115, 109.5989, 'Asia/Shanghai'],
  ['cn-yulin-gx', '玉林', '广西壮族自治区', '中国', ['Yulin Guangxi', '玉林市'], 22.6545, 110.181, 'Asia/Shanghai'],
  ['cn-baise', '百色', '广西壮族自治区', '中国', ['Baise', '百色市'], 23.9024, 106.6183, 'Asia/Shanghai'],
  ['cn-hezhou', '贺州', '广西壮族自治区', '中国', ['Hezhou', '贺州市'], 24.4036, 111.5668, 'Asia/Shanghai'],
  ['cn-hechi', '河池', '广西壮族自治区', '中国', ['Hechi', '河池市'], 24.6929, 108.0853, 'Asia/Shanghai'],
  ['cn-laibin', '来宾', '广西壮族自治区', '中国', ['Laibin', '来宾市'], 23.7503, 109.2215, 'Asia/Shanghai'],
  ['cn-chongzuo', '崇左', '广西壮族自治区', '中国', ['Chongzuo', '崇左市'], 22.3773, 107.365, 'Asia/Shanghai'],

  // 海南省 (4 地级市 + 5 省直辖县级市)
  ['cn-haikou', '海口', '海南省', '中国', ['Haikou', 'HK', '海口市'], 20.044, 110.1999, 'Asia/Shanghai'],
  ['cn-sanya', '三亚', '海南省', '中国', ['Sanya', '三亚市'], 18.2528, 109.512, 'Asia/Shanghai'],
  ['cn-sansha', '三沙', '海南省', '中国', ['Sansha', '三沙市'], 16.8327, 112.3338, 'Asia/Shanghai'],
  ['cn-danzhou', '儋州', '海南省', '中国', ['Danzhou', '儋州市'], 19.5209, 109.5809, 'Asia/Shanghai'],
  ['cn-wuzhishan', '五指山', '海南省', '中国', ['Wuzhishan', '五指山市'], 18.7751, 109.517, 'Asia/Shanghai'],
  ['cn-qionghai', '琼海', '海南省', '中国', ['Qionghai', '琼海市', '博鳌'], 19.2584, 110.4746, 'Asia/Shanghai'],
  ['cn-wenchang', '文昌', '海南省', '中国', ['Wenchang', '文昌市'], 19.5433, 110.7977, 'Asia/Shanghai'],
  ['cn-wanning', '万宁', '海南省', '中国', ['Wanning', '万宁市'], 18.7953, 110.3898, 'Asia/Shanghai'],
  ['cn-dongfang', '东方', '海南省', '中国', ['Dongfang', '东方市'], 19.0954, 108.6538, 'Asia/Shanghai'],

  // 四川省 (21 地级行政区全量)
  ['cn-chengdu', '成都', '四川省', '中国', ['Chengdu', 'CD', '成都市'], 30.5728, 104.0668, 'Asia/Shanghai'],
  ['cn-zigong', '自贡', '四川省', '中国', ['Zigong', '自贡市'], 29.339, 104.7784, 'Asia/Shanghai'],
  ['cn-panzhihua', '攀枝花', '四川省', '中国', ['Panzhihua', '攀枝花市'], 26.5823, 101.7186, 'Asia/Shanghai'],
  ['cn-luzhou', '泸州', '四川省', '中国', ['Luzhou', '泸州市'], 28.8718, 105.4423, 'Asia/Shanghai'],
  ['cn-deyang', '德阳', '四川省', '中国', ['Deyang', '德阳市'], 31.1274, 104.3979, 'Asia/Shanghai'],
  ['cn-mianyang', '绵阳', '四川省', '中国', ['Mianyang', '绵阳市'], 31.4675, 104.6791, 'Asia/Shanghai'],
  ['cn-guangyuan', '广元', '四川省', '中国', ['Guangyuan', '广元市'], 32.4354, 105.8434, 'Asia/Shanghai'],
  ['cn-suining', '遂宁', '四川省', '中国', ['Suining', '遂宁市'], 30.5328, 105.5929, 'Asia/Shanghai'],
  ['cn-neijiang', '内江', '四川省', '中国', ['Neijiang', '内江市'], 29.5802, 105.0584, 'Asia/Shanghai'],
  ['cn-leshan', '乐山', '四川省', '中国', ['Leshan', '乐山市'], 29.5521, 103.7656, 'Asia/Shanghai'],
  ['cn-nanchong', '南充', '四川省', '中国', ['Nanchong', '南充市'], 30.8378, 106.1107, 'Asia/Shanghai'],
  ['cn-meishan', '眉山', '四川省', '中国', ['Meishan', '眉山市'], 30.0754, 103.8485, 'Asia/Shanghai'],
  ['cn-yibin', '宜宾', '四川省', '中国', ['Yibin', '宜宾市'], 28.7518, 104.6434, 'Asia/Shanghai'],
  ['cn-guangan', '广安', '四川省', '中国', ['Guangan', "Guang'an", '广安市'], 30.456, 106.6332, 'Asia/Shanghai'],
  ['cn-dazhou', '达州', '四川省', '中国', ['Dazhou', '达州市'], 31.2096, 107.468, 'Asia/Shanghai'],
  ['cn-yaan', '雅安', '四川省', '中国', ['Yaan', "Ya'an", '雅安市'], 30.0105, 103.0424, 'Asia/Shanghai'],
  ['cn-bazhong', '巴中', '四川省', '中国', ['Bazhong', '巴中市'], 31.8679, 106.7475, 'Asia/Shanghai'],
  ['cn-ziyang', '资阳', '四川省', '中国', ['Ziyang', '资阳市'], 30.1289, 104.6276, 'Asia/Shanghai'],
  ['cn-aba', '阿坝州', '四川省', '中国', ['Aba', 'Ngawa', 'Maerkang', '阿坝', '阿坝藏族羌族自治州', '马尔康', '马尔康市'], 31.9059, 102.2246, 'Asia/Shanghai'],
  ['cn-ganzi', '甘孜州', '四川省', '中国', ['Ganzi', 'Garze', 'Kangding', '甘孜', '甘孜藏族自治州', '康定', '康定市'], 30.0499, 101.9623, 'Asia/Shanghai'],
  ['cn-xichang', '西昌', '四川省', '中国', ['Xichang', 'Liangshan', '西昌市', '凉山', '凉山州', '凉山彝族自治州'], 27.8946, 102.2641, 'Asia/Shanghai'],

  // 贵州省 (9 地级行政区全量)
  ['cn-guiyang', '贵阳', '贵州省', '中国', ['Guiyang', 'GY', '贵阳市'], 26.647, 106.6302, 'Asia/Shanghai'],
  ['cn-liupanshui', '六盘水', '贵州省', '中国', ['Liupanshui', '六盘水市'], 26.5927, 104.8304, 'Asia/Shanghai'],
  ['cn-zunyi', '遵义', '贵州省', '中国', ['Zunyi', '遵义市'], 27.7257, 106.9274, 'Asia/Shanghai'],
  ['cn-anshun', '安顺', '贵州省', '中国', ['Anshun', '安顺市'], 26.2531, 105.9476, 'Asia/Shanghai'],
  ['cn-bijie', '毕节', '贵州省', '中国', ['Bijie', '毕节市'], 27.2985, 105.305, 'Asia/Shanghai'],
  ['cn-tongren', '铜仁', '贵州省', '中国', ['Tongren', '铜仁市'], 27.7315, 109.1896, 'Asia/Shanghai'],
  ['cn-qianxinan', '黔西南州', '贵州省', '中国', ['Qianxinan', 'Xingyi', '黔西南', '黔西南布依族苗族自治州', '兴义', '兴义市'], 25.0878, 104.9064, 'Asia/Shanghai'],
  ['cn-qiandongnan', '黔东南州', '贵州省', '中国', ['Qiandongnan', 'Kaili', '黔东南', '黔东南苗族侗族自治州', '凯里', '凯里市'], 26.5666, 107.9829, 'Asia/Shanghai'],
  ['cn-qiannan', '黔南州', '贵州省', '中国', ['Qiannan', 'Duyun', '黔南', '黔南布依族苗族自治州', '都匀', '都匀市'], 26.254, 107.5221, 'Asia/Shanghai'],

  // 云南省 (16 地级行政区全量)
  ['cn-kunming', '昆明', '云南省', '中国', ['Kunming', 'KM', '昆明市'], 24.8801, 102.8329, 'Asia/Shanghai'],
  ['cn-qujing', '曲靖', '云南省', '中国', ['Qujing', '曲靖市'], 25.49, 103.7962, 'Asia/Shanghai'],
  ['cn-yuxi', '玉溪', '云南省', '中国', ['Yuxi', '玉溪市'], 24.352, 102.5465, 'Asia/Shanghai'],
  ['cn-baoshan', '保山', '云南省', '中国', ['Baoshan', '保山市', '腾冲'], 25.1121, 99.1618, 'Asia/Shanghai'],
  ['cn-zhaotong', '昭通', '云南省', '中国', ['Zhaotong', '昭通市'], 27.3383, 103.7175, 'Asia/Shanghai'],
  ['cn-lijiang', '丽江', '云南省', '中国', ['Lijiang', '丽江市'], 26.855, 100.2278, 'Asia/Shanghai'],
  ['cn-puer', '普洱', '云南省', '中国', ['Puer', "Pu'er", 'Simao', '普洱市', '思茅'], 22.8251, 100.9665, 'Asia/Shanghai'],
  ['cn-lincang', '临沧', '云南省', '中国', ['Lincang', '临沧市'], 23.8843, 100.0888, 'Asia/Shanghai'],
  ['cn-chuxiong', '楚雄州', '云南省', '中国', ['Chuxiong', '楚雄', '楚雄市', '楚雄彝族自治州'], 25.0455, 101.528, 'Asia/Shanghai'],
  ['cn-honghe', '红河州', '云南省', '中国', ['Honghe', 'Mengzi', '红河', '红河哈尼族彝族自治州', '蒙自', '蒙自市', '个旧'], 23.3631, 103.3748, 'Asia/Shanghai'],
  ['cn-wenshan', '文山州', '云南省', '中国', ['Wenshan', '文山', '文山市', '文山壮族苗族自治州'], 23.3988, 104.2155, 'Asia/Shanghai'],
  ['cn-jinghong', '景洪', '云南省', '中国', ['Jinghong', 'Xishuangbanna', '景洪市', '西双版纳', '西双版纳州'], 22.0082, 100.7974, 'Asia/Shanghai'],
  ['cn-dali', '大理', '云南省', '中国', ['Dali', '大理市', '大理州', '大理白族自治州'], 25.6065, 100.2676, 'Asia/Shanghai'],
  ['cn-dehong', '德宏州', '云南省', '中国', ['Dehong', 'Mangshi', '德宏', '德宏傣族景颇族自治州', '芒市', '瑞丽'], 24.4334, 98.5849, 'Asia/Shanghai'],
  ['cn-nujiang', '怒江州', '云南省', '中国', ['Nujiang', 'Lushui', '怒江', '怒江傈僳族自治州', '泸水', '泸水市'], 25.8177, 98.8567, 'Asia/Shanghai'],
  ['cn-shangrila', '香格里拉', '云南省', '中国', ['Shangri-La', 'Shangrila', 'Diqing', '香格里拉市', '迪庆', '迪庆州', '迪庆藏族自治州'], 27.8269, 99.706, 'Asia/Shanghai'],

  // 西藏自治区 (7 地级行政区全量)
  ['cn-lhasa', '拉萨', '西藏自治区', '中国', ['Lhasa', 'Lasa', '拉萨市'], 29.6525, 91.1721, 'Asia/Shanghai'],
  ['cn-shigatse', '日喀则', '西藏自治区', '中国', ['Shigatse', 'Rikaze', '日喀则市'], 29.2669, 88.8806, 'Asia/Shanghai'],
  ['cn-chamdo', '昌都', '西藏自治区', '中国', ['Chamdo', 'Changdu', '昌都市'], 31.1409, 97.172, 'Asia/Shanghai'],
  ['cn-nyingchi', '林芝', '西藏自治区', '中国', ['Nyingchi', 'Linzhi', '林芝市'], 29.6491, 94.3615, 'Asia/Shanghai'],
  ['cn-shannan', '山南', '西藏自治区', '中国', ['Shannan', 'Lhoka', '山南市', '泽当'], 29.2371, 91.7731, 'Asia/Shanghai'],
  ['cn-nagqu', '那曲', '西藏自治区', '中国', ['Nagqu', 'Naqu', '那曲市'], 31.4762, 92.0512, 'Asia/Shanghai'],
  ['cn-ngari', '阿里地区', '西藏自治区', '中国', ['Ngari', 'Ali', 'Shiquanhe', '阿里', '狮泉河'], 32.501, 80.1058, 'Asia/Shanghai'],

  // 陕西省 (10 地级市全量)
  ['cn-xian', '西安', '陕西省', '中国', ["Xi'an", 'Xian', 'XA', '西安市', '长安'], 34.3416, 108.9398, 'Asia/Shanghai'],
  ['cn-tongchuan', '铜川', '陕西省', '中国', ['Tongchuan', '铜川市'], 34.8967, 108.9451, 'Asia/Shanghai'],
  ['cn-baoji', '宝鸡', '陕西省', '中国', ['Baoji', '宝鸡市'], 34.3619, 107.2375, 'Asia/Shanghai'],
  ['cn-xianyang', '咸阳', '陕西省', '中国', ['Xianyang', '咸阳市'], 34.3296, 108.709, 'Asia/Shanghai'],
  ['cn-weinan', '渭南', '陕西省', '中国', ['Weinan', '渭南市'], 34.4994, 109.5098, 'Asia/Shanghai'],
  ['cn-yanan', '延安', '陕西省', '中国', ["Yan'an", 'Yanan', '延安市'], 36.5854, 109.4898, 'Asia/Shanghai'],
  ['cn-hanzhong', '汉中', '陕西省', '中国', ['Hanzhong', '汉中市'], 33.0675, 107.0233, 'Asia/Shanghai'],
  ['cn-yulin-sn', '榆林', '陕西省', '中国', ['Yulin', 'Yulin Shaanxi', '榆林市'], 38.2853, 109.7346, 'Asia/Shanghai'],
  ['cn-ankang', '安康', '陕西省', '中国', ['Ankang', '安康市'], 32.6848, 109.0293, 'Asia/Shanghai'],
  ['cn-shangluo', '商洛', '陕西省', '中国', ['Shangluo', '商洛市'], 33.8704, 109.9404, 'Asia/Shanghai'],

  // 甘肃省 (14 地级行政区全量 + 敦煌)
  ['cn-lanzhou', '兰州', '甘肃省', '中国', ['Lanzhou', 'LZ', '兰州市'], 36.0611, 103.8343, 'Asia/Shanghai'],
  ['cn-jiayuguan', '嘉峪关', '甘肃省', '中国', ['Jiayuguan', '嘉峪关市'], 39.7731, 98.2892, 'Asia/Shanghai'],
  ['cn-jinchang', '金昌', '甘肃省', '中国', ['Jinchang', '金昌市'], 38.5201, 102.188, 'Asia/Shanghai'],
  ['cn-baiyin', '白银', '甘肃省', '中国', ['Baiyin', '白银市'], 36.5448, 104.1376, 'Asia/Shanghai'],
  ['cn-tianshui', '天水', '甘肃省', '中国', ['Tianshui', '天水市'], 34.5809, 105.7249, 'Asia/Shanghai'],
  ['cn-wuwei', '武威', '甘肃省', '中国', ['Wuwei', '武威市', '凉州'], 37.9283, 102.638, 'Asia/Shanghai'],
  ['cn-zhangye', '张掖', '甘肃省', '中国', ['Zhangye', '张掖市'], 38.9259, 100.4498, 'Asia/Shanghai'],
  ['cn-pingliang', '平凉', '甘肃省', '中国', ['Pingliang', '平凉市'], 35.5427, 106.6651, 'Asia/Shanghai'],
  ['cn-jiuquan', '酒泉', '甘肃省', '中国', ['Jiuquan', '酒泉市'], 39.7325, 98.4944, 'Asia/Shanghai'],
  ['cn-qingyang', '庆阳', '甘肃省', '中国', ['Qingyang', '庆阳市', '西峰'], 35.7098, 107.6432, 'Asia/Shanghai'],
  ['cn-dingxi', '定西', '甘肃省', '中国', ['Dingxi', '定西市'], 35.5807, 104.6263, 'Asia/Shanghai'],
  ['cn-longnan', '陇南', '甘肃省', '中国', ['Longnan', '陇南市', '武都'], 33.4008, 104.9221, 'Asia/Shanghai'],
  ['cn-linxia', '临夏州', '甘肃省', '中国', ['Linxia', '临夏', '临夏市', '临夏回族自治州'], 35.6012, 103.2105, 'Asia/Shanghai'],
  ['cn-gannan', '甘南州', '甘肃省', '中国', ['Gannan', 'Hezuo', '甘南', '甘南藏族自治州', '合作', '合作市'], 34.9833, 102.911, 'Asia/Shanghai'],
  ['cn-dunhuang', '敦煌', '甘肃省', '中国', ['Dunhuang', '敦煌市'], 40.1421, 94.662, 'Asia/Shanghai'],

  // 青海省 (8 地级行政区全量 + 格尔木)
  ['cn-xining', '西宁', '青海省', '中国', ['Xining', 'XN', '西宁市'], 36.6171, 101.7782, 'Asia/Shanghai'],
  ['cn-haidong', '海东', '青海省', '中国', ['Haidong', '海东市', '乐都', '平安'], 36.5022, 102.1033, 'Asia/Shanghai'],
  ['cn-haibei', '海北州', '青海省', '中国', ['Haibei', 'Haiyan', '海北', '海北藏族自治州', '海晏'], 36.9543, 100.901, 'Asia/Shanghai'],
  ['cn-huangnan', '黄南州', '青海省', '中国', ['Huangnan', 'Tongren Qinghai', '黄南', '黄南藏族自治州', '同仁', '同仁市'], 35.5195, 102.0152, 'Asia/Shanghai'],
  ['cn-hainan-qh', '海南州', '青海省', '中国', ['Hainan Qinghai', 'Gonghe', '海南藏族自治州', '共和', '共和县'], 36.2864, 100.6204, 'Asia/Shanghai'],
  ['cn-guoluo', '果洛州', '青海省', '中国', ['Guoluo', 'Golog', 'Maqin', '果洛', '果洛藏族自治州', '玛沁'], 34.4717, 100.245, 'Asia/Shanghai'],
  ['cn-yushu', '玉树', '青海省', '中国', ['Yushu', '玉树市', '玉树州', '玉树藏族自治州'], 33.0058, 97.0066, 'Asia/Shanghai'],
  ['cn-haixi', '海西州', '青海省', '中国', ['Haixi', 'Delingha', '海西', '海西蒙古族藏族自治州', '德令哈', '德令哈市'], 37.3695, 97.3603, 'Asia/Shanghai'],
  ['cn-golmud', '格尔木', '青海省', '中国', ['Golmud', 'Geermu', '格尔木市'], 36.4024, 94.9033, 'Asia/Shanghai'],

  // 宁夏回族自治区 (5 地级市全量)
  ['cn-yinchuan', '银川', '宁夏回族自治区', '中国', ['Yinchuan', 'YC', '银川市'], 38.4872, 106.2309, 'Asia/Shanghai'],
  ['cn-shizuishan', '石嘴山', '宁夏回族自治区', '中国', ['Shizuishan', '石嘴山市'], 38.9843, 106.383, 'Asia/Shanghai'],
  ['cn-wuzhong', '吴忠', '宁夏回族自治区', '中国', ['Wuzhong', '吴忠市'], 37.9975, 106.1982, 'Asia/Shanghai'],
  ['cn-guyuan', '固原', '宁夏回族自治区', '中国', ['Guyuan', '固原市'], 36.0159, 106.2426, 'Asia/Shanghai'],
  ['cn-zhongwei', '中卫', '宁夏回族自治区', '中国', ['Zhongwei', '中卫市'], 37.5002, 105.1968, 'Asia/Shanghai'],

  // 新疆维吾尔自治区 (14 地级行政区全量 + 石河子)
  ['cn-urumqi', '乌鲁木齐', '新疆维吾尔自治区', '中国', ['Urumqi', 'Ürümqi', 'Wulumuqi', '乌鲁木齐市', '乌市'], 43.8256, 87.6168, 'Asia/Shanghai'],
  ['cn-karamay', '克拉玛依', '新疆维吾尔自治区', '中国', ['Karamay', 'Kelamayi', '克拉玛依市'], 45.5799, 84.8892, 'Asia/Shanghai'],
  ['cn-turpan', '吐鲁番', '新疆维吾尔自治区', '中国', ['Turpan', 'Tulufan', '吐鲁番市'], 42.9513, 89.1898, 'Asia/Shanghai'],
  ['cn-hami', '哈密', '新疆维吾尔自治区', '中国', ['Hami', 'Kumul', '哈密市'], 42.8185, 93.5149, 'Asia/Shanghai'],
  ['cn-changji', '昌吉州', '新疆维吾尔自治区', '中国', ['Changji', '昌吉', '昌吉市', '昌吉回族自治州'], 44.0112, 87.3082, 'Asia/Shanghai'],
  ['cn-bortala', '博尔塔拉州', '新疆维吾尔自治区', '中国', ['Bortala', 'Boertala', 'Bole', '博尔塔拉', '博州', '博乐', '博乐市'], 44.9056, 82.0662, 'Asia/Shanghai'],
  ['cn-korla', '库尔勒', '新疆维吾尔自治区', '中国', ['Korla', 'Kuerle', 'Bayingolin', '库尔勒市', '巴音郭楞', '巴音郭楞州', '巴州'], 41.7641, 86.1453, 'Asia/Shanghai'],
  ['cn-aksu', '阿克苏', '新疆维吾尔自治区', '中国', ['Aksu', 'Akesu', '阿克苏市', '阿克苏地区'], 41.1688, 80.2606, 'Asia/Shanghai'],
  ['cn-kizilsu', '克孜勒苏州', '新疆维吾尔自治区', '中国', ['Kizilsu', 'Kezilesu', 'Atushi', 'Artux', '克孜勒苏', '克州', '阿图什', '阿图什市'], 39.7147, 76.1678, 'Asia/Shanghai'],
  ['cn-kashgar', '喀什', '新疆维吾尔自治区', '中国', ['Kashgar', 'Kashi', '喀什市', '喀什地区'], 39.4677, 75.9898, 'Asia/Shanghai'],
  ['cn-hotan', '和田地区', '新疆维吾尔自治区', '中国', ['Hotan', 'Hetian', '和田', '和田市'], 37.1142, 79.9222, 'Asia/Shanghai'],
  ['cn-yining', '伊宁', '新疆维吾尔自治区', '中国', ['Yining', 'Ghulja', 'Yili', 'Ili', '伊宁市', '伊犁', '伊犁州', '伊犁哈萨克自治州'], 43.9169, 81.3242, 'Asia/Shanghai'],
  ['cn-tacheng', '塔城地区', '新疆维吾尔自治区', '中国', ['Tacheng', '塔城', '塔城市'], 46.7454, 82.9803, 'Asia/Shanghai'],
  ['cn-altay', '阿勒泰地区', '新疆维吾尔自治区', '中国', ['Altay', 'Aletai', '阿勒泰', '阿勒泰市'], 47.8449, 88.1413, 'Asia/Shanghai'],
  ['cn-shihezi', '石河子', '新疆维吾尔自治区', '中国', ['Shihezi', '石河子市'], 44.3059, 86.0804, 'Asia/Shanghai'],

  // 港澳特别行政区 (2)
  ['cn-hongkong', '香港', '香港特别行政区', '中国', ['Hong Kong', 'HongKong', 'HK', '香港特别行政区', '香港岛'], 22.3193, 114.1694, 'Asia/Hong_Kong'],
  ['cn-macau', '澳门', '澳门特别行政区', '中国', ['Macau', 'Macao', 'MO', '澳门特别行政区'], 22.1987, 113.5439, 'Asia/Macau'],

  // 台湾省 (10 主要市县)
  ['cn-taipei', '台北', '台湾省', '中国', ['Taipei', 'Taibei', 'TPE', '台北市', '臺北'], 25.033, 121.5654, 'Asia/Taipei'],
  ['cn-new-taipei', '新北', '台湾省', '中国', ['New Taipei', 'Xinbei', '新北市', '板桥'], 25.0169, 121.4628, 'Asia/Taipei'],
  ['cn-taoyuan', '桃园', '台湾省', '中国', ['Taoyuan', '桃园市'], 24.9936, 121.301, 'Asia/Taipei'],
  ['cn-taichung', '台中', '台湾省', '中国', ['Taichung', 'Taizhong', '台中市', '臺中'], 24.1477, 120.6736, 'Asia/Taipei'],
  ['cn-tainan', '台南', '台湾省', '中国', ['Tainan', '台南市', '臺南'], 22.9997, 120.227, 'Asia/Taipei'],
  ['cn-kaohsiung', '高雄', '台湾省', '中国', ['Kaohsiung', 'Gaoxiong', 'KHH', '高雄市'], 22.6273, 120.3014, 'Asia/Taipei'],
  ['cn-keelung', '基隆', '台湾省', '中国', ['Keelung', 'Jilong', '基隆市'], 25.1276, 121.7392, 'Asia/Taipei'],
  ['cn-hsinchu', '新竹', '台湾省', '中国', ['Hsinchu', 'Xinzhu', '新竹市'], 24.8138, 120.9675, 'Asia/Taipei'],
  ['cn-chiayi', '嘉义', '台湾省', '中国', ['Chiayi', 'Jiayi', '嘉义市'], 23.4801, 120.4491, 'Asia/Taipei'],
  ['cn-hualien', '花莲', '台湾省', '中国', ['Hualien', 'Hualian', '花莲市', '花莲县'], 23.9872, 121.6016, 'Asia/Taipei'],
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
  ['内蒙', '内蒙古自治区'],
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

const SHORT_PROVINCE_PREFIXES: ReadonlyArray<readonly [string, string]> = Array.from(
  SHORT_PROVINCE_MAP.entries(),
).sort((a, b) => b[0].length - a[0].length);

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
    '林区',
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
  cityCandidates: string[];
  provinceHint: string | null;
}

function parseLocationQuery(raw: string): ParsedQuery {
  const rawNormalized = normalizeRaw(raw);
  if (!rawNormalized) {
    return { cityCandidates: [], provinceHint: null };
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

  let matchedFullProvince = false;
  for (const rule of PROVINCE_PREFIX_RULES) {
    if (cjkWork.startsWith(rule.prefix)) {
      matchedFullProvince = true;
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

  // Also support compact colloquial short-province prefixes (e.g. "内蒙通辽", "江苏泰州", "辽宁朝阳", "青海海南州")
  if (!matchedFullProvince) {
    for (const [shortKey, canonicalProvince] of SHORT_PROVINCE_PREFIXES) {
      if (cjkWork.startsWith(shortKey)) {
        const rest = cjkWork.slice(shortKey.length);
        // Require >= 2 trailing CJK/alnum chars (prevents stripping "吉林" from "吉林市" or "海南" from "海南州")
        if (rest.length >= 2 && rest !== '市' && rest !== '省' && rest !== '州') {
          provinceHint = canonicalProvince;
          cjkWork = rest;
          candidateSet.add(stripChineseAdminSuffix(rest));
          candidateSet.add(rest);
          break;
        }
      }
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

  return {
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

  // Province hint scoring when user specified e.g. "辽宁省沈阳市" or "吉林省长春市"
  if (parsed.provinceHint) {
    if (city.entry.provinceCn === parsed.provinceHint) {
      if (best >= 68) {
        best += 12;
      } else if (best === 0 && parsed.cityCandidates.length === 1 && parsed.cityCandidates[0] === parsed.provinceHint) {
        best = 50;
      }
    } else if (best > 0) {
      // Penalize mismatched province for manual search suggestions (resolveCityByName strictly rejects conflicts)
      best -= 25;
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
    // V2-02: Explicit provincial-level prefix must agree with the candidate city's province before auto-fill.
    if (parsed.provinceHint && city.entry.provinceCn !== parsed.provinceHint) {
      continue;
    }
    const score = scoreCityAgainstQuery(city, parsed);
    if (score > bestScore) {
      bestScore = score;
      bestCity = city.entry;
    }
  }

  // Require at least a direct city/alias match (>= 68) so bare province/unmatched strings never misresolve.
  return bestScore >= 68 ? bestCity : null;
}
