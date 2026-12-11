// 示範資料（分店座標只對到所在城市，不是實際門市位置；101 店對到台北 101）。除 101 店的營業時間與地址、部分課名取自現有 App 畫面外，其餘皆為虛構。

export const EX = [
  { id: 'bench', name: '槓鈴臥推', part: '胸', equip: '臥推架 A3', step: 2.5 },
  { id: 'incline', name: '上斜啞鈴臥推', part: '胸', step: 2 },
  { id: 'dbfly', name: '啞鈴飛鳥', part: '胸', step: 2 },
  { id: 'fly', name: '蝴蝶機夾胸', part: '胸', equip: '蝴蝶機 C2', step: 5 },
  { id: 'latpull', name: '滑輪下拉', part: '背', equip: '滑輪下拉機 B1', step: 2.5 },
  { id: 'row', name: '坐姿划船', part: '背', equip: '坐姿划船機 B4', step: 2.5 },
  { id: 'deadlift', name: '硬舉', part: '背', step: 5 },
  { id: 'squat', name: '槓鈴深蹲', part: '腿', equip: '深蹲架 A1', step: 5 },
  { id: 'legpress', name: '腿推', part: '腿', equip: '腿推機 D2', step: 10 },
  { id: 'legcurl', name: '腿後勾', part: '腿', equip: '腿後勾機 D5', step: 2.5 },
  { id: 'ohp', name: '啞鈴肩推', part: '肩', step: 2 },
  { id: 'lateral', name: '啞鈴側平舉', part: '肩', step: 1 },
  { id: 'curl', name: '啞鈴二頭彎舉', part: '手臂', step: 1 },
  { id: 'pushdown', name: '滑輪三頭下壓', part: '手臂', equip: '滑輪機 C5', step: 2.5 },
  { id: 'crunch', name: '滑輪捲腹', part: '核心', step: 2.5 },
];
export const exById = Object.fromEntries(EX.map((e) => [e.id, e]));
export const PARTS = ['全部', '胸', '背', '腿', '肩', '手臂', '核心'];

export const GYMS = [
  { id: 'douliu', lat: 23.7117, lng: 120.5413, name: '雲林斗六店', short: '斗六店', area: '雲林', kind: '一般', dist: 0.6, crowd: 62, hours: '平假日 06:00-24:00', addr: '雲林縣斗六市（示範資料）', car: '特約停車場，會員每次免費 2 小時', moto: '門口機車格' },
  { id: 'chiayi', lat: 23.4801, lng: 120.4491, name: '嘉義店', short: '嘉義店', area: '嘉義', kind: '一般', dist: 31, crowd: 34, hours: '24 小時營業', addr: '嘉義市（示範資料）', car: '', moto: '門口機車格' },
  { id: 'yuanlin', lat: 23.959, lng: 120.572, name: '彰化員林店', short: '員林店', area: '彰化', kind: 'Elite', dist: 36, crowd: 45, hours: '平假日 06:00-24:00', addr: '彰化縣員林市（示範資料）', car: '附設平面停車場，會員免費', moto: '附設機車格' },
  { id: 'taichung', lat: 24.1477, lng: 120.6736, name: '台中店', short: '台中店', area: '台中', kind: '一般', dist: 62, crowd: 28, hours: '24 小時營業', addr: '台中市（示範資料）', car: '特約停車場，會員每次免費 3 小時', moto: '附設機車格' },
  { id: 't101', lat: 25.0336, lng: 121.5648, name: '台北101店', short: '101店', area: '台北', kind: 'Elite', dist: 215, crowd: 81, hours: '平假日 06:00-24:00', addr: '110 台北市信義區市府路 45 號 6F', car: '', moto: '' },
];
// 示範用的「我的位置」（斗六店附近），地圖上的藍點與距離都以這裡為準
export const ME = { lat: 23.7075, lng: 120.538 };
export const AREAS = [...new Set(GYMS.map((g) => g.area))];
export const gymById = Object.fromEntries(GYMS.map((g) => [g.id, g]));

export const CLASSES = [
  { from: '07:30', to: '08:30', name: '活力有氧', type: '有氧', coach: 'Amy', room: '團體有氧教室', cap: 30, need: false },
  { from: '09:50', to: '10:50', name: 'Body Pump', type: '有氧', coach: 'Kevin', room: '團體有氧教室', cap: 30, need: false },
  { from: '12:10', to: '13:00', name: '燃脂訓練', type: '飛輪', coach: 'Kevin', room: '飛輪教室', cap: 22, need: true },
  { from: '12:10', to: '13:10', name: 'Zumba', type: '舞蹈', coach: 'Nana', room: '團體有氧教室', cap: 30, need: false },
  { from: '14:30', to: '15:30', name: 'CENTERGY', type: '身心', coach: 'Yuki', room: '團體有氧教室', cap: 30, need: false, excl: true },
  { from: '18:30', to: '19:20', name: '飛輪耐力', type: '飛輪', coach: 'Ian', room: '飛輪教室', cap: 22, need: true },
  { from: '19:30', to: '20:30', name: 'Body Combat', type: '有氧', coach: 'Mia', room: '團體有氧教室', cap: 30, need: true },
  { from: '19:40', to: '20:40', name: '皮拉提斯', type: '身心', coach: 'Yuki', room: '身心教室', cap: 18, need: true },
  { from: '20:40', to: '21:40', name: '流行舞蹈', type: '舞蹈', coach: 'Nana', room: '團體有氧教室', cap: 30, need: false },
];
export const CLASS_TYPES = ['全部', '有氧', '舞蹈', '身心', '飛輪'];

export const INBODY = [
  { m: '9 月', muscle: 32.1, fat: 18.5, vol: 14 },
  { m: '10 月', muscle: 32.4, fat: 17.9, vol: 16.6 },
  { m: '11 月', muscle: 32.8, fat: 17.2, vol: 19.2 },
  { m: '12 月', muscle: 33.1, fat: 16.8, vol: 21.8 },
];

export const VIDEOS = [
  { title: '10 分鐘養生能量調息', len: '09:56', level: '初級' },
  { title: '10 分鐘核心啟動', len: '10:47', level: '初級' },
  { title: '15 分鐘肩頸伸展', len: '15:02', level: '初級' },
];
