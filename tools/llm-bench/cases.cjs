// What the models are asked. Sentences and questions from the app's own bank (tutor-bank.ts) are added in bench.cjs.

/** Several mistakes at once, or mistakes the bank does not have. Any of `ok` is right. */
const HARD = [
  ['Yesterday I go to market and buy two kilo of rice.', ['Yesterday I went to the market and bought two kilos of rice.', 'Yesterday, I went to market and bought two kilos of rice.', 'Yesterday I went to the market and bought two kilograms of rice.', 'Yesterday I went to market and bought two kilograms of rice.']],
  ['My brother have three childrens.', ['My brother has three children.']],
  ['She don\'t likes eat fish.', ["She doesn't like eating fish.", "She doesn't like to eat fish."]],
  ['Although he was tired but he finished the works.', ['Although he was tired, he finished the work.', 'He was tired, but he finished the work.']],
  ['I am living here since five years.', ['I have been living here for five years.', 'I have lived here for five years.']],
  ['He said me that he is busy yesterday.', ['He told me that he was busy yesterday.', 'He told me he was busy yesterday.', 'He said that he was busy yesterday.', 'He said to me that he was busy yesterday.']],
  ['If I will have money, I buy a new phone.', ['If I have money, I will buy a new phone.', 'If I had money, I would buy a new phone.', "If I have the money, I will buy a new phone."]],
  ['The informations you gave me was very useful.', ['The information you gave me was very useful.']],
  ['I look forward to meet you in next week.', ['I look forward to meeting you next week.', 'I am looking forward to meeting you next week.']],
  ['She is more taller than her sister and very beautiful girl.', ['She is taller than her sister and a very beautiful girl.', 'She is taller than her sister and is a very beautiful girl.', 'She is taller than her sister and very beautiful.']],
];

/** Correct as they stand, but easy to "correct" by mistake. */
const TRICKY_RIGHT = [
  'I have been to Da Nang twice.', 'She suggested that he see a doctor.', 'The news is good today.',
  'I used to live in Hue.', 'I am used to getting up early.', 'He has lunch at noon.', 'There is no one at home.',
  'My family are all doctors.', 'I would rather stay home tonight.', 'It is an honest answer.',
  'Neither of them was there.', 'She made me laugh.', 'Had I known, I would have called you.',
  'He is in hospital.', 'I have few friends, but they are good ones.', 'The police are here.',
  'What a lovely day!', 'We are meeting her tomorrow.', 'I wish I were taller.', 'Not only did he come, but he also helped.',
];

/** Ids from QUESTIONS in tutor-bank.ts, and what a right answer has to mention. Each inner list: any one of them. */
const ASK = {
  'since-for': [['since'], ['for'], ['mốc', 'thời điểm', 'bắt đầu'], ['khoảng', 'độ dài', 'kéo dài']],
  'make-do': [['make'], ['do'], ['tạo', 'sản phẩm', 'làm ra'], ['công việc', 'nhiệm vụ', 'hoạt động', 'hành động', 'việc']],
  'very-like': [['really', 'very much', 'a lot'], ['tính từ', 'trạng từ', 'động từ']],
  'a-an': [['âm'], ['nguyên âm'], ['phụ âm']],
  'much-many': [['không đếm được'], ['many'], ['much']],
  'bored-boring': [['cảm giác', 'cảm thấy', 'cảm xúc'], ['gây', 'khiến', 'làm cho', 'tính chất', 'bản chất', 'đặc điểm']],
  'although-despite': [['mệnh đề', 'chủ ngữ', 'câu'], ['danh từ', 'v-ing', '-ing']],
  'borrow-lend': [['borrow'], ['lend'], ['cho mượn', 'cho ai', 'cho người']],
  'gone-been': [['chưa về', 'chưa quay', 'vẫn', 'đang ở', 'không còn ở đây', 'chưa trở'], ['đã về', 'quay về', 'quay lại', 'trở về', 'trở lại', 'từng', 'trải nghiệm']],
  'conditional': [],
};

/** Sentences whose mistake she explains in Vietnamese. Ids from REPAIRS. The reader judges the text. */
const REMARK = ['a-student', 'have-age', 'very-like', 'an-university', 'mother-she', 'can-to'];

/** Learner turns in a talk. `scene` is an id from conversation-partner-engine.ts, or 'owl' for Miss Owl herself. */
const TALK = [
  { scene: 'owl', turns: ['I am tired today.', 'I work too much this week.', 'I like watch football with my friends.', 'What is your favourite food?'] },
  { scene: 'a1-cafe', turns: ['Coffee, please.', 'How much is it?', 'I pay by card.'] },
  { scene: 'a2-hotel', turns: ['Hello, I have a booking. My name is Minh.', 'What time is breakfast?', 'What is the Wi-Fi password?'] },
];

module.exports = { HARD, TRICKY_RIGHT, ASK, REMARK, TALK };
