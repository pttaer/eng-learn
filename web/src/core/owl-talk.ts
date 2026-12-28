import type { RoleplayScenario } from './conversation-partner-engine';
import { mentions } from './conversation-partner-engine';
import type { TaskRoute } from './progress';
import { OWL_SCENE, type ChatLine, type TutorBrain, type TutorTone } from './ai-tutor';
import type { OwlMood } from '../utils/owl';

/**
 * One-to-one talk with Cô Cú. Without an AI model she follows a script: she asks, looks for a few words in the
 * answer, reacts, and asks the next thing. Her reactions must therefore fit any answer she did not recognise.
 */
export interface Line {
  en: string;
  vi: string;
  /** The lines this one was joined from. Each has its own recorded clip. */
  parts?: Line[];
  /** Something to answer or repeat: she always says it in English. */
  english?: boolean;
}

interface Reaction { when: string[] | 'yes' | 'no'; say: Line; mood: OwlMood }
interface Step { ask: Line; hints: string[]; reactions: Reaction[]; other: Line }
export interface TalkTopic { id: string; title: Line; steps: Step[] }

/** What she says next. `vi` is empty when a model wrote the line. */
export interface OwlTurn {
  line: Line;
  mood: OwlMood;
  hints: string[];
  /** The learner's sentence, put right. Only set when something was wrong. */
  fixed?: string;
  done: boolean;
  /** A sentence to put right. It is already in the answer box. */
  task?: string;
  /** How far the exercise is, like "2/5". */
  step?: string;
  /** A sentence with its correction, to look at together. */
  marked?: { text: string; fixed: string };
  /** Something to read first; a button brings the next turn. */
  pause?: boolean;
  /** The learner picks from `hints`, which are then in their own language. "more" when there are others to show. */
  choose?: 'more' | 'last';
  /** A lesson to open with one tap. */
  lesson?: TaskRoute;
}

export interface TalkPartner {
  open(): OwlTurn;
  /** After a turn with `pause`. */
  next?(): OwlTurn;
  /** onText gets her answer while it is being written; a script answers all at once. */
  answer(text: string, signal: AbortSignal, onText?: (soFar: string) => void): Promise<OwlTurn>;
}

const l = (en: string, vi: string): Line => ({ en, vi });
const r = (when: Reaction['when'], mood: OwlMood, en: string, vi: string): Reaction => ({ when, mood, say: l(en, vi) });

export const TALK_TOPICS: TalkTopic[] = [
  {
    id: 'day',
    title: l('Your day', 'Ngày hôm nay'),
    steps: [
      {
        ask: l('How was your day?', 'Hôm nay của em thế nào?'),
        hints: ['It was good.', 'I am tired.', 'It was busy.'],
        reactions: [
          r(['not bad'], 'happy', 'Not bad is good enough for me.', 'Không tệ là cô vui rồi.'),
          r(['not good', 'bad', 'terrible', 'tired', 'sleepy', 'boring', 'bored', 'sad', 'stressed', 'sick'], 'sad',
            'Oh no. Here is a big owl hug.', 'Ôi không. Cô ôm em một cái thật to nè.'),
          r(['busy', 'work', 'school'], 'sleepy', 'Busy, busy. Even owls take a nap.', 'Bận quá ha. Cú còn ngủ trưa nữa đó.'),
          r(['good', 'great', 'nice', 'fine', 'happy', 'okay', 'ok', 'wonderful', 'fun'], 'happy',
            'Nice! That makes me happy too.', 'Hay quá! Cô cũng vui lây.'),
        ],
        other: l('I see. Thank you for telling me.', 'Cô hiểu rồi. Cảm ơn em đã kể.'),
      },
      {
        ask: l('What did you eat today?', 'Hôm nay em ăn gì?'),
        hints: ['I had noodles.', 'I ate rice and chicken.', 'Nothing yet.'],
        reactions: [
          r(['nothing', "didn't eat", 'did not eat', 'not yet'], 'surprised', 'Nothing? Please eat something soon.', 'Chưa ăn gì á? Ăn chút gì đi em.'),
          r(['pho', 'noodle', 'rice', 'bread', 'banh mi', 'soup', 'chicken', 'beef', 'pork', 'fish', 'egg', 'eggs', 'pizza', 'fruit', 'salad'], 'love',
            'Yummy! I only had a mouse.', 'Ngon ghê! Cô chỉ có một con chuột thôi.'),
        ],
        other: l('Interesting. I only had a mouse.', 'Thú vị đó. Cô chỉ có một con chuột thôi.'),
      },
      {
        ask: l('What did you learn today?', 'Hôm nay em học được gì?'),
        hints: ['I learned some new words.', 'I learned grammar.', 'Nothing.'],
        reactions: [
          r(['nothing', "didn't", 'did not', 'not yet'], 'pout', 'Nothing? I am watching you.', 'Không học gì hả? Cô đang nhìn em đó.'),
          r(['english', 'word', 'grammar', 'vocabulary', 'speak', 'listen'], 'love', 'Good! Now I like you even more.', 'Giỏi! Giờ cô càng quý em.'),
        ],
        other: l('One small thing every day is enough.', 'Mỗi ngày một chút là đủ rồi.'),
      },
      {
        ask: l('What will you do tonight?', 'Tối nay em làm gì?'),
        hints: ['I will watch a movie.', 'I will study English.', 'I will go to bed early.'],
        reactions: [
          r(['sleep', 'bed', 'relax'], 'sleepy', 'Good plan. You sleep, I stay awake.', 'Được đó. Em ngủ, cô thức.'),
          r(['study', 'learn', 'homework', 'english', 'read'], 'love', 'Studying at night? You are half owl.', 'Học buổi tối á? Em là cú một nửa rồi.'),
          r(['game', 'movie', 'film', 'tv', 'youtube', 'phone', 'music', 'friend'], 'wink', 'Have fun! Do not stay up as late as me.', 'Chơi vui nha! Đừng thức khuya như cô.'),
        ],
        other: l('All right. Do not stay up as late as me.', 'Được rồi. Đừng thức khuya như cô nha.'),
      },
    ],
  },
  {
    id: 'food',
    title: l('Food', 'Ăn uống'),
    steps: [
      {
        ask: l('What is your favourite food?', 'Em thích ăn món gì nhất?'),
        hints: ['I love pho.', 'My favourite food is pizza.', 'I like fried chicken.'],
        reactions: [
          r(['pho', 'banh mi', 'bun cha', 'spring roll', 'com tam', 'noodle', 'rice'], 'love', 'Great taste! Please save me a bowl.', 'Gu xịn! Để dành cô một tô nha.'),
          r(['chicken'], 'surprised', 'Chicken? That could be my cousin.', 'Gà á? Có khi là họ hàng của cô đó.'),
          r(['pizza', 'burger', 'hamburger', 'cake', 'ice cream', 'chocolate'], 'happy', 'Yum! I want some too.', 'Ngon! Cô cũng muốn ăn.'),
        ],
        other: l('Sounds tasty. I want to try it.', 'Nghe ngon đó. Cô muốn ăn thử.'),
      },
      {
        ask: l('Can you cook?', 'Em biết nấu ăn không?'),
        hints: ['Yes, I can.', 'No, I cannot.', 'I can cook eggs.'],
        reactions: [
          r('no', 'wink', 'Me neither. I have wings, not hands.', 'Cô cũng không. Cô có cánh chứ đâu có tay.'),
          r(['egg', 'eggs', 'noodle', 'a little', 'a bit'], 'happy', 'That is a good start, chef.', 'Khởi đầu tốt đó, đầu bếp.'),
          r('yes', 'love', 'Wow! When is dinner?', 'Ghê ta! Chừng nào ăn tối đây?'),
        ],
        other: l('I see. I eat everything raw.', 'Cô hiểu rồi. Cô thì ăn sống hết.'),
      },
      {
        ask: l('Do you like spicy food?', 'Em có thích đồ cay không?'),
        hints: ['Yes, I love it.', 'No, I do not.', 'Only a little.'],
        reactions: [
          r('no', 'happy', 'Same here. My beak is very soft.', 'Cô cũng vậy. Mỏ cô mềm lắm.'),
          r(['a little', 'a bit', 'sometimes'], 'wink', 'A little is the smart choice.', 'Ăn chút xíu là khôn đó.'),
          r('yes', 'surprised', 'Brave! My eyes are crying already.', 'Gan quá! Cô chưa ăn đã cay mắt rồi.'),
        ],
        other: l('Good to know.', 'Cô biết rồi nha.'),
      },
      {
        ask: l('What do you drink in the morning?', 'Buổi sáng em uống gì?'),
        hints: ['I drink coffee.', 'Just water.', 'I drink milk tea.'],
        reactions: [
          r(['coffee'], 'surprised', 'Coffee! Now I know why you are awake.', 'Cà phê! Hèn gì em tỉnh dữ.'),
          r(['milk tea', 'bubble tea', 'boba'], 'love', 'Milk tea in the morning? I love you.', 'Sáng mà uống trà sữa á? Cô thương em ghê.'),
          r(['water', 'tea', 'milk', 'juice'], 'happy', 'Healthy! I am proud of you.', 'Lành mạnh đó! Cô tự hào về em.'),
        ],
        other: l('Nice. I go to sleep in the morning.', 'Hay đó. Buổi sáng là lúc cô đi ngủ.'),
      },
    ],
  },
  {
    id: 'free',
    title: l('Free time', 'Lúc rảnh'),
    steps: [
      {
        ask: l('What do you do in your free time?', 'Lúc rảnh em làm gì?'),
        hints: ['I listen to music.', 'I play games.', 'I read books.'],
        reactions: [
          r(['music', 'sing', 'guitar', 'piano'], 'happy', 'Music! I can sing too. Hoo, hoo!', 'Nhạc hả! Cô cũng biết hát. Hu, hu!'),
          r(['read', 'book', 'study', 'learn'], 'love', 'A reader! You are my favourite.', 'Thích đọc sách! Cô cưng em nhất.'),
          r(['sleep', 'nothing'], 'sleepy', 'That is my hobby too.', 'Sở thích của cô cũng vậy.'),
          r(['game', 'youtube', 'tiktok', 'facebook', 'phone', 'movie', 'film', 'tv'], 'wink', 'Do it in English, and it is homework.', 'Xem bằng tiếng Anh thì tính là bài tập nha.'),
          r(['football', 'soccer', 'badminton', 'swim', 'run', 'running', 'gym', 'sport', 'walk'], 'surprised', 'So active! I only turn my head.', 'Năng động ghê! Cô chỉ xoay cổ thôi.'),
        ],
        other: l('That sounds fun.', 'Nghe vui đó.'),
      },
      {
        ask: l('Do you have a pet?', 'Em có nuôi con gì không?'),
        hints: ['Yes, I have a dog.', 'I have a cat.', 'No, I do not.'],
        reactions: [
          r('no', 'love', 'You have me. I am enough.', 'Em có cô rồi. Vậy là đủ.'),
          r(['cat', 'cats'], 'surprised', 'A cat? Please tell it I am not food.', 'Mèo á? Nói nó cô không phải đồ ăn nha.'),
          r(['dog', 'dogs', 'puppy'], 'happy', 'A dog! Dogs are good friends.', 'Chó hả! Chó là bạn tốt đó.'),
          r(['bird', 'parrot', 'owl'], 'love', 'A bird! We are family.', 'Chim hả! Vậy là người nhà rồi.'),
        ],
        other: l('Say hello to it from me.', 'Cho cô gửi lời chào nó nha.'),
      },
      {
        ask: l('Do you like staying home or going out?', 'Em thích ở nhà hay ra ngoài?'),
        hints: ['I like staying home.', 'I like going out.', 'Both.'],
        reactions: [
          r(['both'], 'wink', 'Both! You are hard to catch.', 'Cả hai! Khó bắt em ghê.'),
          r(['home', 'inside'], 'sleepy', 'Home is best. My tree is my home.', 'Ở nhà là nhất. Nhà cô là cái cây.'),
          r(['out', 'outside'], 'happy', 'Fly away, little bird!', 'Bay đi, chim nhỏ!'),
        ],
        other: l('Fair enough.', 'Cũng hợp lý.'),
      },
      {
        ask: l('Are you a morning person or a night person?', 'Em là người của buổi sáng hay buổi đêm?'),
        hints: ['I am a night person.', 'I am a morning person.', 'I do not know.'],
        reactions: [
          r(['night', 'late', 'evening'], 'love', 'A night owl! Welcome to the club.', 'Cú đêm! Chào mừng vào hội.'),
          r(['morning', 'early'], 'sleepy', 'Good morning to you. Good night to me.', 'Chào buổi sáng em. Còn cô đi ngủ đây.'),
        ],
        other: l('Maybe you are an afternoon person.', 'Chắc em là người của buổi chiều.'),
      },
    ],
  },
  {
    id: 'travel',
    title: l('Travel', 'Du lịch'),
    steps: [
      {
        ask: l('Where do you want to travel?', 'Em muốn đi du lịch ở đâu?'),
        hints: ['I want to go to Japan.', 'I want to visit Da Lat.', 'I want to see London.'],
        reactions: [
          r(['da lat', 'dalat', 'da nang', 'danang', 'hanoi', 'ha noi', 'sapa', 'sa pa', 'hue', 'hoi an', 'phu quoc', 'nha trang', 'vung tau', 'vietnam', 'ha long'], 'love',
            'Beautiful! I can fly there tonight.', 'Đẹp lắm! Tối nay cô bay tới được luôn.'),
          r(['nowhere', 'stay home'], 'sleepy', 'Home is also a nice place.', 'Ở nhà cũng thích mà.'),
          r(['japan', 'korea', 'china', 'thailand', 'singapore', 'america', 'usa', 'london', 'england', 'paris', 'france', 'australia', 'europe', 'canada', 'new york'], 'surprised',
            'So far! My wings are tired already.', 'Xa vậy! Mới nghe cô đã mỏi cánh.'),
        ],
        other: l('Good choice. Send me a photo.', 'Chọn hay đó. Nhớ gửi cô tấm hình.'),
      },
      {
        ask: l('Do you prefer the beach or the mountains?', 'Em thích biển hay núi hơn?'),
        hints: ['I prefer the beach.', 'I prefer the mountains.', 'I like both.'],
        reactions: [
          r(['both'], 'happy', 'Both! Then you need two holidays.', 'Cả hai! Vậy cần hai kỳ nghỉ rồi.'),
          r(['beach', 'sea', 'ocean'], 'surprised', 'Careful! Wet feathers are heavy.', 'Cẩn thận nha! Lông ướt nặng lắm.'),
          r(['mountain', 'hill', 'forest'], 'love', 'Trees! That is my kind of hotel.', 'Có cây! Đúng kiểu khách sạn của cô.'),
        ],
        other: l('I will follow you anyway.', 'Đâu thì cô cũng đi theo.'),
      },
      {
        ask: l('Who do you want to go with?', 'Em muốn đi với ai?'),
        hints: ['With my family.', 'With my friends.', 'With you, Miss Owl!'],
        reactions: [
          r(['with you', 'miss owl', 'the owl'], 'love', 'Me? I will pack right now!', 'Cô á? Cô xếp đồ liền!'),
          r(['alone', 'myself', 'nobody', 'no one'], 'wink', 'Alone? I will hide in your bag.', 'Đi một mình á? Cô trốn trong túi em nha.'),
          r(['family', 'mom', 'mum', 'mother', 'dad', 'father', 'parents', 'sister', 'brother', 'wife', 'husband', 'son', 'daughter'], 'happy', 'How sweet! Family first.', 'Dễ thương ghê! Gia đình là nhất.'),
          r(['friend', 'boyfriend', 'girlfriend', 'classmate'], 'happy', 'Lucky them. And what about me?', 'Họ may ghê. Còn cô thì sao?'),
        ],
        other: l('That will be a fun trip.', 'Chuyến đi vui cho coi.'),
      },
      {
        ask: l('What will you pack first?', 'Em sẽ xếp món gì vào túi trước?'),
        hints: ['My phone.', 'Some clothes.', 'My passport.'],
        reactions: [
          r(['phone', 'charger', 'laptop', 'camera'], 'wink', 'Of course. I live in your phone.', 'Dĩ nhiên. Cô sống trong điện thoại em mà.'),
          r(['passport', 'money', 'ticket', 'wallet'], 'happy', 'Smart. You are ready to go.', 'Khôn đó. Vậy là đi được rồi.'),
          r(['clothes', 'shirt', 'jacket', 'shoes', 'dress'], 'happy', 'Good. I wear the same coat every day.', 'Được đó. Cô thì ngày nào cũng một bộ lông.'),
        ],
        other: l('Do not forget your English.', 'Đừng quên mang theo tiếng Anh nha.'),
      },
    ],
  },
  {
    id: 'english',
    title: l('Learning English', 'Học tiếng Anh'),
    steps: [
      {
        ask: l('Why are you learning English?', 'Vì sao em học tiếng Anh?'),
        hints: ['For my job.', 'I want to travel.', 'I have an exam.'],
        reactions: [
          r(['job', 'work', 'career', 'company', 'money'], 'happy', 'Great. Your boss will be surprised.', 'Tốt. Sếp em sẽ bất ngờ cho coi.'),
          r(['travel', 'trip', 'abroad', 'country'], 'happy', 'Good. You can ask for directions.', 'Hay đó. Khỏi lo lạc đường.'),
          r(['exam', 'test', 'school', 'university', 'ielts', 'toeic'], 'pleased', 'We will beat that exam together.', 'Cô với em cùng hạ bài thi đó.'),
          r(['movie', 'film', 'music', 'song', 'game', 'friend', 'fun'], 'love', 'Learning for fun is the best way.', 'Học vì vui là cách hay nhất.'),
        ],
        other: l('That is a good reason.', 'Lý do hay đó.'),
      },
      {
        ask: l('Which part is hard for you?', 'Em thấy phần nào khó?'),
        hints: ['Speaking is hard.', 'Listening.', 'I forget new words.'],
        reactions: [
          r(['speak', 'talk', 'pronunciation'], 'love', 'But you are speaking with me now!', 'Nhưng em đang nói chuyện với cô nè!'),
          r(['listen', 'hear'], 'wink', 'Tap me, and I will say it again.', 'Chạm vào cô, cô nói lại cho nghe.'),
          r(['grammar', 'tense'], 'unimpressed', 'Grammar? It is afraid of me.', 'Ngữ pháp á? Nó sợ cô đó.'),
          r(['word', 'vocabulary', 'remember', 'forget'], 'happy', 'See a word many times, and it stays.', 'Gặp một từ nhiều lần là nhớ thôi.'),
          r(['everything', 'all'], 'sad', 'Everything? Then we go slowly.', 'Khó hết luôn hả? Vậy mình đi từ từ.'),
        ],
        other: l('We can work on it together.', 'Cô với em cùng luyện nha.'),
      },
      {
        ask: l('Do you practise every day?', 'Ngày nào em cũng luyện chứ?'),
        hints: ['Yes, every day.', 'No, not every day.', 'Sometimes.'],
        reactions: [
          r('no', 'pout', 'No? I know where you live.', 'Không hả? Cô biết nhà em đó.'),
          r(['sometimes', 'often', 'usually'], 'wink', 'Five minutes a day. That is my offer.', 'Mỗi ngày năm phút. Cô chỉ xin vậy thôi.'),
          r('yes', 'love', 'Every day? You are amazing.', 'Ngày nào cũng luyện á? Em đỉnh ghê.'),
        ],
        other: l('Five minutes a day is enough.', 'Mỗi ngày năm phút là đủ.'),
      },
      {
        ask: l('Tell me an English word you love.', 'Nói cô nghe một từ tiếng Anh em thích.'),
        hints: ['I love the word "sunshine".', 'Butterfly.', 'Owl!'],
        reactions: [
          r(['owl'], 'love', 'Owl! You really know my heart.', 'Owl! Em hiểu lòng cô ghê.'),
        ],
        other: l('Lovely. I will keep that word.', 'Dễ thương ghê. Cô giữ từ đó nha.'),
      },
    ],
  },
];

const HELLO: Record<TutorTone, Line> = {
  gentle: l('Hi! It is nice to see you.', 'Chào em! Gặp em cô vui ghê.'),
  snark: l('Oh, look who is here.', 'Ủa, ai đây ta.'),
};
const BYE: Record<TutorTone, Line> = {
  gentle: l('That was a nice talk. See you soon!', 'Nói chuyện vui ghê. Hẹn gặp em nha!'),
  snark: l('Not bad. Come back before I miss you.', 'Cũng được. Quay lại sớm kẻo cô nhớ.'),
};
const FIX_INTRO: Record<TutorTone, Line> = {
  gentle: l('Almost! Say:', 'Gần đúng rồi! Nói là:'),
  snark: l('Ouch, my ears. Say:', 'Ui, tai cô. Nói là:'),
};
const ENGLISH_PLEASE = l('In English, please! You can do it.', 'Nói tiếng Anh nha! Em làm được mà.');
/** A model did not answer, so she goes on with her own questions. */
export const TIRED = l('My head is tired. Let me ask you something easy.', 'Đầu cô hơi mệt. Để cô hỏi em câu dễ nha.');
const AGAIN = l('Sure, once more.', 'Được, cô nói lại nè.');

/** Things people say to her whatever the question was. */
const ANYTIME: Reaction[] = [
  r(['i love you', 'i like you', 'you are cute', "you're cute", 'so cute'], 'love', 'Stop it, my cheeks are red.', 'Thôi mà, cô đỏ mặt rồi nè.'),
  r(['how are you', 'and you', 'what about you'], 'sleepy', 'Me? A little sleepy, like every owl.', 'Cô hả? Hơi buồn ngủ, cú nào chẳng vậy.'),
  r(['who are you', 'your name'], 'wink', 'I am Miss Owl, your teacher.', 'Cô là Cô Cú, cô giáo của em.'),
];

const YES = ['yes', 'yeah', 'yep', 'sure', 'of course', 'i do', 'i can', 'i have', 'every day', 'a lot', 'love it', 'like it'];
const NO = ['no', 'nope', 'not', "don't", "can't", 'cannot', "haven't", "didn't", 'never'];
const VIETNAMESE = /[ăâđêôơưàáảãạằắẳẵặầấẩẫậèéẻẽẹềếểễệìíỉĩịòóỏõọồốổỗộờớởỡợùúủũụừứửữựỳýỷỹỵ]/i;
/** Dishes, places and names keep their marks inside an English sentence. */
const ENGLISH_WORD = /(?:^|[^\p{L}])(i|my|the|a|is|am|are|was|it|to|in|with|like|love|want|have|had|ate|eat|go|yes|no|and)(?!\p{L})/iu;

const PAST: Record<string, string> = {
  go: 'went', eat: 'ate', see: 'saw', buy: 'bought', have: 'had', do: 'did', drink: 'drank', meet: 'met',
  watch: 'watched', play: 'played', study: 'studied', learn: 'learned', cook: 'cooked', work: 'worked', stay: 'stayed',
};
const VERBS = Object.keys(PAST).join('|');
const TIME = '(?:yesterday|last (?:night|week|month|year|weekend))';
/** "Yesterday I go...", and "I go... yesterday." as long as the sentence has no second clause of its own. */
const PAST_FIRST = new RegExp(`(\\b${TIME},? )I (${VERBS})\\b`, 'gi');
const PAST_LAST = new RegExp(`^I (${VERBS.replace('have|do|', '')})\\b((?:(?!\\b(?:I|that|what|which|who|because|but)\\b).)* ${TIME}[.!]?)$`, 'gi');
const AGE = '(\\d+|(?:twenty|thirty|forty|fifty)(?:[- ]\\w+)?|\\w+teen|ten|eleven|twelve)';
/** Mistakes that are wrong in every sentence they appear in, so she never corrects good English. */
const FIXES: Array<[RegExp, string | ((...m: string[]) => string)]> = [
  [/\bI(?: am|'m) agree\b/gi, 'I agree'],
  [/\bI very (like|love|want|enjoy|hate)\b/gi, 'I really $1'],
  [new RegExp(`\\bI have ${AGE} years old\\b`, 'gi'), 'I am $1 years old'],
  [/\b(he|she) don'?t\b/gi, "$1 doesn't"],
  [/(^|[,.] |\b(?:but|and|because|so) )I (?:no|not) (like|want|know|have|think|understand)\b/gi, "$1I don't $2"],
  [/\b(can|must|should) to (?=[a-z])/gi, '$1 '],
  [/\bgo to home\b/gi, 'go home'],
  [/\bwent to home\b/gi, 'went home'],
  [/\b(listen|listening|listened) (music|songs|podcasts)\b/gi, '$1 to $2'],
  [/\bmore better\b/gi, 'better'],
  [/\bI like (eat|play|read|watch|listen|cook|swim|learn|go)\b(?! ?ing)/gi, 'I like to $1'],
];

/** The sentence with well-known mistakes put right, or null when she sees none. She does not check anything else. */
export function fixCommonMistakes(sentence: string): string | null {
  const before = sentence.replace(/[‘’]/g, "'");
  let after = before;
  for (const [wrong, right] of FIXES) after = after.replace(wrong, right as string);
  after = after.replace(PAST_FIRST, (_m, time: string, verb: string) => `${time}I ${PAST[verb.toLowerCase()]}`)
    .replace(PAST_LAST, (_m, verb: string, rest: string) => `I ${PAST[verb.toLowerCase()]}${rest}`);
  if (after === before) return null;
  return after.charAt(0).toUpperCase() + after.slice(1);
}

const matches = (text: string, when: Reaction['when']): boolean =>
  (when === 'yes' ? YES : when === 'no' ? NO : when).some(k => mentions(text, k));
export const joinLines = (...lines: Array<Line | undefined>): Line => {
  const said = lines.filter((x): x is Line => !!x);
  return { en: said.map(x => x.en).join(' '), vi: said.map(x => x.vi).join(' '), parts: said.flatMap(x => x.parts ?? [x]) };
};
export const inEnglish = (line: Line): Line => ({ ...line, english: true });

/** What she says aloud. Mixed: reactions and explanations in Vietnamese, questions in English. */
export function spokenParts(line: Line, mixed: boolean): Array<{ text: string; lang: 'en' | 'vi' }> {
  return (line.parts ?? [line]).map(x => ((mixed || x.vi === x.en) && !x.english && x.vi ? { text: x.vi, lang: 'vi' as const } : { text: x.en, lang: 'en' as const }));
}

const SENTENCE_END = /([.!?…]["'”’)]*)\s+(?=["“]?\p{Lu})/gu;

/** The part of an answer still being written that is whole sentences: a next one has begun. */
export function wholeSentences(soFar: string): string {
  let end = 0;
  for (const m of soFar.matchAll(SENTENCE_END)) end = m.index! + m[0].length;
  return soFar.slice(0, end);
}

/** How to read a model's words. One voice for both languages reads a mixed sentence in one go; others need it split. */
export function modelParts(text: string, oneVoice: boolean): Array<{ text: string; lang: 'en' | 'vi' }> {
  if (!oneVoice) return spokenParts({ en: text, vi: '', parts: splitLanguages(text) }, true);
  return text.replace(SENTENCE_END, '$1\n').split('\n').filter(x => /\p{L}/u.test(x))
    .map(x => ({ text: x.trim(), lang: splitLanguages(x).some(p => !p.english) ? 'vi' as const : 'en' as const }));
}

/** Every line of the scripted talk that never changes, for the recorded clips. */
export const talkLines = (): Line[] => [
  ...[HELLO, BYE, FIX_INTRO].flatMap(x => Object.values(x)), ENGLISH_PLEASE, AGAIN, TIRED, ...ANYTIME.map(x => x.say),
  ...TALK_TOPICS.flatMap(topic => topic.steps.flatMap(s => [inEnglish(s.ask), ...s.reactions.map(x => x.say), s.other])),
];

const TOPICS_KEY = 'eng_owl_topics';
/** The topic she has not used for the longest time, so the same talk does not start every day. */
export function nextTopic(): TalkTopic {
  let used: unknown = [];
  try { used = JSON.parse(localStorage.getItem(TOPICS_KEY) ?? '[]'); } catch { /* start again from the first */ }
  const order = Array.isArray(used) ? used : [];
  return [...TALK_TOPICS].sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id))[0];
}
export function rememberTopic(id: string): void {
  try {
    const used = JSON.parse(localStorage.getItem(TOPICS_KEY) ?? '[]');
    localStorage.setItem(TOPICS_KEY, JSON.stringify([...(Array.isArray(used) ? used.filter(x => x !== id) : []), id]));
  } catch { /* storage is full: she only repeats a topic sooner */ }
}

/** Follows one topic from the list above. */
export class ScriptedPartner implements TalkPartner {
  private step: number;

  constructor(private topic: TalkTopic, private tone: TutorTone, private greet = true, startStep = 0) {
    this.step = Math.max(0, Math.min(startStep, topic.steps.length));
  }

  public get currentStep(): number {
    return this.step;
  }

  open(): OwlTurn {
    const first = this.topic.steps[this.step];
    if (!first) return { line: BYE[this.tone], mood: this.tone === 'snark' ? 'shy' : 'hug', hints: [], done: true };
    return {
      line: joinLines(this.greet && this.step === 0 ? HELLO[this.tone] : undefined, inEnglish(first.ask)),
      mood: this.tone === 'snark' ? 'unimpressed' : 'cheer',
      hints: first.hints,
      done: false,
    };
  }

  async answer(text: string): Promise<OwlTurn> {
    const step = this.topic.steps[this.step];
    if (!step) return { line: BYE[this.tone], mood: this.tone === 'snark' ? 'shy' : 'hug', hints: [], done: true };
    const stay = (line: Line, mood: OwlMood): OwlTurn => ({ line: joinLines(line, inEnglish(step.ask)), mood, hints: step.hints, done: false });
    if (VIETNAMESE.test(text) && !ENGLISH_WORD.test(text)) return stay(ENGLISH_PLEASE, 'surprised');
    if (['say again', 'again please', 'repeat', 'pardon', "don't understand", 'do not understand'].some(k => mentions(text, k))) return stay(AGAIN, 'wink');

    const fixed = fixCommonMistakes(text) ?? undefined;
    const heard = fixed ?? text;
    const reaction = ANYTIME.find(x => matches(heard, x.when)) ?? step.reactions.find(x => matches(heard, x.when));
    const next = this.topic.steps[++this.step];
    const intro = FIX_INTRO[this.tone];
    const shown = fixed && (/[.!?]$/.test(fixed) ? fixed : `${fixed}.`);
    const correction = shown ? joinLines(intro, { en: shown, vi: shown, english: true }) : undefined;
    return {
      line: joinLines(correction, reaction?.say ?? step.other, next ? inEnglish(next.ask) : BYE[this.tone]),
      // She says goodbye with a hug, or with a shy look when she plays tough
      mood: !next ? (this.tone === 'snark' ? 'shy' : 'hug') : fixed && this.tone === 'snark' ? 'unimpressed' : reaction?.mood ?? 'pleased',
      hints: next?.hints ?? [],
      fixed,
      done: !next,
    };
  }
}

/** Examples work better than rules on a small model. */
const MIXED_ANSWER = 'The student is Vietnamese. First react to what they said like a close friend, in one short Vietnamese sentence ' +
  '(she calls herself "cô" and the student "em"; never translate or repeat their English), then ask one short question in English. ' +
  'Only when the student speaks Vietnamese, she also tells them how to say it in English. Examples:\n' +
  'Student: I like dogs. Miss Owl: Cô cũng mê chó lắm, mà nó hay sủa cô. Do you have a dog?\n' +
  'Student: I am busy today. Miss Owl: Bận mà vẫn ghé cô, thương ghê. What are you working on?\n' +
  'Student: Em đói bụng. Miss Owl: Đói thì ăn đi em! Câu đó nói là "I am hungry". What do you want to eat?\n';

/** One answer in two languages, cut where the language changes, so each voice reads its own. English in quotes counts. */
export function splitLanguages(text: string): Line[] {
  const parts: Line[] = [];
  for (const piece of text.match(/["“][^"“”]+["”][.,!?]*|[^".!?“”]+[.!?]*/g) ?? []) {
    const words = piece.match(/\p{L}+/gu);
    if (!words) continue;
    const said = piece.trim();
    const english = words.filter(w => VIETNAMESE.test(w)).length < 0.3 * words.length;
    const last = parts[parts.length - 1];
    if (last && !!last.english === english) last.en = last.vi = `${last.en} ${said}`;
    else parts.push({ en: said, vi: said, english });
  }
  return parts;
}

/** Talks through a real model. She has no script then, so there are no hints, translations or ending. */
export class ModelPartner implements TalkPartner {
  private lines: ChatLine[] = [];
  private resumed: boolean;

  /** @param mixed she reacts in Vietnamese and asks in English */
  constructor(private brain: TutorBrain, private tone: TutorTone, level: string, mixed = false, initialLines: ChatLine[] = []) {
    const cleaned = initialLines.filter(l => l.text.trim() !== '');
    this.resumed = cleaned.length > 0;
    const opening = joinLines(HELLO[tone], TALK_TOPICS[0].steps[0].ask).en;
    this.lines = this.resumed ? [...cleaned] : [{ who: 'partner', text: opening }];
    const sceneOpening = this.lines.find(l => l.who === 'partner')?.text ?? opening;
    brain.startScene({
      id: OWL_SCENE,
      cefrLevel: level,
      title: 'Talk with Miss Owl',
      setting: `A friendly one-to-one chat. Miss Owl is ${tone === 'snark' ? 'a teasing, sarcastic but kind' : 'a warm and gentle'} owl who teaches English. ${mixed ? MIXED_ANSWER : 'If the student speaks Vietnamese, say in English how to put it, and answer in English.'}`,
      partnerRole: 'owl teacher called Miss Owl',
      learnerRole: 'student',
      learnerGoal: 'Practise everyday small talk.',
      phraseBox: [],
      maxTurns: 0,
      openingPartnerLine: sceneOpening,
      dialogueScript: [],
    } as RoleplayScenario);
  }

  open(): OwlTurn {
    if (this.resumed) {
      const lastPartner = [...this.lines].reverse().find(l => l.who === 'partner')?.text ?? joinLines(HELLO[this.tone], TALK_TOPICS[0].steps[0].ask).en;
      return { line: { en: lastPartner, vi: '', parts: splitLanguages(lastPartner) }, mood: 'happy', hints: [], done: false };
    }
    return { line: joinLines(HELLO[this.tone], inEnglish(TALK_TOPICS[0].steps[0].ask)), mood: 'happy', hints: TALK_TOPICS[0].steps[0].hints, done: false };
  }

  prepare(signal: AbortSignal): Promise<void> {
    return this.brain.prepare(this.lines, signal);
  }

  /** She asked something else after a failed answer. It takes the place of her last line, as turns must alternate. */
  moveOn(line: string): void {
    this.lines[this.lines.length - 1] = { who: 'partner', text: line };
  }

  async answer(text: string, signal: AbortSignal, onText: (soFar: string) => void = () => {}): Promise<OwlTurn> {
    const lines: ChatLine[] = [...this.lines, { who: 'learner', text }];
    const reply = await this.brain.reply(lines, onText, signal);
    if (!reply) throw new Error('empty answer');
    this.lines = [...lines, { who: 'partner', text: reply }];
    const fixed = fixCommonMistakes(text) ?? undefined;
    return { line: { en: reply, vi: '', parts: splitLanguages(reply) }, mood: fixed ? 'wink' : 'happy', hints: [], fixed, done: false };
  }
}
