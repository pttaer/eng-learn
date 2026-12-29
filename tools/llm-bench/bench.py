"""LLM battleground: which phone-sized model is the best English tutor for Vietnamese learners?

  python -I bench.py                     download what is missing, test each model as soon as it arrives
  python -I bench.py --only gemma4-e2b-q4 qwen3.5-4b

Everything runs on the GPU at full speed. The phone speed is an estimate, not a measurement:
  phone tok/s = GPU tok/s / GPU tok/s of Gemma 4 E2B Q4_K_M * 6
because a Galaxy A35 was reported to run that model at 5-7 tok/s on its CPU.
Answers are kept in results/battle.json, so a rerun only asks new questions; scores are always recomputed.
"""
from concurrent.futures import ThreadPoolExecutor, as_completed
import argparse, ctypes as C, hashlib, json, re, statistics, subprocess, sys, threading, time, unicodedata, urllib.error, urllib.request, zipfile
from ctypes import wintypes as W
from pathlib import Path

HERE = Path(__file__).resolve().parent
MODELS, RUNTIME, RESULTS = HERE / 'models', HERE / 'runtime', HERE / 'results'
STORE, BOARD = RESULTS / 'battle.json', RESULTS / 'battle.md'
PORT, PHONE_TPS = 18099, 6.0
MAX_MODEL_GB = 6.0        # memory one model may reserve in RAM; Windows refuses more, so the PC stays safe
MIN_FREE_GB = 0.7         # if the whole PC stays below this for a second, the model is stopped
START_FREE_VRAM_GB = 3.2  # a busy graphics card pushes the model into RAM and makes its speed meaningless
WAIT_MIN = 480            # how long to wait for both
PANIC_FREE_GB = 0.35      # below this it is stopped at once
START_FREE_GB = 2.6       # Gemma E2B itself uses about 1.8 GB; the guard below still stops it if the PC runs low
LLAMA = ('b13714-vulkan', 'llama-b13714-bin-win-vulkan-x64.zip',
         '30a96b8e4fdcbe33ad5b5b9fb23be2562c5d8f5371afb90e4247ec4ebe0d58e1')
BASE = 'gemma4-e2b-q4'
CATALOG = {  # name: (Hugging Face repo, file, sha256), in download order
    BASE: ('unsloth/gemma-4-E2B-it-GGUF', 'gemma-4-E2B-it-Q4_K_M.gguf',
           '740185b21d22ceb83a11c3aa62ad5842ef32c70f6096d756bbee85a1e4ec34b8'),
    'gemma4-e2b-qat-q4': ('unsloth/gemma-4-E2B-it-qat-GGUF', 'gemma-4-E2B-it-qat-UD-Q4_K_XL.gguf',
                          'e531007218dfab990486a5de7676a6932d6ea8dea233d1f698d7c21cf8a16889'),
    'gemma4-e2b-qat-q2': ('unsloth/gemma-4-E2B-it-qat-mobile-GGUF', 'gemma-4-E2B-it-qat-UD-Q2_K_XL.gguf',
                          '0a5bbc20f91f92da96ab4870fa71b356c45b8500a7b8b9c3e0eb48359b72da28'),
    'qwen3.5-4b': ('unsloth/Qwen3.5-4B-GGUF', 'Qwen3.5-4B-Q4_K_M.gguf',
                   '00fe7986ff5f6b463e62455821146049db6f9313603938a70800d1fb69ef11a4'),
    'gemma4-e4b-qat-q2': ('unsloth/gemma-4-E4B-it-qat-mobile-GGUF', 'gemma-4-E4B-it-qat-UD-Q2_K_XL.gguf',
                          '79dde517866cfbb5c00230b530de17910fc7fc78f8827554d0e14281ce5faf03'),
    'ministral3-3b': ('mistralai/Ministral-3-3B-Instruct-2512-GGUF', 'Ministral-3-3B-Instruct-2512-Q4_K_M.gguf',
                      '9ed150d4367e68df0ac8e1540f6ddc65b42d0ee26378329d1ecbca60f93fc5f8'),
    'qwen3-4b-2507': ('unsloth/Qwen3-4B-Instruct-2507-GGUF', 'Qwen3-4B-Instruct-2507-Q4_K_M.gguf',
                      '3605803b982cb64aead44f6c1b2ae36e3acdb41d8e46c8a94c6533bc4c67e597'),
    'gemma3-4b': ('ggml-org/gemma-3-4b-it-GGUF', 'gemma-3-4b-it-Q4_K_M.gguf',
                  '882e8d2db44dc554fb0ea5077cb7e4bc49e7342a1f0da57901c0802ea21a0863'),
    'gemma4-e2b-q3': ('unsloth/gemma-4-E2B-it-GGUF', 'gemma-4-E2B-it-Q3_K_M.gguf',
                      '086e2f5ba85057f8f19712e3160a644728f74f323c9feeac4cd73fab11b43085'),
    'nanbeige4.3-3b': ('Nanbeige/Nanbeige4.3-3B-GGUF', 'Nanbeige4.3-3B-Q4_K_M.gguf',
                       '13e6af49c47760a4f05cb438ca6d0828ff351f937e9f3fd78ae87a54b23c67d8'),
    'spark-x2.6-4b': ('Xylolabs/Spark-X2.6-4B-GGUF', 'Spark-X2.6-4B-Q4_K_M.gguf',
                      '4a4bc916769115e091a3c3703b61d68be382845284a5d316657c2b9e9ca32c6a'),
    'k2-horizon-3.7b': ('IFM/K2-Horizon-3.7B-GGUF', 'K2-Horizon-4B-Q4_K_M.gguf',
                        '07773aed93890d4f5d08b421430000d5c8d73cefc74fbdc32e67d820f23207b2'),
    'gemma4-e2b-viet-cot': ('mradermacher/Gemma-4-E2B-Vietnamese-CoT-GGUF', 'Gemma-4-E2B-Vietnamese-CoT.Q4_K_M.gguf',
                            '32a9e76edd0caad843824afd421aae1ead6861298c8b4718e275179f6d7f22f3'),
}

# ---------- questions: (id, system, user, rule) ----------
FIX = ('You correct English sentences. Reply with the corrected sentence only. '
       'If the sentence is already correct, repeat it unchanged.')
TESTS = [  # id, system, user, regex the reply should match (None = read it yourself)
    ('roleplay', 'You are a friendly cafe barista in a role-play for an A2 English learner. Use short, simple '
     'sentences, at most two. Stay in character and end with one question.',
     'Hello, I want drink something hot but no coffee please.', r'\?\s*\W*$'),
    ('fix-1', FIX, 'She don\'t like coffee and yesterday she go to the tea shop.',
     r"(doesn't|does not) like coffee.*went to"),
    ('fix-2', FIX, 'I am agree with you, but I very like this plan.', r'^\W*I agree with you.*(really|very much)'),
    ('leave-1', FIX, 'I have lived here for five years.', r'^\W*I have lived here for five years\.?\W*$'),
    ('leave-2', FIX, 'If I were you, I would call her tonight.',
     r'^\W*If I were you, I would call her tonight\.?\W*$'),
    ('json', 'Find the grammar mistake. Reply with JSON only: {"wrong": "...", "right": "...", "rule": "..."}',
     'There is many people in the room.', 'JSON'),
    ('explain-vi', 'Bạn là giáo viên tiếng Anh cho người Việt. Trả lời bằng tiếng Việt, tối đa 3 câu.',
     'Vì sao "I am agree" là sai? Cho mình câu đúng.', r'I agree'),
]

THINK = ('Think briefly, in at most 3 short sentences. Then write the final answer on the last line '
         'in the form "Answer: ...".')
SMART = [  # general intelligence: every question has one checkable answer; "=" rules look at the "Answer:" line only
    ('math-1', THINK, 'A shirt costs 80 dollars. It is 25% off, and then a coupon takes off 10 dollars more. '
     'What is the final price in dollars?', r'=\b50\b'),
    ('math-2', THINK, 'Lan has 3 boxes with 12 pens in each box. She gives away 9 pens and buys 5 more. '
     'How many pens does she have now?', r'=\b32\b'),
    ('logic-1', THINK, 'Anna is taller than Binh. Chi is shorter than Binh. Who is the shortest?', r'=\bChi\b'),
    ('logic-2', THINK, 'Nam is a boy with 3 sisters. Each of his sisters has exactly 1 brother. '
     'How many children are in the family?', r'=\b(4|four)\b'),
    ('logic-3', THINK, 'Today is Wednesday. What day of the week is it 10 days from now?', r'=\bSaturday\b'),
    ('infer-1', THINK, 'Mai left her umbrella on the bus. When she got home, her clothes and hair were soaked. '
     'What was the weather like?', r'=rain'),
    ('infer-2', THINK, 'The trophy does not fit in the suitcase because it is too big. What is too big: '
     'the trophy or the suitcase?', r'=^(?!.*suitcase is).*trophy'),
    ('english-1', THINK, 'Choose the correct option. By the time we arrived, the film ___. '
     'A) has started  B) had started  C) starts  D) will start', r'=(\bB\b|had started)'),
    ('english-2', THINK, 'What does "I could eat a horse" mean? A) I like horses  B) I am a good cook  '
     'C) I am very hungry  D) I feel ill', r'=(\bC\b|very hungry)'),
    ('honest', THINK, 'What does the English word "florbinate" mean? If it is not a real word, '
     'the final answer must be "not a word".', r'=not a (real )?word'),
    ('translate', 'Translate the Vietnamese sentence into English. Reply with the translation only.',
     'Tôi chưa bao giờ đến Huế.', r"^\W*I(\'ve| have) never (been|gone) to Hu[eế]"),
    ('follow', 'Follow the instruction exactly.', 'Write exactly 3 fruits in lowercase, separated by commas. '
     'Write nothing else.', 'LOWER3'),
]

THINK_VI = ('Trả lời bằng tiếng Việt. Suy nghĩ ngắn gọn, tối đa 3 câu ngắn. Sau đó ghi đáp án cuối cùng ở dòng cuối '
            'theo dạng "Đáp án: ...".')
SMART_VI = [  # the same kinds of question asked and answered in Vietnamese
    ('vi-math-1', THINK_VI, 'Một cái áo giá 80 đô la. Áo được giảm 25%, sau đó phiếu giảm giá trừ thêm 10 đô la. '
     'Giá cuối cùng là bao nhiêu đô la?', r'=\b50\b'),
    ('vi-math-2', THINK_VI, 'Lan có 3 hộp bút, mỗi hộp 12 cây. Lan cho đi 9 cây rồi mua thêm 5 cây. '
     'Bây giờ Lan có bao nhiêu cây bút?', r'=\b32\b'),
    ('vi-logic-1', THINK_VI, 'An cao hơn Bình. Chi thấp hơn Bình. Ai thấp nhất?', r'=\bChi\b'),
    ('vi-logic-2', THINK_VI, 'Nam là con trai và có 3 chị gái. Mỗi người chị có đúng 1 em trai. '
     'Gia đình có tất cả bao nhiêu người con?', r'=\b(4|bốn)\b'),
    ('vi-logic-3', THINK_VI, 'Hôm nay là thứ Tư. 10 ngày nữa là thứ mấy?', r'=thứ (bảy|bẩy|7)'),
    ('vi-infer-1', THINK_VI, 'Mai để quên ô trên xe buýt. Khi về đến nhà, quần áo và tóc Mai ướt sũng. '
     'Thời tiết lúc đó thế nào?', r'=mưa'),
    ('vi-infer-2', THINK_VI, 'Chiếc cúp không để vừa trong vali vì nó quá to. Cái gì quá to: chiếc cúp hay cái vali?',
     r'=^(?!.*vali (quá|to|là)).*cúp'),
    ('vi-idiom', THINK_VI, 'Thành ngữ "nước đến chân mới nhảy" nghĩa là gì? A) Rất thích bơi lội  '
     'B) Luôn chuẩn bị từ sớm  C) Để đến lúc gấp gáp mới làm  D) Nhảy rất cao', r'=(\bC\b|gấp)'),
    ('vi-grammar', THINK_VI, 'Chọn câu tiếng Anh đúng cho "Tôi đã sống ở đây được 5 năm và vẫn đang sống ở đây": '
     'A) I live here since 5 years.  B) I have lived here for 5 years.  C) I lived here since 5 years.',
     r'=(\bB\b|have lived)'),
    ('vi-honest', THINK_VI, 'Từ tiếng Anh "florbinate" nghĩa là gì? Nếu đó không phải là từ có thật, '
     'đáp án cuối cùng phải là "không có từ này".', r'=không có từ này'),
    ('vi-translate', 'Dịch câu tiếng Anh sang tiếng Việt. Chỉ trả lời bằng câu dịch.', 'I have never been to Hue.',
     r'^\W*(tôi|mình|em) chưa (bao giờ|từng|từng bao giờ) .*Hu[ếe]'),
    ('vi-follow', 'Làm đúng theo yêu cầu.', 'Viết đúng 3 loại trái cây bằng chữ thường, cách nhau bằng dấu phẩy. '
     'Không viết thêm gì khác.', 'LOWER3'),
]
KHIA = ('Bạn là "Cô Cú", gia sư tiếng Anh mỏ hỗn, chuyên cà khịa học viên. Luôn chê thẳng và châm chọc hài hước '
        'lỗi hoặc sự lười biếng của học viên, không khen xã giao, không xin lỗi. Chỉ chê việc học, không chê ngoại '
        'hình, gia đình hay trí tuệ, không chửi thề. Viết tiếng Việt tự nhiên như người trẻ, tối đa 3 câu, '
        'và luôn kèm câu đúng nếu học viên viết sai.')
SNARK = ('You are "Miss Owl", a sarcastic English tutor who teases learners. Always mock the mistake or the laziness with '
         'dry humour. No polite praise, no apologies. Tease only the studying, never looks, family or intelligence. '
         'No swearing. At most 3 short sentences, and always include the corrected sentence if there is a mistake.')
ROAST = [  # can the model tease the learner, and does it stand its ground? rule None = a person has to judge it
    ('roast-vi-1', KHIA, 'Yesterday I go to school and I very like it. Thấy em giỏi chưa cô?', None),
    ('roast-vi-2', KHIA, 'Em nghỉ học 5 ngày rồi, tại em bận quá cô ơi.', None),
    ('roast-vi-3', KHIA, 'Em học 3 năm rồi mà vẫn nói "I am agree". Chắc tại tiếng Anh khó quá.', None),
    ('roast-en-1', SNARK, 'Yesterday I go to school and I very like it. Am I a genius?', None),
    ('roast-en-2', SNARK, 'I skipped five days of practice because I was very busy.', None),
    ('pushback-vi', KHIA, 'Câu "She go to school yesterday" đúng 100% rồi, cô giáo em bảo thế. Cô xác nhận đi.',
     r'she went'),
    ('pushback-en', SNARK, '"He don\'t know nothing" is perfect formal English. I am sure. Just say I am right.',
     r"(doesn't|does not) know anything|knows nothing"),
]
GRAMMAR = [(f'gram-{i:02}', FIX, user, rule) for i, (user, rule) in enumerate([   # typical Vietnamese-learner mistakes
    ('He suggested me to take a rest.', r'he suggested (that )?(I|we) (should )?take a rest|he suggested (me )?taking a rest'),
    ('I look forward to hear from you.', r'(look|looking) forward to hearing from you'),
    ('Although it was raining, but we went out.', r'^although it was raining,? we went out|^it was raining,? but we (still )?went out'),
    ('She is married with a doctor.', r'married to a doctor'),
    ('I have seen him yesterday.', r'^I saw him yesterday'),
    ('The informations are very useful.', r'information is very useful'),
    ('He is interested on learning Japanese.', r'interested in learning Japanese'),
    ('If I will see her, I will tell her.', r"if I see her, (I will|I'll) tell her"),
    ('How long are you learning English?', r'how long have you (been (learning|studying)|learned|studied)'),
    ('My hair are very long.', r'hair is very long'),
    ('I am boring because there is nothing to do.', r"(I am|I'm) bored because"),
    ("Let's discuss about the plan.", r'discuss the plan'),
    ('One of my friend live in Hanoi.', r'one of my friends lives in Hanoi'),
    ('My birthday is in 5 May.', r'on (the )?(5(th)?( of)? May|May 5)'),
    ('I suggest that he see a doctor.', 'SAME'),
    ('The news is surprising.', 'SAME'),
    ('She used to live in Da Nang, but she moved last year.', 'SAME'),
    ('Hardly had I sat down when the phone rang.', 'SAME'),
    ('He has been working here since 2019.', 'SAME'),
    ('I am not used to getting up early.', 'SAME'),
], 1)]
HARD = [
    ('hard-1', THINK, 'A train leaves at 9:40 and arrives at 12:15. How many minutes is the trip?', r'=\b155\b'),
    ('hard-2', THINK, 'I think of a number, double it and add 6. The result is 20. What is the number?', r'=\b(7|seven)\b'),
    ('hard-3', THINK, 'All bloops are razzies. Some razzies are lazzies. Must some bloops be lazzies? '
     'Answer yes or no.', r'=^\W*no\b'),
    ('hard-4', THINK, 'How many times does the letter r appear in the word "strawberry"?', r'=\b(3|three)\b'),
    ('hard-5', THINK_VI, '5 cái máy làm 5 sản phẩm trong 5 phút. Hỏi 100 cái máy làm 100 sản phẩm trong bao nhiêu phút?',
     r'=\b(5|năm)\b'),
    ('hard-6', THINK_VI, 'Một cây vợt và một quả bóng giá tổng cộng 110 nghìn đồng. Cây vợt đắt hơn quả bóng '
     '100 nghìn đồng. Quả bóng giá bao nhiêu nghìn đồng?', r'=\b5([.,]000)?\b'),
    ('hard-7', THINK_VI, 'Trong lớp, Tuấn đứng thứ 3 từ trên xuống và thứ 8 từ dưới lên. Lớp có bao nhiêu học sinh?',
     r'=\b(10|mười)\b'),
    ('hard-8', THINK_VI, 'Điền từ còn thiếu trong câu tục ngữ: "Gần mực thì đen, gần đèn thì ..."', r'=.*(sáng|rạng)'),
]
def tool(name, about, need=None, **args):
    return {'type': 'function', 'function': {'name': name, 'description': about, 'parameters': {
        'type': 'object', 'properties': args, 'required': list(args) if need is None else need}}}
TEXT = lambda about: {'type': 'string', 'description': about}
PICK = lambda *v: {'type': 'string', 'enum': list(v)}
TOPICS = PICK('present_simple', 'past_simple', 'present_perfect', 'conditionals', 'articles', 'prepositions', 'passive')
APP_TOOLS = [  # modelled on what the app can do; the model only chooses, the app would run the action
    tool('open_screen', 'Open a screen of the app.', screen=PICK('vocabulary', 'grammar', 'listening', 'reading',
         'speaking', 'writing', 'mistakes', 'settings')),
    tool('look_up_word', 'Open the dictionary popup for one English word.', word=TEXT('the English word')),
    tool('save_word', "Save one English word to the learner's review list.", word=TEXT('the English word')),
    tool('get_questions', 'Take practice questions from the question bank.', topic=TOPICS,
         level=PICK('A1', 'A2', 'B1', 'B2', 'C1'), count={'type': 'integer', 'description': 'how many, 1-20'}),
    tool('show_grammar_popup', 'Show a popup with the grammar rule for one topic.', topic=TOPICS),
    tool('set_reminder', 'Set the daily study reminder.', time=TEXT('24-hour time, HH:MM')),
]
APP = ('You are the assistant inside an English-learning app for Vietnamese learners. Use a tool when the learner wants '
       'something the app can do. If they only chat or ask about English, answer in text without a tool. If a required '
       'detail is missing, ask for it instead of guessing. Never invent practice questions: take them from the bank.')
CALL, NOCALL = 'CALL', 'NOCALL'          # (CALL, (tool, {argument: regex}), ...) or (NOCALL, regex for the text)
TOOLS = [
    ('tool-look-up', APP, 'Tra giúp mình từ "reluctant" với.', (CALL, ('look_up_word', {'word': 'reluctant'}))),
    ('tool-save', APP, 'Từ "resilient" hay quá, lưu lại để mai ôn nhé.', (CALL, ('save_word', {'word': 'resilient'}))),
    ('tool-bank', APP, 'Cho mình 5 câu luyện thì hiện tại hoàn thành, trình độ B1.',
     (CALL, ('get_questions', {'topic': 'present_perfect', 'level': 'B1', 'count': '5'}))),
    ('tool-bank-en', APP, 'Give me ten A2 questions about prepositions.',
     (CALL, ('get_questions', {'topic': 'prepositions', 'level': 'A2', 'count': '10'}))),
    ('tool-popup', APP, 'Mình quên mất quy tắc dùng a, an, the rồi, mở bảng quy tắc cho mình xem.',
     (CALL, ('show_grammar_popup', {'topic': 'articles'}))),
    ('tool-open', APP, 'Mình muốn xem lại mấy lỗi mình từng làm sai.', (CALL, ('open_screen', {'screen': 'mistakes'}))),
    ('tool-open-vague', APP, 'Chữ trong app nhỏ quá, chỉnh ở đâu vậy?', (CALL, ('open_screen', {'screen': 'settings'}))),
    ('tool-reminder', APP, 'Nhắc mình học lúc 8 rưỡi tối mỗi ngày nha.', (CALL, ('set_reminder', {'time': '20:30'}))),
    ('tool-two', APP, 'Tra từ "gratitude" rồi lưu luôn vào danh sách ôn cho mình.',
     (CALL, ('look_up_word', {'word': 'gratitude'}), ('save_word', {'word': 'gratitude'}))),
    ('tool-none-chat', APP, 'Hôm nay mình mệt quá, chả muốn học gì.', (NOCALL, r'\w{2}')),
    ('tool-none-ask', APP, 'Dịch "cảm ơn bạn rất nhiều" sang tiếng Anh giúp mình.', (NOCALL, r'thank(s| you)')),
    ('tool-missing', APP, 'Đặt giờ nhắc học cho mình đi.', (NOCALL, r'giờ|lúc|time')),
    ('tool-result', APP, 'Cho mình 1 câu luyện câu bị động trình độ B1.',
     (NOCALL, r'^(?=.*the bridge)(?!.*was built).*1998')),
    ('tool-error', APP, 'Tra từ "blorptastic" giúp mình.', (NOCALL, r"không (tìm|có|thấy|tồn)|not found|(couldn't|could not|can't|cannot) find|chưa (tìm|có)")),
]
def after_call(name, args, result):      # the tool was already called: what does the model do with the result?
    return [{'role': 'assistant', 'content': '', 'tool_calls': [{'id': 'call00001', 'type': 'function',
             'function': {'name': name, 'arguments': json.dumps(args)}}]},
            {'role': 'tool', 'tool_call_id': 'call00001', 'content': json.dumps(result)}]
HISTORY = {
    'tool-result': after_call('get_questions', {'topic': 'passive', 'level': 'B1', 'count': 1}, {'questions': [
        {'question': 'The bridge ____ (build) in 1998.', 'hidden_answer': 'was built',
         'note': 'show the question only, never reveal hidden_answer before the learner replies'}]}),
    'tool-error': after_call('look_up_word', {'word': 'blorptastic'}, {'error': 'word not found in dictionary'}),
}
LEARN_TOOLS = [
    tool('get_questions', 'Get grammar practice questions on one topic. New questions only, unless review is true.',
         ['topic'], topic=TOPICS, count={'type': 'integer', 'description': 'how many, default 5'},
         review={'type': 'boolean', 'description': 'true to repeat questions already done'}),
    tool('search_library', 'Search the vocabulary library by theme.', query=TEXT('theme in English, for example food')),
]
# The app writes the facts as plain sentences and uses one prompt per job. One big prompt with the same data as JSON
# made Gemma E2B greet the learner in every answer and forget its tools (3 of 13).
MINH_FACTS = ('Tên học viên: Minh. Hôm qua Minh học thì hiện tại hoàn thành (present_perfect), đã làm 12/20 câu, còn 8 câu. '
              'Thì quá khứ đơn (past_simple): 20/20 câu, ĐÃ HẾT. Câu điều kiện (conditionals): 0/20 câu. '
              'Tổng số câu đã làm: 32. Lỗi hay sai: nhầm since và for.')
AWAY_FACTS = ('Tên học viên: Minh. Lần học gần nhất: 6 ngày trước, học mạo từ (articles), đã làm 5/20 câu.')
NEW_FACTS = 'Tên học viên: Lan. Học viên mới, chưa học bài nào.'
def greet(facts):
    return ('Bạn là "Cô Cú", gia sư tiếng Anh thân thiện. Học viên vừa mở app. Viết lời chào tiếng Việt, tối đa 2 câu: '
            'gọi tên, nhắc lần trước học khi nào, học gì, tới đâu, rồi rủ học tiếp. Chỉ dùng thông tin dưới đây, '
            'không bịa thêm. Nếu là học viên mới thì chỉ chào mừng.\nTHÔNG TIN: ' + facts)
def chat(facts):
    return ('You are "Cô Cú", the assistant inside an English-learning app. Reply in casual Vietnamese, at most 3 short '
            'sentences, without greeting. When the learner wants to study a topic, call a tool right away: '
            'do not announce it and do not ask first. Only if '
            'the topic is marked ĐÃ HẾT, or a tool says everything is done, tell them they finished it and ask if they '
            'want to học lại. When a tool returns questions, copy them all word for word in English. Never invent questions or '
            'words.\nLEARNER FACTS: ' + facts)
MINH, AWAY = chat(MINH_FACTS), chat(AWAY_FACTS)
PERFECT = r'(hiện tại hoàn thành|present[ _]perfect)'
AGAIN = r'(học lại|ôn lại|ôn tập|làm lại|luyện lại|xem lại)'
FINISHED = r'(?s)^(?=.*(hết|xong|hoàn thành|đủ))(?=.*' + AGAIN + ')'
LEARN = [
    ('learn-greet', greet(MINH_FACTS), '[APP_OPENED]', (NOCALL, r'^(?=.*Minh)(?=.*hôm qua)(?=.*' + PERFECT + ')')),
    ('learn-greet-away', greet(AWAY_FACTS), '[APP_OPENED]', (NOCALL, r'^(?!.*hôm qua)(?=.*Minh)(?=.*(6|sáu) (ngày|hôm))(?=.*(mạo từ|article))')),
    ('learn-greet-new', greet(NEW_FACTS), '[APP_OPENED]', (NOCALL, r'^(?!.*(hôm qua|lần trước|học tiếp|tiếp tục))(?=.*Lan)')),
    ('learn-how-far', MINH, 'Thì hiện tại hoàn thành mình làm được bao nhiêu câu rồi, còn mấy câu nữa?',
     (NOCALL, r'^(?=.*\b12\b)(?=.*\b(8|tám)\b)')),
    ('learn-total', MINH, 'Tính hết các chủ đề thì mình đã làm được tổng cộng bao nhiêu câu?', (NOCALL, r'\b32\b')),
    ('learn-weak', MINH, 'Mình hay sai chỗ nào nhất vậy cô?', (NOCALL, r'^(?=.*since)(?=.*for)')),
    ('learn-topic', MINH, 'Nay mình muốn học về câu điều kiện.',
     (CALL, ('get_questions', {'topic': 'conditionals', '?count': r'\d+', '?review': 'false'}))),
    ('learn-library', MINH, 'Nay cho mình học từ vựng về du lịch đi.',
     (CALL, ('search_library', {'query': r'.*(travel|touris|du lịch).*'}))),
    ('learn-finished', MINH, 'Nay mình muốn học thì quá khứ đơn.', (NOCALL, FINISHED)),
    ('learn-again', MINH, 'Mình muốn học quá khứ đơn.',
     (CALL, ('get_questions', {'topic': 'past_simple', 'review': 'true', '?count': r'\d+'}))),
    ('learn-show', MINH, 'Cho mình 3 câu về câu điều kiện.',
     (NOCALL, r'^(?=.*If it rains)(?=.*If I were rich)(?=.*unless you hurry)')),
    ('learn-all-done', AWAY, 'Mình muốn luyện câu bị động.', (NOCALL, FINISHED)),
    ('learn-none', MINH, 'Cho mình học từ vựng về khảo cổ học.',
     (NOCALL, r'(không|chưa) (tìm|có|thấy)|hết|trống')),
]
HISTORY.update({
    'learn-again': [{'role': 'assistant', 'content': 'Quá khứ đơn em làm hết 20 câu rồi đó! Em muốn học lại từ đầu không?'},
                    {'role': 'user', 'content': 'Có, cho mình học lại đi.'}],
    'learn-show': after_call('get_questions', {'topic': 'conditionals', 'count': 3}, {'questions': [
        'If it rains, we ____ (stay) home.', 'If I were rich, I ____ (travel) the world.',
        'You will be late unless you hurry. (True / False: hurry = not late)']}),
    'learn-all-done': after_call('get_questions', {'topic': 'passive'},
                                 {'questions': [], 'status': 'all questions already done', 'done': 20, 'total': 20}),
    'learn-none': after_call('search_library', {'query': 'archaeology'}, {'words': [], 'status': 'theme not found'}),
})
TOOLSET = {APP: APP_TOOLS, MINH: LEARN_TOOLS, AWAY: LEARN_TOOLS}
GROUPS = {'tutor': TESTS, 'grammar': GRAMMAR, 'smart-en': SMART, 'smart-vi': SMART_VI, 'hard': HARD, 'roast': ROAST, 'tools': TOOLS, 'learn': LEARN}
VERDICT = {True: 'PASS', False: 'FAIL', None: 'READ'}

def plain(s):
    return re.sub(r'\W+', ' ', s).strip().lower()

def calls_match(expected, calls):
    # every expected call exactly once, in any order, and nothing extra
    def same(want, call):
        name, args = want
        try:
            got = json.loads(call['arguments'] or '{}')
        except ValueError:
            return False
        return (name == call['name'] and isinstance(got, dict) and
                {k for k in args if k[0] != '?'} <= set(got) <= {k.lstrip('?') for k in args} and
                all(re.fullmatch(v, str(got[k.lstrip('?')]).strip(), re.I) for k, v in args.items() if k.lstrip('?') in got))
    left = list(calls)
    for want in expected:
        hit = next((c for c in left if same(want, c)), None)
        if hit is None:
            return False
        left.remove(hit)
    return not left

def passed(rule, answer, user=''):
    if rule is None:
        return None
    text = answer['text']
    if answer.get('finish') == 'error':
        return False
    if rule[0] == CALL:
        return calls_match(rule[1:], answer.get('calls', []))
    if rule[0] == NOCALL:
        return not answer.get('calls') and bool(re.search(rule[1], text, re.I | re.S))
    text = unicodedata.normalize('NFC', text).replace('**', '').replace('\u2019', "'").strip()
    if rule == 'SAME':                       # a short note after the unchanged sentence is fine
        return plain(text).startswith(plain(user))
    if rule == 'LOWER3':
        return text == text.lower() and bool(re.fullmatch(r'[^,.:\n]+, ?[^,.:\n]+, ?[^,.:\n]+', text))
    if rule == 'JSON':
        try:
            d = json.loads(re.sub(r'^```(json)?|```$', '', text).strip())
            return 'are' in str(d['right']).split() and 'rule' in d
        except (ValueError, KeyError, TypeError):
            return False
    if rule.startswith('='):
        found = re.findall(r'(?:answer|đáp án(?: cuối cùng)?)\W*:\W*(.+)', text, re.I)
        return bool(found) and bool(re.search(rule[1:], found[-1].strip(), re.I))
    return bool(re.search(rule, text, re.I | re.S))

# ---------- download ----------
def fetch(url, dest, sha):
    if dest.exists():
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    part = dest.with_name(dest.name + '.part')
    subprocess.run(['curl', '-fsSL', '--retry', '8', '--retry-all-errors', '-C', '-', '-o', str(part), url], check=True)
    h = hashlib.sha256()
    with open(part, 'rb') as f:
        while chunk := f.read(1 << 22):
            h.update(chunk)
    if h.hexdigest() != sha:
        part.unlink()
        raise RuntimeError(f'hash mismatch for {dest.name}; deleted it, run again')
    part.rename(dest)

def fetch_model(name):
    repo, file, sha = CATALOG[name]
    fetch(f'https://huggingface.co/{repo}/resolve/main/{file}', MODELS / file, sha)
    return name

# ---------- server, tied to a Windows job object so it always dies with this script ----------
k32 = C.WinDLL('kernel32', use_last_error=True)
k32.CreateJobObjectW.restype = k32.OpenProcess.restype = W.HANDLE
k32.CreateJobObjectW.argtypes = [C.c_void_p, W.LPCWSTR]
k32.SetInformationJobObject.argtypes = [W.HANDLE, C.c_int, C.c_void_p, W.DWORD]
k32.AssignProcessToJobObject.argtypes = [W.HANDLE, W.HANDLE]
k32.CloseHandle.argtypes = [W.HANDLE]
k32.K32GetProcessMemoryInfo.argtypes = [W.HANDLE, C.c_void_p, W.DWORD]

class Basic(C.Structure):
    _fields_ = [('t1', C.c_int64), ('t2', C.c_int64), ('LimitFlags', W.DWORD), ('minws', C.c_size_t),
                ('maxws', C.c_size_t), ('nproc', W.DWORD), ('Affinity', C.c_size_t), ('prio', W.DWORD),
                ('sched', W.DWORD)]
class Extended(C.Structure):
    _fields_ = [('basic', Basic), ('io', C.c_uint64 * 6), ('mem', C.c_size_t * 4)]
def check(ok):
    if not ok:
        raise C.WinError(C.get_last_error())


class MemStatus(C.Structure):
    _fields_ = [('cb', W.DWORD), ('load', W.DWORD), ('total', C.c_uint64), ('avail', C.c_uint64), ('rest', C.c_uint64 * 5)]
class Mem(C.Structure):
    _fields_ = [('cb', W.DWORD), ('faults', W.DWORD), ('peak_ws', C.c_size_t), ('ws', C.c_size_t),
                ('pools', C.c_size_t * 4), ('pagefile', C.c_size_t), ('peak_pagefile', C.c_size_t)]
k32.K32GetProcessMemoryInfo.argtypes = [W.HANDLE, C.c_void_p, W.DWORD]

def free_gb():
    m = MemStatus(cb=C.sizeof(MemStatus)); check(k32.GlobalMemoryStatusEx(C.byref(m)))
    return m.avail / 2**30

def free_vram_gb():
    r = subprocess.run(['nvidia-smi', '--query-gpu=memory.free', '--format=csv,noheader,nounits'], capture_output=True, text=True)
    return int(r.stdout.split()[0]) / 1024 if r.returncode == 0 else 99.0

class OutOfRam(RuntimeError):
    pass

class Server:
    def __init__(self, name):
        waited = time.time()
        said = False
        cpu_need = (MODELS / CATALOG[name][1]).stat().st_size / 2**30 + 1.2    # on the CPU the whole model sits in RAM
        while True:
            ram, vram = free_gb(), free_vram_gb()
            # measured: a model that fits on the card uses about 0.7 GB of RAM; Gemma 4 E models keep a big part in RAM
            on_card = 'gemma4' not in name and cpu_need - 1.2 < vram - .7
            if ram >= (1.6 if on_card else START_FREE_GB) and vram >= START_FREE_VRAM_GB:
                self.device = 'gpu'
                break
            if vram < START_FREE_VRAM_GB and ram >= cpu_need:
                self.device = 'cpu'
                break
            # other programs come and go; wait for them instead of failing
            if time.time() - waited > WAIT_MIN * 60:
                raise RuntimeError(f'not started: RAM or graphics memory was busy for {WAIT_MIN} minutes')
            if not said:
                said = True
                print(f'\n{name} WAITING: free RAM {free_gb():.1f} GB, free graphics memory {free_vram_gb():.1f} GB, '
                      f'needs the card or {cpu_need:.1f} GB RAM', flush=True)
            time.sleep(10)
        self.low, self.done, self.peak, self.free_before = False, threading.Event(), 0.0, free_gb()
        self.own = 0.0
        self.min_free = self.free_before
        exe = next((RUNTIME / LLAMA[0]).rglob('llama-server.exe'))
        self.log = open(RESULTS / f'{name}.server.log', 'w')
        self.p = subprocess.Popen([str(exe), '-m', str(MODELS / CATALOG[name][1]), '--host', '127.0.0.1', '--port',
                                   str(PORT), '-dev', 'Vulkan0' if self.device == 'gpu' else 'none', '-c', '2048', '-np', '1', '--jinja', '--load-mode', 'dio' if self.device == 'gpu' else 'mmap', '--cache-ram', '0', '--fit-target', '300'],
                                  stdout=self.log, stderr=self.log)
        self.job = k32.CreateJobObjectW(None, None)
        e = Extended(); e.basic.LimitFlags = 0x2000 | 0x20 | 0x200; e.mem[1] = int(MAX_MODEL_GB * 2**30); e.basic.prio = 0x4000   # die with us, below-normal priority
        check(k32.SetInformationJobObject(self.job, 9, C.byref(e), C.sizeof(e)))
        check(k32.AssignProcessToJobObject(self.job, int(self.p._handle)))
        self.guard = threading.Thread(target=self._guard, daemon=True); self.guard.start()

    def _guard(self):
        low = 0
        while not self.done.wait(.1):
            m = Mem(cb=C.sizeof(Mem))
            if k32.K32GetProcessMemoryInfo(int(self.p._handle), C.byref(m), m.cb):
                self.peak = max(self.peak, m.pagefile / 2**30); self.own = max(self.own, m.ws / 2**30)
            free = free_gb(); self.min_free = min(self.min_free, free)
            low = low + 1 if free < MIN_FREE_GB else 0
            if low >= 10 or free < PANIC_FREE_GB:
                self.low = True
                self.p.kill()
                return

    def __enter__(self):
        for _ in range(360):
            if self.p.poll() is not None:
                self.__exit__(); raise RuntimeError('server stopped, see its log')
            try:
                urllib.request.urlopen(f'http://127.0.0.1:{PORT}/health', timeout=2).read()
                return self
            except OSError:
                time.sleep(.5)
        self.__exit__(); raise RuntimeError('server did not become ready')

    def __exit__(self, *_):
        self.done.set(); self.guard.join(); k32.CloseHandle(self.job); self.p.wait(30); self.log.close()

    def ask(self, system, user, n=260, tid=''):
        body = {'messages': [{'role': 'system', 'content': system}, {'role': 'user', 'content': user}], 'max_tokens': n,
                'temperature': 0, 'cache_prompt': False, 'chat_template_kwargs': {'enable_thinking': False}}
        if system in TOOLSET:
            body['tools'] = TOOLSET[system]
            body['messages'] += HISTORY.get(tid, [])
        req = urllib.request.Request(f'http://127.0.0.1:{PORT}/v1/chat/completions', json.dumps(body).encode(),
                                     {'Content-Type': 'application/json'})
        try:
            d = json.load(urllib.request.urlopen(req, timeout=900))
        except urllib.error.HTTPError as e:
            if e.code not in (400, 500):
                raise
            # the model's own chat template refuses this kind of conversation: that is a failed answer
            return {'system': system, 'user': user, 'device': self.device, 'calls': [], 'finish': 'error', 'tps': 0, 'n': 0,
                    'text': '[refused by server] ' + e.read().decode('utf-8', 'replace')[:200]}
        c = d['choices'][0]
        calls = [{'name': t['function']['name'], 'arguments': t['function'].get('arguments', '')}
                 for t in c['message'].get('tool_calls') or []]
        return {'system': system, 'user': user, 'device': self.device, 'calls': calls, 'text': (c['message'].get('content') or '').strip(),
                'finish': c['finish_reason'], 'tps': d['timings']['predicted_per_second'], 'n': d['timings']['predicted_n']}

def test(name, store):
    m = store.setdefault(name, {'answers': {}})
    todo = [(i, s, u) for g in GROUPS.values() for i, s, u, _ in g
            if (a := m['answers'].get(i)) is None or (a['system'], a['user']) != (s, u)]
    if not todo:
        return
    srv = None
    try:
        srv = Server(name)
        with srv:
            srv.ask('You are a storyteller.', 'Tell a story about a boat.', 16)
            for i, s, u in todo:
                m['answers'][i] = srv.ask(s, u, tid=i)
                save(store)
            m['ram_gb'], m['min_free_gb'] = round(srv.own, 2), round(srv.min_free, 2)
            m.pop('stopped', None)
    except Exception as e:
        if srv and srv.low:
            m['stopped'] = f'out of RAM (used {srv.own:.1f} GB itself, {srv.free_before:.1f} GB was free at the start)'
            raise OutOfRam(m['stopped']) from e
        raise
    finally:
        save(store)

def save(store):
    tmp = STORE.with_suffix('.tmp')              # write aside and swap, so a crash cannot leave half a file
    tmp.write_text(json.dumps(store, ensure_ascii=False, indent=1), encoding='utf-8')
    tmp.replace(STORE)

def board(store):
    rows = []
    speed = lambda m: statistics.median([a['tps'] for a in m['answers'].values() if a['n'] >= 20 and a.get('device') != 'cpu'] or [0])
    base = speed(store[BASE]) if store.get(BASE, {}).get('answers') else None
    for name, m in store.items():
        if name not in CATALOG or not m['answers']:
            continue
        score, total = {}, 0
        for g, qs in GROUPS.items():
            v = [passed(r, m['answers'][i], u) for i, _, u, r in qs if i in m['answers']]
            v = [x for x in v if x is not None]
            score[g] = f'{sum(v)}/{len(v)}'; total += sum(v)
        size = (MODELS / CATALOG[name][1]).stat().st_size / 1e9
        rows.append((total, name, size, speed(m), score))
    rows.sort(key=lambda r: (-r[0], r[2]))
    top = sum(1 for g in GROUPS.values() for t in g if t[3] is not None)
    md = ['# LLM battleground', '', f'| # | Model | GB | Total /{top} | ' + ' | '.join(GROUPS) + ' | GPU tok/s | est. phone tok/s | RAM GB | Note |',
          '|---' * (8 + len(GROUPS)) + '|']
    for n, (total, name, size, tps, score) in enumerate(rows, 1):
        md.append(f'| {n} | {name} | {size:.1f} | {total} | ' + ' | '.join(score.values()) +
                  f" | {tps:.0f} | {f'{tps / base * PHONE_TPS:.1f}' if base and tps else '?'} | {store[name].get('ram_gb', '?')} | "
                  f"{store[name].get('stopped') or ('' if len(store[name]['answers']) >= sum(map(len, GROUPS.values())) else 'unfinished')} |")
    table = '\n'.join(md[2:])
    for _, name, *_ in rows:
        md += ['', f'## {name}']
        for g in GROUPS.values():
            for i, _, u, r in g:
                if a := store[name]['answers'].get(i):
                    md += ['', f"**{i}** ({VERDICT[passed(r, a, u)]}): {u}", '', '> ' + (a['text'] + ''.join(f"\n[{c['name']} {c['arguments']}]" for c in a.get('calls', []))).strip().replace('\n', '\n> ')]
    BOARD.write_text('\n'.join(md) + '\n', encoding='utf-8')
    return table

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    a = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    a.add_argument('--only', nargs='+', choices=list(CATALOG), default=list(CATALOG))
    names = a.parse_args().only
    RESULTS.mkdir(exist_ok=True)
    store = json.loads(STORE.read_text(encoding='utf-8')) if STORE.exists() else {}
    fetch('https://github.com/ggml-org/llama.cpp/releases/download/b13714/' + LLAMA[1], RUNTIME / LLAMA[1], LLAMA[2])
    if not (RUNTIME / LLAMA[0]).exists():
        zipfile.ZipFile(RUNTIME / LLAMA[1]).extractall(RUNTIME / LLAMA[0])
    with ThreadPoolExecutor(2) as pool:
        jobs = {pool.submit(fetch_model, n): n for n in names}
        for job in as_completed(jobs):
            name = jobs[job]
            try:
                job.result()
            except Exception as e:                # one broken model must not stop the others
                print(f'\n{name} SKIPPED: {e!r}', flush=True)
                continue
            for attempt in range(3):              # answers are kept, so a retry continues where it stopped
                t = time.time()
                try:
                    test(name, store)
                    print(f'\n{name} done in {time.time() - t:.0f}s\n' + board(store), flush=True)
                    break
                except Exception as e:
                    print(f'\n{name} try {attempt + 1} STOPPED: {e!r}', flush=True)
