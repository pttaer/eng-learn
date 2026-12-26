/**
 * CEFR Split-Screen Mediation Workbench & Pragmatics UI (ENG-98)
 * Pillar 08: Council of Europe (2020) Mediation & Online Pragmatics
 * 
 * Features:
 * - 45% Left Source Dossier + 55% Right Active Composition Console
 * - Council of Europe 2020 4-Pillar Rubric: Fidelity, Selection, Reformulation, Register
 * - Real-time Myers token diff comparison against reference benchmark
 * - Compression ratio tracking (Output / Source %) with target word envelopes
 * - Pragmatic Netiquette Linter (catches passive-aggressive / curt tone, rewards downtoners)
 * - 4 Distinct Modes: Text Streamlining, Data & Visuals, Pragmatic Repair, Rapid Blitz
 * - Multi-tier CEFR progression (A2 through C2) with level filtering
 * - Mobile segmented tab switcher (<768px) with zero horizontal overflow
 * - WCAG 2.2 AAA accessibility, >=44px hitboxes, coaxial focus rings
 */

import { showFromTop } from '../utils/scroll-top';
import { Cefr } from '../core/cefr';
import { isWithinReach, levelDistance } from '../core/level-filter';
import { icon } from '../utils/icons';
import { AudioSynthesizer } from '../core/audio-synthesizer';
import { StorageManager } from '../utils/storage';
import { Drafts } from '../utils/drafts';
import { UndoManager } from '../core/undo-manager';
import { ProgressionEngine } from '../core/progression-engine';
import { ScrollAffordance } from '../core/scroll-affordance';
import { getLocale, t } from '../core/i18n';
import { backStack } from '../core/back-stack';
import { renderOverflowButton } from '../core/mobile-ui-kit';

export type MediationMode = 'TEXT_STREAMLINE' | 'DATA_EXPLAIN' | 'PRAGMATIC_REPAIR' | 'SPEED_BLITZ';

export interface MediationScenario {
  id: string;
  mode: MediationMode;
  level: Cefr;
  title: string;
  recipient: string;
  channel: string;
  goal: string;
  /** The same task in Vietnamese, for texts without a mediation.task_ key. */
  goalVi?: string;
  sourceText: string;
  sourceType: 'text' | 'table' | 'chat';
  targetWordRange: [number, number];
  keyAnchors: string[];
  forbiddenVerbatimChunks: string[];
  exemplarModel: string;
  vietnameseExplanation?: string;
  pragmaticRules?: {
    discouragedPhrases: string[];
    recommendedPhrases: string[];
    feedbackTip: string;
  };
}

export interface DiffWordToken {
  type: 'match' | 'insert' | 'delete';
  value: string;
}

export interface MediationEvaluation {
  wordCount: number;
  compressionRatio: number;
  scoreFidelity: number;      // 0 - 100
  scoreSelection: number;     // 0 - 100
  scoreReformulation: number; // 0 - 100
  scoreRegister: number;      // 0 - 100
  compositeScore: number;     // 0 - 100
  matchedAnchors: string[];
  missingAnchors: string[];
  verbatimPenalties: string[];
  pragmaticFlags: Array<{ phrase: string; fix: string; isPositive: boolean }>;
  diffTokens: DiffWordToken[];
  awardedCefr: Cefr;
  isPassed: boolean;
}

// Built-in curated pedagogical scenarios covering A2 to C2 across all 4 modes
export const MEDIATION_SCENARIOS: MediationScenario[] = [
  // Everyday situations come first, so a learner opens on one: family, shop, doctor, travel, school, neighbours
  {
    id: 'med-data-a2-01',
    mode: 'DATA_EXPLAIN',
    level: 'A2',
    title: 'A Birthday Cake on Sunday',
    recipient: 'Ben (Your Flatmate)',
    channel: 'Text Message',
    goal: 'Your flatmate Ben wants to buy a chocolate cake on Sunday. Tell him when the shop is open, how much the cake is and how to pay. Write 20-35 words.',
    goalVi: 'Ben ở cùng nhà với bạn, muốn mua bánh sô-cô-la vào Chủ nhật. Nhắn cho Ben: tiệm mở cửa lúc nào, bánh giá bao nhiêu và trả tiền bằng gì. Viết 20-35 từ.',
    sourceType: 'table',
    sourceText: `GREEN STREET CAKE SHOP
- Monday to Friday: 7:00 - 18:00
- Saturday: 8:00 - 16:00
- Sunday: 9:00 - 13:00
- Fruit cake: 15 pounds
- Chocolate cake: 12 pounds
- Cards only. We do not take cash.
- Closed on public holidays`,
    targetWordRange: [18, 38],
    keyAnchors: ['open', 'Sunday', 'chocolate', '12 pounds', 'card'],
    forbiddenVerbatimChunks: [
      'Sunday: 9:00 - 13:00',
      'Cards only. We do not take cash'
    ],
    exemplarModel: `Hi Ben! The cake shop is open from 9 to 1 on Sunday. The chocolate cake is 12 pounds. Remember to bring your card, because they don't take cash.`,
    vietnameseExplanation: 'Ben chỉ đi mua bánh vào Chủ nhật, nên bài chỉ giữ giờ mở cửa hôm đó, giá bánh sô-cô-la và chuyện phải trả bằng thẻ. Giờ các ngày khác và giá bánh trái cây thì bỏ qua.',
    pragmaticRules: {
      discouragedPhrases: ['you must', 'public holidays', 'fruit cake'],
      recommendedPhrases: ['is open from', 'remember to bring', 'because'],
      feedbackTip: 'Give only the facts Ben needs for Sunday, in short friendly sentences.'
    }
  },
  {
    id: 'med-prag-a2-01',
    mode: 'PRAGMATIC_REPAIR',
    level: 'A2',
    title: 'A Kinder Message to Your Sister',
    recipient: 'Mai (Your Sister)',
    channel: 'Text Message',
    goal: 'This message to your sister sounds angry. Write it again in a kind way: say what happened and ask her to ask you first. Write 20-35 words.',
    goalVi: 'Tin nhắn này gửi cho em gái nghe giận dữ quá. Viết lại cho nhẹ nhàng: kể chuyện gì đã xảy ra và nhờ em lần sau hỏi trước. Viết 20-35 từ.',
    sourceType: 'chat',
    sourceText: `You took my bike again! You never ask me. You are so selfish. I was late for school because of you. Don't touch my things!`,
    targetWordRange: [18, 38],
    keyAnchors: ['bike', 'late', 'school', 'ask', 'please'],
    forbiddenVerbatimChunks: [
      'You never ask me',
      'You are so selfish',
      'late for school because of you'
    ],
    exemplarModel: `Hi Mai, I needed my bike this morning, but it wasn't there, so I was late for school. Next time, could you please ask me first? Thank you!`,
    vietnameseExplanation: 'Bài kể chuyện đã xảy ra với mình (I needed my bike, I was late) thay vì trách em (You never ask). Lời ra lệnh "Don\'t touch my things!" đổi thành lời nhờ: "could you please ask me first?".',
    pragmaticRules: {
      discouragedPhrases: ['selfish', 'you never', 'don\'t touch', 'because of you'],
      recommendedPhrases: ['next time', 'could you please', 'thank you'],
      feedbackTip: 'Start with what happened to you, then ask with "could you please".'
    }
  },
  {
    id: 'med-blitz-a2-01',
    mode: 'SPEED_BLITZ',
    level: 'A2',
    title: 'Aunt Lan Is Coming Early',
    recipient: 'Your Dad',
    channel: 'Text Message',
    goal: 'Aunt Lan left this phone message. Text your dad: which day, what time, where she arrives and what she needs. Write 20-35 words.',
    goalVi: 'Dì Lan để lại lời nhắn này. Nhắn cho bố: dì đến ngày nào, mấy giờ, ở đâu và dì cần gì. Viết 20-35 từ.',
    sourceType: 'chat',
    sourceText: `Hello dear, it's Aunt Lan. I have some news about Saturday. The 10 o'clock bus was full, so I am taking an earlier one. It gets to the station at 9:15, not at 12. I have two big bags, so I cannot walk to your house. Can somebody meet me with the car? Don't cook lunch for me. I will bring spring rolls!`,
    targetWordRange: [18, 38],
    keyAnchors: ['Saturday', '9:15', 'station', 'bags', 'car'],
    forbiddenVerbatimChunks: [
      'I am taking an earlier one',
      'I have two big bags, so I cannot walk to your house',
      'Can somebody meet me with the car'
    ],
    exemplarModel: `Hi Dad, Aunt Lan is coming early on Saturday. Her bus gets to the station at 9:15. She has two big bags, so can you meet her with the car?`,
    vietnameseExplanation: 'Bố cần biết đi đón lúc nào, ở đâu và vì sao phải mang xe, nên bài giữ thứ Bảy, 9:15, bến xe và hai túi to. Chuyện xe kín chỗ hay món chả giò thì để dì kể sau.',
    pragmaticRules: {
      discouragedPhrases: ['you must', 'spring rolls', 'was full'],
      recommendedPhrases: ['is coming early', 'gets to the station', 'can you meet her'],
      feedbackTip: 'Change "I" to "she" and put the time and place first.'
    }
  },
  {
    id: 'med-stream-b1-01',
    mode: 'TEXT_STREAMLINE',
    level: 'B1',
    title: 'What the Doctor Said About Mum',
    recipient: 'Your Brother',
    channel: 'Text Message',
    goal: 'Your brother is looking after your mother this week. Tell him what the doctor says: what is wrong, how she takes the tablets and when to phone the clinic. Write 30-50 words.',
    goalVi: 'Tuần này anh trai bạn chăm mẹ. Nhắn cho anh những điều bác sĩ dặn: mẹ bị gì, uống thuốc thế nào và khi nào cần gọi phòng khám. Viết 30-50 từ.',
    sourceType: 'text',
    sourceText: `Dear Mrs Hoa, Thank you for visiting the clinic today. You have a chest infection, but it is not serious and you do not need to go to hospital. Please take one tablet three times a day, after meals, for seven days. It is important to finish all the tablets, even if you feel better after a few days. Drink plenty of water and rest at home this week. If you still have a high temperature after three days, please phone the clinic on 555 0142. We are open from Monday to Saturday, and the car park is behind the building.`,
    targetWordRange: [28, 52],
    keyAnchors: ['infection', 'tablet', 'times a day', 'meals', 'temperature', 'clinic'],
    forbiddenVerbatimChunks: [
      'you do not need to go to hospital',
      'It is important to finish all the tablets, even if you feel better',
      'If you still have a high temperature after three days, please phone the clinic'
    ],
    exemplarModel: `Mum has a chest infection, but it isn't serious. She needs to take one tablet three times a day after meals for a week, even if she feels better. If her temperature is still high after three days, please call the clinic on 555 0142.`,
    vietnameseExplanation: 'Anh trai cần biết phải làm gì, nên bài giữ bệnh của mẹ, cách uống thuốc, lúc nào phải gọi phòng khám và số điện thoại. "You" trong thư đổi thành "she". Giờ mở cửa và chỗ đậu xe thì bỏ.',
    pragmaticRules: {
      discouragedPhrases: ['don\'t worry about anything', 'car park', 'dear mrs hoa'],
      recommendedPhrases: ['it isn\'t serious', 'she needs to', 'please call'],
      feedbackTip: 'Give the instructions exactly, but in the words you would use with your family.'
    }
  },
  {
    id: 'med-data-b1-01',
    mode: 'DATA_EXPLAIN',
    level: 'B1',
    title: 'Which Train to the Beach?',
    recipient: 'Tom (Your Friend)',
    channel: 'Text Message',
    goal: 'You and Tom are going to the beach on Saturday. He wants a cheap train and hates getting up early. Compare the trains, suggest one and say why. Write 30-50 words.',
    goalVi: 'Thứ Bảy bạn và Tom đi biển. Tom muốn đi tàu rẻ và ghét dậy sớm. So sánh các chuyến tàu, gợi ý một chuyến và nói vì sao. Viết 30-50 từ.',
    sourceType: 'table',
    sourceText: `SATURDAY TRAINS TO THE BEACH
- 7:10: 2 hours, direct, 18 pounds
- 9:30: 3 hours, one change, 11 pounds
- 11:45: 2 hours, direct, 25 pounds
- Last train home: 20:00
- No bikes on Saturdays`,
    targetWordRange: [28, 52],
    keyAnchors: ['train', '9:30', 'cheap', 'change', 'hours', 'direct'],
    forbiddenVerbatimChunks: [
      '3 hours, one change, 11 pounds',
      '2 hours, direct, 18 pounds',
      '2 hours, direct, 25 pounds'
    ],
    exemplarModel: `I think we should take the 9:30 train. It's the cheapest at 11 pounds, and we don't have to get up early. It takes three hours and we have to change once, but the direct trains cost a lot more. What do you think?`,
    vietnameseExplanation: 'Bài không đọc lại cả bảng mà chọn chuyến hợp với Tom rồi nói lý do: rẻ nhất, không phải dậy sớm. Bài cũng nói thật điểm chưa hay (đi lâu hơn, phải đổi tàu) và hỏi lại ý Tom.',
    pragmaticRules: {
      discouragedPhrases: ['you have to', 'no bikes', 'the table shows'],
      recommendedPhrases: ['i think we should', 'the cheapest', 'what do you think'],
      feedbackTip: 'Suggest one train and give the reason; mention one weak point so Tom can decide.'
    }
  },
  {
    id: 'med-blitz-b1-01',
    mode: 'SPEED_BLITZ',
    level: 'B1',
    title: 'A Phone Message from School',
    recipient: 'Your Father (Nam\'s Grandfather)',
    channel: 'Text Message',
    goal: 'Your son\'s teacher left this message, but you are at work. Write to your father: what happened to Nam, how he is and what to do. Write 30-50 words.',
    goalVi: 'Cô giáo của con trai bạn để lại lời nhắn này, mà bạn đang đi làm. Nhắn cho bố của bạn: Nam bị sao, giờ thế nào và cần làm gì. Viết 30-50 từ.',
    sourceType: 'chat',
    sourceText: `Good morning, this is Ms Carter from Hill Street School. I'm calling about your son, Nam. He fell in the playground at break time and hurt his wrist. The school nurse has put some ice on it and he is feeling calmer now, but it is still swollen, so we think a doctor should look at it. Could someone collect him before 12 o'clock? Please come to the main office and bring some identification. He can do his maths test next week, so there is no need to worry about that.`,
    targetWordRange: [28, 52],
    keyAnchors: ['fell', 'wrist', 'doctor', 'school', '12', 'office'],
    forbiddenVerbatimChunks: [
      'has put some ice on it and he is feeling calmer now',
      'it is still swollen, so we think a doctor should look at it',
      'Please come to the main office and bring some identification'
    ],
    exemplarModel: `Hi Dad, Nam fell at school and hurt his wrist. He's calm now, but he needs to see a doctor. Could you pick him up from the main office before 12? Please take your ID with you. Thank you so much!`,
    vietnameseExplanation: 'Ông cần biết cháu bị sao và mình phải làm gì, nên bài nói chuyện đã xảy ra trước, rồi nhờ đón trước 12 giờ ở văn phòng trường và mang giấy tờ. Bài kiểm tra toán thì chưa cần nhắc tới.',
    pragmaticRules: {
      discouragedPhrases: ['you must', 'maths test', 'terrible accident'],
      recommendedPhrases: ['could you pick him up', 'he\'s calm now', 'thank you so much'],
      feedbackTip: 'Say what happened and that he is calm before you ask for help.'
    }
  },
  {
    id: 'med-stream-b2-01',
    mode: 'TEXT_STREAMLINE',
    level: 'B2',
    title: 'The School Trip Letter in Short',
    recipient: 'Anna (Another Parent)',
    channel: 'Text Message',
    goal: 'Anna lost this letter and has no time to read it all. Tell her about the trip, what she must hand in and by when, and what her son Leo needs on the day. Write 45-65 words.',
    goalVi: 'Anna làm mất lá thư này và không có thời gian đọc hết. Nhắn cho chị ấy: chuyến đi thế nào, phải nộp gì, hạn đến khi nào và con trai chị, bé Leo, cần mang gì. Viết 45-65 từ.',
    sourceType: 'text',
    sourceText: `Dear parents and carers, We are delighted to inform you that Year 6 will be visiting the Maritime Museum on Thursday 14 May as part of their history project. Coaches will depart from the school gate promptly at 8:15 a.m., and pupils who arrive late will unfortunately have to remain at school. We expect to return at around 4:30 p.m., depending on traffic. The cost of 16 pounds covers transport and entry but does not include food, so every child should bring a packed lunch and a refillable water bottle. Glass containers and electronic games are not permitted. The signed consent form and the payment must reach the school office no later than Friday 8 May; without them, your child will not be able to take part. Families who find the cost difficult are welcome to speak to the office in confidence. The museum was founded in 1937 and houses more than two million objects.`,
    targetWordRange: [42, 68],
    keyAnchors: ['museum', '14 May', '8:15', 'form', '8 May', 'lunch'],
    forbiddenVerbatimChunks: [
      'We are delighted to inform you that Year 6 will be visiting',
      'Coaches will depart from the school gate promptly',
      'pupils who arrive late will unfortunately have to remain at school',
      'must reach the school office no later than'
    ],
    exemplarModel: `Hi Anna, Year 6 are going to the Maritime Museum on Thursday 14 May. You need to hand in the signed form and 16 pounds by Friday 8 May, or Leo can't go. The coach leaves at 8:15 sharp, so don't be late! He'll need a packed lunch and some water. They should be back around 4:30.`,
    vietnameseExplanation: 'Thư nhà trường dài và trang trọng, còn tin nhắn cho bạn bè thì ngắn: "depart promptly" thành "leaves at 8:15 sharp", "no later than" thành "by". Hai ngày dễ nhầm được tách rõ: hạn nộp 8/5 và ngày đi 14/5.',
    pragmaticRules: {
      discouragedPhrases: ['we are delighted to inform you', 'consent', 'not permitted'],
      recommendedPhrases: ['you need to hand in', 'he\'ll need', 'should be back'],
      feedbackTip: 'Put the deadline and the trip date in separate sentences so they are not confused.'
    }
  },
  {
    id: 'med-prag-b2-01',
    mode: 'PRAGMATIC_REPAIR',
    level: 'B2',
    title: 'A Note to the Neighbours Upstairs',
    recipient: 'The Neighbours Upstairs',
    channel: 'Note Under the Door',
    goal: 'You wrote this note while you were angry. Rewrite it so that it is friendly but firm: describe the problem, explain how it affects you and suggest a solution. Write 45-65 words.',
    goalVi: 'Bạn viết mẩu giấy này lúc đang giận. Viết lại cho hàng xóm tầng trên, thân thiện mà vẫn rõ ràng: vấn đề là gì, bạn bị ảnh hưởng ra sao và nên giải quyết thế nào. Viết 45-65 từ.',
    sourceType: 'chat',
    sourceText: `Your music is unbearable and you obviously don't care about anybody else in this building. Last night it went on until two in the morning, for the third time this month, and I have to get up at 5 for work. Normal people turn it down after 11. If this happens once more, I'm calling the landlord and you'll regret it.`,
    targetWordRange: [42, 68],
    keyAnchors: ['music', 'night', 'work', 'turn it down', '11'],
    forbiddenVerbatimChunks: [
      'you obviously don\'t care about anybody else',
      'Normal people turn it down after 11',
      'I\'m calling the landlord'
    ],
    exemplarModel: `Hi, I live in the flat below yours. I just wanted to mention that your music was on until two last night, for the third time this month. I get up at 5 for work, so I've been finding it hard to sleep. Could we agree to turn it down after 11? I'd really appreciate it.`,
    vietnameseExplanation: 'Bài vẫn nói thẳng vấn đề và giờ giấc, nhưng không chê người ta và không dọa. "Normal people turn it down" thành lời đề nghị "Could we agree to...", còn "I\'ve been finding it hard to sleep" giúp hàng xóm hiểu vì sao bạn nhờ.',
    pragmaticRules: {
      discouragedPhrases: ['obviously', 'normal people', 'you\'ll regret it', 'unbearable'],
      recommendedPhrases: ['i just wanted to mention', 'could we agree', 'i\'d really appreciate it'],
      feedbackTip: 'Describe the noise and its effect on you, then offer a time you can both accept.'
    }
  },
  {
    id: 'med-data-c1-01',
    mode: 'DATA_EXPLAIN',
    level: 'C1',
    title: 'Mum\'s Blood Pressure, Explained to Your Brother',
    recipient: 'Your Brother (Living Abroad)',
    channel: 'Family Email',
    goal: 'Your brother lives abroad and is worried about your mother. Explain these readings to him: the overall trend, why week 4 was different, and what is still uncertain. Write 55-75 words.',
    goalVi: 'Anh trai bạn sống ở nước ngoài và đang lo cho mẹ. Giải thích các số đo này cho anh: nhìn chung thay đổi ra sao, vì sao tuần 4 khác đi và điều gì còn chưa chắc. Viết 55-75 từ.',
    sourceType: 'table',
    sourceText: `MUM'S BLOOD PRESSURE, MORNINGS
Doctor's target: below 135/85
- Week 1, before new tablets: 158/96
- Week 2, on new tablets: 151/93
- Week 3: 139/87
- Week 4: 148/91 (away, two doses missed)
- Week 5: 133/83
- Side effects: slight dizziness in week 2, gone by week 3
- Next check-up: 3 June`,
    targetWordRange: [52, 78],
    keyAnchors: ['blood pressure', 'tablets', 'target', 'week 4', 'missed', 'check-up'],
    forbiddenVerbatimChunks: [
      'Week 1, before new tablets: 158/96',
      '148/91 (away, two doses missed)',
      'slight dizziness in week 2, gone by week 3'
    ],
    exemplarModel: `Mum's blood pressure has come down considerably since she started the new tablets, from 158/96 to 133/83, which is just inside the doctor's target. It did go up briefly in week 4, most likely because she missed two doses while she was away. One good week doesn't prove that the problem is solved, so let's wait for her check-up on 3 June, but the signs are encouraging.`,
    vietnameseExplanation: 'Bài nói xu hướng chung trước rồi mới tới tuần 4, nên anh trai đọc xong thấy yên tâm chứ không hoang mang. "Most likely" và "doesn\'t prove" cho thấy đây là suy đoán của người nhà, còn kết luận thì chờ bác sĩ.',
    pragmaticRules: {
      discouragedPhrases: ['completely cured', 'nothing to worry about', 'dangerous'],
      recommendedPhrases: ['has come down considerably', 'most likely because', 'the signs are encouraging'],
      feedbackTip: 'Reassure with the overall trend, and hedge anything that only the doctor can confirm.'
    }
  },
  {
    id: 'med-blitz-c1-01',
    mode: 'SPEED_BLITZ',
    level: 'C1',
    title: 'A Firm but Fair Complaint to a Shop',
    recipient: 'The Shop Manager',
    channel: 'Complaint Email',
    goal: 'Your uncle is about to send this message to a shop. Rewrite it for the manager: calm and courteous, yet clear about the faults, the guarantee and the refund he wants. Write 45-65 words.',
    goalVi: 'Chú của bạn sắp gửi tin này cho một cửa hàng. Viết lại cho người quản lý: bình tĩnh, lịch sự mà vẫn rõ lỗi của cửa hàng, chuyện bảo hành và số tiền chú muốn được trả lại. Viết 45-65 từ.',
    sourceType: 'chat',
    sourceText: `I've had it with your useless shop. I paid 640 pounds for a washing machine that packed up after nine days, your engineer failed to turn up twice, and now some clown on the phone tells me I have to pay for the repair myself. It's under guarantee! Give me my money back by Friday or I'll make sure nobody ever buys from you again.`,
    targetWordRange: [42, 68],
    keyAnchors: ['washing machine', 'engineer', 'repair', 'guarantee', 'refund', 'Friday'],
    forbiddenVerbatimChunks: [
      'I\'ve had it with your useless shop',
      'your engineer failed to turn up twice',
      'I\'ll make sure nobody ever buys from you again'
    ],
    exemplarModel: `I am writing about a washing machine I bought from you for 640 pounds, which broke down after nine days. Your engineer has since missed two appointments, and I have been told to pay for the repair, even though the machine is still under guarantee. I would therefore appreciate a full refund by Friday, and I look forward to your reply.`,
    vietnameseExplanation: 'Bài kể sự việc theo thứ tự, có số liệu, và bỏ hết lời mắng với lời dọa. "Give me my money back" thành "I would therefore appreciate a full refund by Friday": lịch sự hơn mà vẫn đòi đúng thứ mình cần, đúng hạn.',
    pragmaticRules: {
      discouragedPhrases: ['useless', 'clown', 'give me my money back', 'nobody ever buys'],
      recommendedPhrases: ['i am writing about', 'even though', 'i would therefore appreciate'],
      feedbackTip: 'Let the facts carry the complaint; one clear request with a date is stronger than a threat.'
    }
  },
  // Office and IT situations
  {
    id: 'med-stream-c1-01',
    mode: 'TEXT_STREAMLINE',
    level: 'C1',
    title: 'Incident Briefing: Distributed Deadlock',
    recipient: 'Chief Operating Officer (Non-Technical Executive)',
    channel: 'Executive Slack Urgent Briefing',
    goal: 'Condense this technical incident postmortem into a crisp 40-60 word executive brief specifying: root cause, customer blast radius, downtime duration, and permanent prevention.',
    sourceType: 'text',
    sourceText: `At 04:12 UTC, during automated database migration shard rebalancing, the primary consensus coordinator encountered an unforeseen distributed deadlock between transaction isolation locks and distributed WAL replicas. This condition caused worker thread pool exhaustion across all 32 ingest worker nodes in the EU-West cluster. Consequently, 14,200 active enterprise checkout requests received HTTP 504 gateway timeouts between 04:12 and 04:47 UTC (total outage duration: 35 minutes). Our site reliability engineering team manually intervened by isolating the corrupted shard partition and executing a rolling reboot of the consensus layer at 04:41 UTC. Full system telemetry returned to nominal latency by 04:47 UTC. We have verified zero persistent data corruption or financial transaction loss. To permanently avert recursion, engineering has committed a patch enforcing strict monotonic lock ordering and reduced connection timeout thresholds from 30s to 4s.`,
    targetWordRange: [38, 62],
    keyAnchors: ['deadlock', 'database', '35 minutes', 'checkout', 'reboot', 'patch', 'lock ordering', 'zero data loss'],
    forbiddenVerbatimChunks: [
      'during automated database migration shard rebalancing',
      'worker thread pool exhaustion across all 32 ingest worker nodes',
      'received HTTP 504 gateway timeouts',
      'enforcing strict monotonic lock ordering'
    ],
    exemplarModel: `A database locking deadlock caused a 35-minute checkout outage affecting 14,200 customer transactions in EU-West. SRE teams rebooted the cluster to restore full service by 04:47 UTC, with zero data or transaction loss. A software patch fixing lock ordering has been deployed to permanently prevent recurrence.`,
    vietnameseExplanation: 'Sếp cần biết chuyện gì xảy ra, không cần biết chi tiết kỹ thuật. Vì vậy bài bỏ WAL replicas, shard rebalancing, thread pool và giữ 4 ý: nguyên nhân (database lock), thời gian và số giao dịch bị ảnh hưởng (35 phút, 14.200 giao dịch), không mất dữ liệu, và cách sửa lâu dài (software patch).',
    pragmaticRules: {
      discouragedPhrases: ['obviously', 'as you know', 'devs screwed up', 'terrible failure'],
      recommendedPhrases: ['restored full service', 'permanently prevent', 'zero data loss', 'mitigated'],
      feedbackTip: 'Maintain objective, calm executive tone; focus on impact resolution rather than defensive blame.'
    }
  },
  {
    id: 'med-data-b2-01',
    mode: 'DATA_EXPLAIN',
    level: 'B2',
    title: 'Explaining API Latency Surge to Commercial Team',
    recipient: 'Head of Sales & Account Management',
    channel: 'Client Advisory Email Draft',
    goal: 'Explain the 3-phase latency telemetry data to non-technical sales directors in 45-65 words using precise trend verbs and hedged estimations.',
    sourceType: 'table',
    sourceText: `METRIC LOG: API P99 RESPONSE TIME (Oct 08 - Oct 11)
- Oct 08 (Baseline): Stable at 120ms (Nominal operating range)
- Oct 09 09:00: Sudden spike to 1,840ms (+1430% surge due to third-party payment gateway throttling)
- Oct 10 14:00: Gradual decline to 410ms after routing traffic through secondary fallback rail
- Oct 11 08:00: Complete stabilization at 125ms (All payment rails operational)`,
    targetWordRange: [42, 68],
    keyAnchors: ['response time', 'payment gateway', 'traffic', 'improve', '125 ms'],
    forbiddenVerbatimChunks: [
      'Sudden spike to 1,840ms (+1430% surge due to third-party payment gateway throttling)',
      'routing traffic through secondary fallback rail'
    ],
    exemplarModel: `API response times experienced a temporary surge on October 9th, jumping to 1,840ms due to third-party payment gateway throttling. The technical team routed traffic through secondary providers, allowing performance to steadily improve before fully stabilizing at nominal baseline levels (125ms) by October 11th.`,
    vietnameseExplanation: 'Khi giải thích số liệu cho đối tác, bài dùng các cụm chỉ xu hướng như "experienced a temporary surge", "steadily improve", "fully stabilizing", rồi nói rõ vì sao số liệu thay đổi.',
    pragmaticRules: {
      discouragedPhrases: ['huge disaster', 'system crashed completely', 'our fault'],
      recommendedPhrases: ['experienced a temporary surge', 'nominal baseline levels', 'steadily improved'],
      feedbackTip: 'Frame performance data transparently with reassuring trend verbs and clear status confirmation.'
    }
  },
  {
    id: 'med-prag-b1-01',
    mode: 'PRAGMATIC_REPAIR',
    level: 'B1',
    title: 'De-escalating Heated Pull Request Review Comment',
    recipient: 'Senior Colleague / Lead Architect',
    channel: 'GitHub Pull Request Inline Comment',
    goal: 'This comment sounds rude. Say the same thing politely in 30-50 words, as a question or a suggestion.',
    sourceType: 'chat',
    sourceText: `You completely wrote this wrong. Your query is going to crash the production database under high load because you didn't add any index. Delete this whole function and rewrite it properly like I told you last week.`,
    targetWordRange: [28, 52],
    keyAnchors: ['index', 'query', 'performance', 'consider', 'production', 'load'],
    forbiddenVerbatimChunks: [
      'You completely wrote this wrong',
      'Delete this whole function and rewrite it properly'
    ],
    exemplarModel: `Thanks for working on this! I was wondering if we might need an index here to protect database performance under heavy production load. Could we perhaps consider refactoring this query along the approach we discussed last week?`,
    vietnameseExplanation: 'Lời chê gay gắt được đổi thành lời góp ý: mở đầu nhẹ nhàng (I was wondering if), hỏi thay vì ra lệnh (Could we perhaps consider), và thêm "perhaps", "might" cho bớt nặng.',
    pragmaticRules: {
      discouragedPhrases: ['wrong', 'delete this', 'as i told you', 'crash'],
      recommendedPhrases: ['i was wondering if', 'could we perhaps', 'consider', 'thanks for'],
      feedbackTip: 'Replace accusations with open questions and modal softeners (might, could, perhaps).'
    }
  },
  {
    id: 'med-stream-a2-01',
    mode: 'TEXT_STREAMLINE',
    level: 'A2',
    title: 'Relaying Schedule & Room Change for Team Member',
    recipient: 'Elena (Colleague who is traveling)',
    channel: 'WhatsApp Quick Message',
    goal: 'Relay the essential meeting details (new room, new time, and what to bring) from the notice below in 20-35 words.',
    sourceType: 'text',
    sourceText: `ANNOUNCEMENT: All staff attending the quarterly product demonstration please take notice. Due to air conditioning maintenance in Conference Hall B, today's session scheduled for 2:00 PM has been moved to Conference Room 4A on the fourth floor. The session will now begin at 2:30 PM. Everyone must bring their company laptops and badge passes for security entrance. Lunch sandwiches will be served outside at 1:45 PM.`,
    targetWordRange: [18, 38],
    keyAnchors: ['Room 4A', '2:30', 'laptop', 'badge'],
    forbiddenVerbatimChunks: [
      'Due to air conditioning maintenance in Conference Hall B',
      'today\'s session scheduled for 2:00 PM has been moved to Conference Room 4A'
    ],
    exemplarModel: `Hi Elena, today's product demo has moved to Room 4A at 2:30 PM. Please remember to bring your company laptop and security badge!`,
    vietnameseExplanation: 'Elena chỉ cần 3 điều: phòng mới (4A), giờ mới (2:30 PM) và đồ cần mang (laptop, thẻ nhân viên). Chuyện sửa máy lạnh hay bánh sandwich thì bỏ qua.',
    pragmaticRules: {
      discouragedPhrases: ['you must read the whole memo', 'maintenance'],
      recommendedPhrases: ['moved to', 'at 2:30', 'remember to bring'],
      feedbackTip: 'Keep it warm and direct; deliver time, room, and equipment clearly.'
    }
  },
  {
    id: 'med-blitz-c2-01',
    mode: 'SPEED_BLITZ',
    level: 'C2',
    title: 'Diplomatic Netiquette: Passive-Aggressive Email Repair',
    recipient: 'Disgruntled Enterprise Client Director',
    channel: 'Client Escalation Email',
    goal: 'Rapidly rewrite this passive-aggressive client response into a polished, tactful de-escalation message in 35-55 words.',
    sourceType: 'chat',
    sourceText: `Per my previous email which you clearly didn't read, we already explained that this feature isn't in your tier. If you actually checked page 12 of your contract you would see this. Send the signed change order ASAP if you want us to do anything.`,
    targetWordRange: [30, 56],
    keyAnchors: ['tier', 'contract', 'scope', 'discuss', 'let us know'],
    forbiddenVerbatimChunks: [
      'Per my previous email which you clearly didn\'t read',
      'If you actually checked page 12 of your contract',
      'Send the signed change order ASAP'
    ],
    exemplarModel: `Just to follow up on our previous correspondence, this specific capability falls outside the current contract tier outlined in Section 12. We would be delighted to expand your scope via an addendum; please let us know if you would like to discuss next steps.`,
    vietnameseExplanation: "Những câu nghe như đang trách móc được đổi lại: \"Per my last email\" thành \"Just to follow up\", bỏ \"you clearly didn't read\", và \"ASAP\" thành một lời mời trao đổi.",
    pragmaticRules: {
      discouragedPhrases: ['per my previous email', 'clearly didn\'t read', 'actually checked', 'asap'],
      recommendedPhrases: ['just to follow up', 'falls outside', 'delighted to', 'please let us know'],
      feedbackTip: 'Eliminate all patronizing sarcasm; protect client face with polite business framing.'
    }
  }
];

/** One sentence in the learner's language: who to write to, what for, and how long. */
const taskOf = (s: MediationScenario): string => t(`mediation.task_${s.id}`, undefined, (getLocale() === 'vi' && s.goalVi) || s.goal);

/** The length the task asks for. Marking allows a few words more or fewer (targetWordRange). */
const askedLength = (s: MediationScenario): string => /(\d+-\d+)(?= words?)/.exec(s.goal)?.[1] ?? s.targetWordRange.join('-');

export class MediationDossier {
  private container: HTMLElement;
  private currentMode: MediationMode = 'TEXT_STREAMLINE';
  public currentLevel: Cefr = 'C1';
  private currentScenarioIndex: number = 0;
  private currentScenarios: MediationScenario[] = [];

  private activeMobileTab: 'source' | 'workbench' = 'source';
  public lastEvaluation: MediationEvaluation | null = null;
  public isEvaluating: boolean = false;

  public onBatchComplete?: () => void;
  private readonly rewardedScenarios = new Set<string>();

  constructor() {
    this.container = document.createElement('div');
    this.container.className = 'mediation-dossier-shell';
    this.container.setAttribute('role', 'region');
    this.container.setAttribute('aria-roledescription', 'mediation-workbench');
    this.container.setAttribute('aria-label', t('mediation.workbench_aria', undefined, 'CEFR Split-Screen Mediation Workbench'));

    this.initScenarios();
    window.addEventListener('eng:level-changed', () => this.initScenarios());
  }

  /** Opens on the kind of task that has the closest text to the learner's level. */
  private initScenarios(): void {
    this.currentLevel = StorageManager.getLearnerLevel() || 'C1';
    this.currentMode = this.closestFirst(MEDIATION_SCENARIOS)[0].mode;
    this.filterScenarios();
  }

  /** Texts far above the learner stay out unless there is nothing else to show. */
  private closestFirst(scenarios: MediationScenario[]): MediationScenario[] {
    const level = this.currentLevel;
    const near = scenarios.filter(s => isWithinReach(s.level, level));
    return [...(near.length ? near : scenarios)].sort((a, b) => levelDistance(a.level, level) - levelDistance(b.level, level));
  }

  private filterScenarios(): void {
    const inMode = MEDIATION_SCENARIOS.filter(s => s.mode === this.currentMode);
    this.currentScenarios = this.closestFirst(inMode.length ? inMode : MEDIATION_SCENARIOS);
    this.currentScenarioIndex = 0;
    this.lastEvaluation = null;
  }

  public render(): HTMLElement {
    this.container.innerHTML = '';
    const scenario = this.getCurrentScenario();
    if (!scenario) {
      this.container.innerHTML = `<div class="dossier-empty-state">${t('mediation.no_scenarios', undefined, 'No scenarios found for this filter.')}</div>`;
      return this.container;
    }

    this.container.innerHTML = `
      <!-- Top Control Bar (Mode Tabs & Level Filter) -->
      <header class="mediation-control-bar" role="toolbar" aria-label="${t('mediation.toolbar_aria', undefined, 'Mediation Navigation Toolbar')}">
        <div class="control-row" style="display: flex; align-items: center; justify-content: space-between; gap: 8px;">
          <span class="mediation-page-indicator" style="font-size: 13px; font-weight: 700;">
            ${this.currentMode === 'TEXT_STREAMLINE' ? t('mediation.tab_streamline', undefined, 'Text Streamlining') : this.currentMode === 'DATA_EXPLAIN' ? t('mediation.tab_data_visuals', undefined, 'Data & Visuals') : this.currentMode === 'PRAGMATIC_REPAIR' ? t('mediation.tab_netiquette', undefined, 'Pragmatic Netiquette') : t('mediation.tab_blitz', undefined, 'Rapid Blitz')} · ${this.currentScenarioIndex + 1}/${this.currentScenarios.length}
          </span>
          <div class="mediation-overflow-slot"></div>
        </div>

        <!-- Mobile Segmented Tab Selector (<768px viewport) -->
        <div class="mediation-mobile-toggle-bar" role="tablist" aria-label="${t('mediation.mobile_pane_aria', undefined, 'Mobile Workbench Pane View')}">
          <button class="mobile-toggle-btn ${this.activeMobileTab === 'source' ? 'active' : ''}" data-pane="source" role="tab" aria-selected="${this.activeMobileTab === 'source'}">
            ${icon('book', 12)} <span>${t('mediation.source_doc', undefined, '1. Source Document')}</span>
          </button>
          <button class="mobile-toggle-btn ${this.activeMobileTab === 'workbench' ? 'active' : ''}" data-pane="workbench" role="tab" aria-selected="${this.activeMobileTab === 'workbench'}">
            ${icon('zap', 12)} <span>${t('mediation.composition', undefined, '2. Composition')}</span>
          </button>
        </div>
      </header>

      <!-- Main Split-Screen Grid Workspace (45% Left / 55% Right) -->
      <main class="mediation-split-grid ${this.activeMobileTab === 'source' ? 'show-source-mobile' : 'show-workbench-mobile'}">
        
        <!-- Left Pane: Authentic Source Dossier (45%) -->
        <section class="mediation-source-panel" data-level="${scenario.level}" aria-label="${t('mediation.source_panel_aria', undefined, 'Source Document Dossier')}">
          <p class="mediation-task">${taskOf(scenario)}</p>

          <div class="source-document-scroll" tabindex="0" role="region" aria-label="${t('mediation.source_content_aria', undefined, 'Authentic Source Content')}">
            <div class="source-document-body ${scenario.sourceType}">
              ${this.formatSourceText(scenario.sourceText, scenario.sourceType)}
            </div>
          </div>

          <button type="button" class="ui-primary-cta btn-start-writing">${t('mediation.start_writing')}</button>
        </section>

        <!-- Right Pane: Active Mediation Composition Console (55%) -->
        <section class="mediation-workbench-panel" aria-label="${t('mediation.console_aria', undefined, 'Active Mediation Console')}">
          <div class="workbench-header-strip">
            <p class="mediation-task">${taskOf(scenario)}</p>
            <div class="word-count-badge" id="live-word-count-badge">
              ${t('mediation.live_word_count', { current: 0, target: askedLength(scenario) })}
            </div>
          </div>

          <div class="workbench-input-wrapper">
            <textarea 
              id="mediation-textarea" 
              class="mediation-textarea" 
              placeholder="${t('mediation.draft_ph', undefined, 'Draft your mediated communication here...')}"
              aria-label="${t('mediation.input_aria', undefined, 'Mediation Draft Input')}"
              spellcheck="false"
            ></textarea>
          </div>

          <details class="view-more">
            <summary>${t('mediation.ideas_more')}</summary>
            <div class="anchor-chips-row">
              ${scenario.keyAnchors.map(a => `<span class="anchor-chip">${a}</span>`).join('')}
            </div>
          </details>

          <div class="workbench-actions-bar">
            <button class="ui-primary-cta btn-evaluate-resolution" id="btn-evaluate" title="${t('mediation.eval_title', undefined, 'Evaluate Resolution against CEFR Mediation Rubric')}">
              ${icon('zap', 14)} <span class="btn-text">${t('mediation.evaluate_btn', undefined, 'Evaluate Response')}</span>
            </button>
          </div>

          <!-- Live Diff & 4-Pillar Evaluation Console -->
          <div class="mediation-feedback-console" id="mediation-feedback-console" aria-live="polite" tabindex="0"></div>
        </section>

      </main>
    `;

    this.bindEvents();
    return this.container;
  }

  /** A new scenario starts with its source text, not with an empty writing box. */
  private goToScenario(step: number): void {
    this.currentScenarioIndex += step;
    this.activeMobileTab = 'source';
    showFromTop(this.container);
  }

  private getCurrentScenario(): MediationScenario | null {
    if (this.currentScenarios.length === 0) return null;
    return this.currentScenarios[this.currentScenarioIndex] || this.currentScenarios[0];
  }

  private countWords(text: string): number {
    return text.trim().split(/\s+/).filter(Boolean).length;
  }

  private formatSourceText(text: string, type: 'text' | 'table' | 'chat'): string {
    if (type === 'table') {
      const lines = text.split('\n');
      return `<pre class="preformatted-source-table">${lines.map(l => this.escapeHtml(l)).join('\n')}</pre>`;
    }
    if (type === 'chat') {
      return `<blockquote class="chat-transcript-quote">${this.escapeHtml(text)}</blockquote>`;
    }
    return `<p class="source-paragraph">${this.escapeHtml(text)}</p>`;
  }

  private escapeHtml(str: string): string {
    return str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;');
  }

  private bindEvents(): void {
    // Mode tabs
    const modeTabs = this.container.querySelectorAll('.mediation-category-selector .mode-tab');
    modeTabs.forEach(tab => {
      tab.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        const mode = tab.getAttribute('data-mode') as MediationMode;
        if (mode && mode !== this.currentMode) {
          this.currentMode = mode;
          this.filterScenarios();
          this.render();
        }
      });
    });

    const modeTrack = this.container.querySelector('.mediation-category-selector') as HTMLElement | null;
    if (modeTrack) {
      ScrollAffordance.attach(modeTrack);
    }

    this.container.querySelector('.btn-start-writing')?.addEventListener('click', () => {
      this.container.querySelector<HTMLElement>('.mobile-toggle-btn[data-pane="workbench"]')?.click();
      showFromTop(this.container);
      this.container.querySelector<HTMLTextAreaElement>('#mediation-textarea')?.focus({ preventScroll: true });
    });

    // Mobile pane toggle buttons
    const mobileBtns = this.container.querySelectorAll('.mobile-toggle-btn');
    mobileBtns.forEach(btn => {
      btn.addEventListener('click', () => {
        AudioSynthesizer.play('click');
        const pane = btn.getAttribute('data-pane') as 'source' | 'workbench';
        if (pane) {
          this.activeMobileTab = pane;
          mobileBtns.forEach(b => {
            b.classList.toggle('active', b.getAttribute('data-pane') === pane);
            b.setAttribute('aria-selected', String(b.getAttribute('data-pane') === pane));
          });
          const grid = this.container.querySelector('.mediation-split-grid');
          if (grid) {
            grid.classList.toggle('show-source-mobile', pane === 'source');
            grid.classList.toggle('show-workbench-mobile', pane === 'workbench');
          }
        }
      });
    });

    // Pagination
    this.container.querySelector('.btn-prev-scenario')?.addEventListener('click', () => {
      if (this.currentScenarioIndex > 0) {
        AudioSynthesizer.play('click');
        this.goToScenario(-1);
        this.lastEvaluation = null;
        this.render();
      }
    });

    this.container.querySelector('.btn-next-scenario')?.addEventListener('click', () => {
      if (this.currentScenarioIndex < this.currentScenarios.length - 1) {
        AudioSynthesizer.play('click');
        this.goToScenario(1);
        this.lastEvaluation = null;
        this.render();
      }
    });

    // Textarea live word counter & keystrokes
    const textarea = this.container.querySelector('#mediation-textarea') as HTMLTextAreaElement | null;
    const wordBadge = this.container.querySelector('#live-word-count-badge');
    let lastKeystrokeTime = 0;

    const draftId = `mediation_${this.getCurrentScenario()?.id ?? ''}`;
    textarea?.addEventListener('input', () => {
      const text = textarea.value;
      Drafts.save(draftId, text);
      const count = this.countWords(text);
      const scenario = this.getCurrentScenario();
      if (wordBadge && scenario) {
        wordBadge.textContent = t('mediation.live_word_count', { current: count, target: askedLength(scenario) });
        const [minW, maxW] = scenario.targetWordRange;
        if (count >= minW && count <= maxW) {
          wordBadge.className = 'word-count-badge in-range';
        } else if (count > maxW) {
          wordBadge.className = 'word-count-badge over-range';
        } else {
          wordBadge.className = 'word-count-badge';
        }
      }

      // Keystroke acoustics
      const now = performance.now();
      if (now - lastKeystrokeTime >= 40) {
        lastKeystrokeTime = now;
        AudioSynthesizer.play('keystroke');
      }
    });

    // Restore an unfinished draft
    const savedDraft = Drafts.get(draftId);
    if (textarea && savedDraft) {
      textarea.value = savedDraft;
      textarea.dispatchEvent(new Event('input'));
    }

    // Keyboard shortcut inside textarea: Ctrl+Enter / Cmd+Enter evaluates
    textarea?.addEventListener('keydown', (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        this.evaluateDraft();
      }
    });

    // Evaluate button
    this.container.querySelector('#btn-evaluate')?.addEventListener('click', () => {
      this.evaluateDraft();
    });

    const overflowSlot = this.container.querySelector('.mediation-overflow-slot');
    if (overflowSlot) {
      const switchMode = (m: MediationMode) => {
        if (m === this.currentMode) return;
        this.currentMode = m;
        this.filterScenarios();
        this.lastEvaluation = null;
        this.render();
      };
      overflowSlot.appendChild(
        renderOverflowButton(t('mediation.modes_aria', undefined, 'Mediation Options'), [
          { id: 'TEXT_STREAMLINE', label: t('mediation.tab_streamline', undefined, 'Text Streamlining'), active: this.currentMode === 'TEXT_STREAMLINE', onSelect: () => switchMode('TEXT_STREAMLINE') },
          { id: 'DATA_EXPLAIN', label: t('mediation.tab_data_visuals', undefined, 'Data & Visuals'), active: this.currentMode === 'DATA_EXPLAIN', onSelect: () => switchMode('DATA_EXPLAIN') },
          { id: 'PRAGMATIC_REPAIR', label: t('mediation.tab_netiquette', undefined, 'Pragmatic Netiquette'), active: this.currentMode === 'PRAGMATIC_REPAIR', onSelect: () => switchMode('PRAGMATIC_REPAIR') },
          { id: 'SPEED_BLITZ', label: t('mediation.tab_blitz', undefined, 'Rapid Blitz'), active: this.currentMode === 'SPEED_BLITZ', onSelect: () => switchMode('SPEED_BLITZ') },
          { id: 'prev-scen', label: t('common.prev_scenario', undefined, 'Previous Scenario'), disabled: this.currentScenarioIndex === 0, onSelect: () => { this.goToScenario(-1); this.lastEvaluation = null; this.render(); } },
          { id: 'next-scen', label: t('common.next_scenario', undefined, 'Next Scenario'), disabled: this.currentScenarioIndex >= this.currentScenarios.length - 1, onSelect: () => { this.goToScenario(1); this.lastEvaluation = null; this.render(); } },
          { id: 'benchmark', label: t('mediation.model_benchmark', undefined, 'Model Benchmark'), onSelect: () => this.toggleExemplarModal() },
          {
            id: 'clear',
            label: t('mediation.clear_draft', undefined, 'Clear'),
            danger: true,
            onSelect: () => {
              if (textarea) {
                const removed = textarea.value;
                textarea.value = '';
                Drafts.clear(draftId);
                if (removed.trim()) {
                  UndoManager.register(t('mediation.draft_cleared', undefined, 'Draft cleared'), () => {
                    // Anything written since stays, after the text that comes back
                    const since = Drafts.get(draftId);
                    const restored = since.trim() ? `${removed.trimEnd()}\n${since}` : removed;
                    Drafts.save(draftId, restored);
                    if (textarea.isConnected) {
                      textarea.value = restored;
                      textarea.dispatchEvent(new Event('input'));
                    }
                  });
                }
                textarea.dispatchEvent(new Event('input'));
                const feedbackEl = this.container.querySelector('#mediation-feedback-console');
                if (feedbackEl) feedbackEl.innerHTML = '';
                textarea.focus();
              }
            },
          },
        ])
      );
    }
  }

  public handleGlobalKey(key: string): boolean {
    const activeEl = document.activeElement;
    const isInput = activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
    if (isInput) return false;

    if (key === 'ArrowLeft' && this.currentScenarioIndex > 0) {
      AudioSynthesizer.play('click');
      this.goToScenario(-1);
      this.render();
      return true;
    }
    if (key === 'ArrowRight' && this.currentScenarioIndex < this.currentScenarios.length - 1) {
      AudioSynthesizer.play('click');
      this.goToScenario(1);
      this.render();
      return true;
    }
    return false;
  }

  /**
   * Evaluates draft according to Council of Europe 2020 4-Pillar Rubric
   */
  public evaluateDraft(): MediationEvaluation | null {
    const textarea = this.container.querySelector('#mediation-textarea') as HTMLTextAreaElement | null;
    const scenario = this.getCurrentScenario();
    if (!textarea || !scenario) return null;

    const userText = textarea.value.trim();
    if (userText.length === 0) {
      AudioSynthesizer.play('alarm');
      const feedbackEl = this.container.querySelector('#mediation-feedback-console');
      if (feedbackEl) {
        feedbackEl.innerHTML = `
          <div class="feedback-error-alert" role="alert">
            ${icon('alarm', 16)} ${t('mediation.empty_draft')}
          </div>
        `;
      }
      textarea.focus();
      return null;
    }

    const evaluation = this.computeEvaluation(userText, scenario);
    this.lastEvaluation = evaluation;
    this.renderEvaluationFeedback(evaluation, scenario);
    this.container.querySelector('#mediation-feedback-console')?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });

    if (evaluation.isPassed) {
      AudioSynthesizer.play('absorb');
      // Checking the same passed answer again earns nothing more; the reward itself is in the route manifest
      if (!this.rewardedScenarios.has(scenario.id)) {
        this.rewardedScenarios.add(scenario.id);
        ProgressionEngine.recordActivity('mediation', 1);
        this.onBatchComplete?.();
      }
    } else {
      AudioSynthesizer.play('alarm');
    }

    return evaluation;
  }

  public computeEvaluation(userText: string, scenario: MediationScenario): MediationEvaluation {
    const userWords = userText.trim().split(/\s+/).filter(Boolean);
    const wordCount = userWords.length;
    const sourceWordCount = this.countWords(scenario.sourceText);
    const compressionRatio = Math.round((wordCount / (sourceWordCount || 1)) * 100);

    // 1. Fidelity Score: Key concept anchors identified
    const lowerUserText = userText.toLowerCase();
    const matchedAnchors: string[] = [];
    const missingAnchors: string[] = [];

    for (const anchor of scenario.keyAnchors) {
      const lowerAnchor = anchor.toLowerCase();
      if (lowerUserText.includes(lowerAnchor) || this.fuzzyIncludes(lowerUserText, lowerAnchor)) {
        matchedAnchors.push(anchor);
      } else {
        missingAnchors.push(anchor);
      }
    }
    const scoreFidelity = Math.round((matchedAnchors.length / (scenario.keyAnchors.length || 1)) * 100);

    // 2. Selection Score: Word count envelope adherence
    const [minWords, maxWords] = scenario.targetWordRange;
    let scoreSelection = 100;
    if (wordCount < minWords) {
      const delta = minWords - wordCount;
      scoreSelection = Math.max(10, Math.round(100 - (delta / minWords) * 70));
    } else if (wordCount > maxWords) {
      const delta = wordCount - maxWords;
      scoreSelection = Math.max(10, Math.round(100 - (delta / maxWords) * 70));
    }

    // 3. Reformulation Score: Penalize verbatim copying of source chunks
    const verbatimPenalties: string[] = [];
    let scoreReformulation = 100;
    for (const forbidden of scenario.forbiddenVerbatimChunks) {
      if (lowerUserText.includes(forbidden.toLowerCase())) {
        verbatimPenalties.push(forbidden);
        scoreReformulation -= 25;
      }
    }
    scoreReformulation = Math.max(0, Math.min(100, scoreReformulation));

    // 4. Register & Pragmatics Score: Politeness markers & netiquette linter
    const pragmaticFlags: Array<{ phrase: string; fix: string; isPositive: boolean }> = [];
    let scoreRegister = 80;

    // Discouraged toxic phrases
    const toxicPhrases = [
      { bad: 'per my last email', fix: 'just to follow up on our previous note' },
      { bad: 'per my previous email', fix: 'just to recap our Monday alignment' },
      { bad: 'as stated before', fix: 'to ensure we remain fully aligned' },
      { bad: 'obviously', fix: 'it is worth highlighting' },
      { bad: 'you forgot', fix: 'we may also want to ensure' },
      { bad: 'asap', fix: 'at your earliest convenience / by [time]' },
      { bad: 'you completely wrote this wrong', fix: 'could we perhaps consider refactoring this' },
      { bad: 'delete this whole', fix: 'it might be worth revisiting' }
    ];

    for (const item of toxicPhrases) {
      if (lowerUserText.includes(item.bad)) {
        scoreRegister -= 20;
        pragmaticFlags.push({ phrase: item.bad, fix: item.fix, isPositive: false });
      }
    }

    // Recommended politeness softeners (Brown & Levinson)
    const softeners = [
      'could we', 'would it be', 'i was wondering', 'perhaps', 'just wanted to',
      'appreciate', 'thank you', 'please let us know', 'to follow up', 'might consider'
    ];
    let softenerCount = 0;
    for (const s of softeners) {
      if (lowerUserText.includes(s)) {
        softenerCount++;
      }
    }
    if (softenerCount >= 2) {
      scoreRegister += 20;
    } else if (softenerCount === 1) {
      scoreRegister += 10;
    }
    scoreRegister = Math.max(0, Math.min(100, scoreRegister));

    // Composite Weighted Score
    const compositeScore = Math.max(0, Math.min(100, Math.round(
      scoreFidelity * 0.35 +
      scoreSelection * 0.25 +
      scoreReformulation * 0.20 +
      scoreRegister * 0.20
    )));

    // CEFR Band Award (threshold table: first matching floor wins)
    const cefrBands: ReadonlyArray<[number, Cefr]> = [
      [90, 'C2'],
      [75, 'C1'],
      [60, 'B2'],
      [45, 'B1'],
    ];
    const awardedCefr: Cefr = cefrBands.find(([min]) => compositeScore >= min)?.[1] ?? 'A2';

    // A list of keywords has almost no small words; real sentences are full of them.
    // Everyday messages lean on I, you, my and she, so those count too.
    const tokens = lowerUserText.match(/[a-z']+/g) ?? [];
    const smallWords = tokens.filter(w => /^(a|an|the|and|or|but|so|to|of|in|on|at|for|with|by|from|is|are|was|were|be|been|has|have|had|will|we|it|this|that|they|our|as|i|you|he|she|me|my|your|his|her|him|them|their|can|if|not|through|before|after)$/.test(w)).length;
    const readsAsSentences = smallWords / Math.max(1, tokens.length) >= 0.2;
    const isPassed = compositeScore >= 70 && scoreFidelity >= 60 && readsAsSentences && verbatimPenalties.length === 0;

    // Token-level Myers Diff against Exemplar Model
    const diffTokens = this.computeWordDiff(scenario.exemplarModel, userText);

    return {
      wordCount,
      compressionRatio,
      scoreFidelity,
      scoreSelection,
      scoreReformulation,
      scoreRegister,
      compositeScore,
      matchedAnchors,
      missingAnchors,
      verbatimPenalties,
      pragmaticFlags,
      diffTokens,
      awardedCefr,
      isPassed
    };
  }

  private fuzzyIncludes(text: string, anchor: string): boolean {
    const words = anchor.split(' ');
    return words.every(w => text.includes(w));
  }

  /**
   * Myers-style Word-Level Diff Tokenizer
   */
  public computeWordDiff(target: string, candidate: string): DiffWordToken[] {
    const tWords = target.trim().split(/\s+/).filter(Boolean);
    const cWords = candidate.trim().split(/\s+/).filter(Boolean);
    const m = tWords.length;
    const n = cWords.length;

    // LCS Dynamic Programming Table
    const dp = Array.from({ length: m + 1 }, () => new Int32Array(n + 1));
    for (let i = 1; i <= m; i++) {
      for (let j = 1; j <= n; j++) {
        if (tWords[i - 1].toLowerCase() === cWords[j - 1].toLowerCase()) {
          dp[i][j] = dp[i - 1][j - 1] + 1;
        } else {
          dp[i][j] = Math.max(dp[i - 1][j], dp[i][j - 1]);
        }
      }
    }

    // Backtrack to reconstruct diff tokens
    const tokens: DiffWordToken[] = [];
    let i = m;
    let j = n;

    while (i > 0 || j > 0) {
      if (i > 0 && j > 0 && tWords[i - 1].toLowerCase() === cWords[j - 1].toLowerCase()) {
        tokens.unshift({ type: 'match', value: cWords[j - 1] });
        i--;
        j--;
      } else if (j > 0 && (i === 0 || dp[i][j - 1] >= dp[i - 1][j])) {
        tokens.unshift({ type: 'insert', value: cWords[j - 1] });
        j--;
      } else if (i > 0 && (j === 0 || dp[i][j - 1] < dp[i - 1][j])) {
        tokens.unshift({ type: 'delete', value: tWords[i - 1] });
        i--;
      }
    }

    return tokens;
  }

  private renderEvaluationFeedback(evalResult: MediationEvaluation, scenario: MediationScenario): void {
    const feedbackEl = this.container.querySelector('#mediation-feedback-console');
    if (!feedbackEl) return;

    const diffHtml = evalResult.diffTokens.map(tok => {
      const escaped = this.escapeHtml(tok.value);
      if (tok.type === 'match') {
        return `<span class="diff-word-match">${escaped}</span>`;
      } else if (tok.type === 'insert') {
        return `<span class="diff-word-insert" title="${t('mediation.diff_insert_title', undefined, 'Your unique phrasing / synthesis')}">${escaped}</span>`;
      } else {
        return `<span class="diff-word-delete" title="${t('mediation.diff_delete_title', undefined, 'Omitted benchmark element')}">${escaped}</span>`;
      }
    }).join(' ');

    feedbackEl.innerHTML = `
      <div class="evaluation-result-card ${evalResult.isPassed ? 'status-passed' : 'status-revision'}">
        
        <!-- Scorecard Header -->
        <div class="evaluation-header-bar">
          <div class="verdict-group">
            <span class="verdict-icon">${evalResult.isPassed ? '✓' : '⚠'}</span>
            <span class="verdict-title">${evalResult.isPassed ? t('mediation.criteria_met', undefined, 'Mediation Criteria Met') : t('mediation.revision_recommended', undefined, 'Revision Recommended')}</span>
          </div>
          <div class="composite-score-box">
            <span class="score-number">${evalResult.compositeScore}</span>
            <span class="score-denom">/ 100</span>
          </div>
        </div>

        <!-- 4-Pillar CEFR Rubric Grid -->
        <div class="rubric-metrics-grid">
          <div class="metric-card ${evalResult.scoreFidelity >= 75 ? 'metric-good' : 'metric-warn'}">
            <span class="metric-label">${t('mediation.metric_fidelity', undefined, '1. KEY IDEAS (F)')}</span>
            <span class="metric-val">${evalResult.scoreFidelity}%</span>
            <span class="metric-desc">${t('mediation.key_concepts_count', { matched: evalResult.matchedAnchors.length, total: scenario.keyAnchors.length }, `${evalResult.matchedAnchors.length}/${scenario.keyAnchors.length} key concepts`)}</span>
          </div>
          <div class="metric-card ${evalResult.scoreSelection >= 75 ? 'metric-good' : 'metric-warn'}">
            <span class="metric-label">${t('mediation.metric_selection', undefined, '2. CONCISENESS (S)')}</span>
            <span class="metric-val">${evalResult.scoreSelection}%</span>
            <span class="metric-desc">${t('mediation.words_compression', { words: evalResult.wordCount, ratio: evalResult.compressionRatio }, `${evalResult.wordCount} words (${evalResult.compressionRatio}% size)`)}</span>
          </div>
          <div class="metric-card ${evalResult.scoreReformulation >= 75 ? 'metric-good' : 'metric-warn'}">
            <span class="metric-label">${t('mediation.metric_reformulation', undefined, '3. OWN WORDS (R)')}</span>
            <span class="metric-val">${evalResult.scoreReformulation}%</span>
            <span class="metric-desc">${evalResult.verbatimPenalties.length === 0 ? t('mediation.zero_verbatim', undefined, 'Zero verbatim leaks') : t('mediation.verbatim_leaks_count', { count: evalResult.verbatimPenalties.length }, `${evalResult.verbatimPenalties.length} leaks`)}</span>
          </div>
          <div class="metric-card ${evalResult.scoreRegister >= 75 ? 'metric-good' : 'metric-warn'}">
            <span class="metric-label">${t('mediation.metric_register', undefined, '4. TONE (A)')}</span>
            <span class="metric-val">${evalResult.scoreRegister}%</span>
            <span class="metric-desc">${t('mediation.tone_netiquette', undefined, 'Tone & Netiquette')}</span>
          </div>
        </div>

        <p class="evaluation-note">${t('mediation.scoring_note')}</p>

        <!-- Pragmatic Linter Warning / Praise -->
        ${evalResult.pragmaticFlags.length > 0 ? `
          <div class="pragmatic-linter-alert">
            <span class="alert-icon">${icon('zap', 14)}</span>
            <div class="alert-content">
              <strong>${t('mediation.pragmatic_flags', undefined, 'Tone Check:')}</strong>
              <ul>
                ${evalResult.pragmaticFlags.map(f => `
                  <li>Phrasing <code>"${this.escapeHtml(f.phrase)}"</code> reads harsh/curt. Suggestion: <em>"${this.escapeHtml(f.fix)}"</em></li>
                `).join('')}
              </ul>
            </div>
          </div>
        ` : ''}

        <!-- Verbatim Warning -->
        ${evalResult.verbatimPenalties.length > 0 ? `
          <div class="verbatim-linter-alert">
            <span class="alert-icon">⚠</span>
            <div class="alert-content">
              <strong>${t('mediation.verbatim_copy', undefined, 'Copied Directly:')}</strong> ${t('mediation.verbatim_hint', undefined, 'Try paraphrasing in your own words instead of copying:')}
              <code>${this.escapeHtml(evalResult.verbatimPenalties.join(', '))}</code>
            </div>
          </div>
        ` : ''}

        <!-- Myers Word-Level Diff Preview -->
        <div class="myers-diff-preview-box">
          <div class="diff-header-row">
            <span class="telemetry-label">${t('mediation.diff_header', undefined, 'WORD-BY-WORD COMPARISON (VS MODEL)')}</span>
            <div class="diff-legend">
              <span class="legend-chip legend-match">${t('mediation.diff_match', undefined, 'Match')}</span>
              <span class="legend-chip legend-insert">${t('mediation.diff_yours', undefined, 'Your Draft')}</span>
              <span class="legend-chip legend-delete">${t('mediation.diff_model', undefined, 'Model')}</span>
            </div>
          </div>
          <div class="diff-stream-container">
            ${diffHtml}
          </div>
        </div>

      </div>
    `;
  }

  private toggleExemplarModal(): void {
    const scenario = this.getCurrentScenario();
    if (!scenario) return;

    const modal = document.createElement('div');
    modal.className = 'completion-modal-overlay interactive';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', t('mediation.exemplar_modal_aria', undefined, 'Exemplar Mediation Benchmark'));

    modal.innerHTML = `
      <div class="completion-receipt-card exemplar-modal-card">
        <div class="telemetry-label" style="margin-bottom: 8px;">[${t('mediation.exemplar_header', { level: scenario.level }, `MODEL ANSWER · ${scenario.level}`)}]</div>
        <div class="modal-scroll-body">
          <h3 style="font-family: var(--font-mono); font-size: var(--font-body); font-weight: 700; margin-bottom: 12px; color: var(--accent-gold);">
            ${scenario.title}
          </h3>
          
          <div class="exemplar-text-box" style="background: var(--bg-surface-sunk); padding: 14px; border: 1px solid var(--border-subtle); border-radius: 6px; font-size: var(--font-h4); line-height: 1.6; margin-bottom: 16px; color: var(--ink-primary);">
            "${this.escapeHtml(scenario.exemplarModel)}"
          </div>

          ${scenario.vietnameseExplanation ? `
            <div class="vietnamese-pedagogy-box" style="background: var(--bg-surface); padding: 12px; border-left: 3px solid var(--accent-gold); margin-bottom: 4px; font-size: var(--font-body-compact); line-height: 1.5; color: var(--ink-secondary);">
              <strong>${t('mediation.pedagogy_label', undefined, 'Teaching Note (CEFR Companion 2020):')}</strong><br>
              ${this.escapeHtml(scenario.vietnameseExplanation)}
            </div>
          ` : ''}
        </div>

        <div class="apple-modal-footer">
          <button type="button" class="apple-bottom-close-btn btn-close-modal">
            ${t('common.close', undefined, 'Close')}
          </button>
        </div>
      </div>
    `;

    const closeModal = () => {
      backStack.remove('mediation-exemplar-modal');
      window.removeEventListener('keydown', onKeyDown, true);
      modal.remove();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        closeModal();
      }
    };
    window.addEventListener('keydown', onKeyDown, true);
    backStack.push('mediation-exemplar-modal', () => {
      closeModal();
      return true;
    });

    modal.addEventListener('click', (e) => {
      if (e.target === modal) {
        closeModal();
      }
    });

    modal.querySelector('.btn-close-modal')?.addEventListener('click', () => {
      AudioSynthesizer.play('click');
      closeModal();
    });

    document.body.appendChild(modal);
    (modal.querySelector('.btn-close-modal') as HTMLElement)?.focus();
  }

  public teardown(): void {
    this.lastEvaluation = null;
  }
}
