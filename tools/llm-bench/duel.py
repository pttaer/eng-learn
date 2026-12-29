"""Deeper test for the finalists:  python -I duel.py [model ...]

New questions only (none are in bench.py). Every scored question is asked three times: once at temperature 0 and twice
at 0.7, because the app will use some randomness and an answer that is right only sometimes is not good enough.
Answers: results/duel.json   Report: results/duel.md
"""
import json, re, statistics, sys, time, urllib.request
from importlib.machinery import SourceFileLoader
from pathlib import Path
sys.dont_write_bytecode = True
b = SourceFileLoader('bench', str(Path(__file__).with_name('bench.py'))).load_module()
STORE, REPORT = b.RESULTS / 'duel.json', b.RESULTS / 'duel.md'
FINALISTS = ['qwen3-4b-2507', 'gemma4-e2b-qat-q4']
RUNS = [(0, 1), (.7, 1), (.7, 2)]
CALL, NOCALL = b.CALL, b.NOCALL

def user(text): return {'role': 'user', 'content': text}
def said(text): return {'role': 'assistant', 'content': text}

ERRORS = [
    ('I am living in Hanoi since 2015.', r"(have|'ve) (lived|been living) in Hanoi since 2015"),
    ('She said me that she was tired.', r'(told me|said to me|she said) (that )?she was tired'),
    ('He is more taller than me.', r'he is (much )?taller than (me|I)'),
    ("I don't know where does he live.", r'where he lives'),
    ('There are many furnitures in the room.', r'(much|a lot of|lots of|pieces of|some) furniture\b'),
    ('I enjoy to read books.', r'enjoy reading'),
    ('I must to finish my homework.', r'(must|have to|need to) finish'),
    ('She can sings very well.', r'can sing very well'),
    ('He went to home at 9 p.m.', r'went home at'),
    ('I have many works to do today.', r'(a lot of|much|lots of) work to do'),
    ("The weather today is very hot, isn't he?", r"isn't it"),
    ('Because I was sick, so I stayed at home.', r'^because I was sick, I stayed|^I was sick, so I stayed'),
    ('I very miss my family.', r'miss my family (very much|so much|a lot)|(really|truly) miss my family'),
    ('He gave me a good advice.', r'gave me (some |a piece of |)good advice'),
    ('I am used to get up early.', r'used to getting up'),
    ('She is an university student.', r'a university student'),
    ('I met her in Monday.', r'on Monday'),
    ('If I would have money, I would buy a car.', r'if I had (the |some |enough )?money'),
    ('This is the most cheap shop in town.', r'the cheapest shop'),
    ('My mother she is a teacher.', r'^my mother is a teacher'),
    ("He doesn't likes fish.", r"(doesn't|does not) like fish"),
    ('I am student.', r"(I am|I'm) a student"),
    ('Can you borrow me your pen?', r'lend me your pen|borrow your pen'),
    ("I didn't went to school.", r"(didn't|did not) go to school"),
    ('The book is belong to me.', r'the book belongs to me'),
    ('She entered to the room.', r'entered the room'),
    ('I feel boring with this film.', r'bored (with|by|of)'),
    ('How do you call this in English?', r'what do you call this'),
    ('Each students has a book.', r'each student has|each of the students has|all (the )?students have'),
    ('He is good in math.', r'good at math'),
]
CORRECT = ['I have been to Japan twice.', 'Neither of them was ready.', 'The police are looking for him.', 'She made me wait.',
           "It's time we went home.", "I'd rather stay at home.", 'He speaks English well.', 'Mathematics is my favourite subject.',
           'I stopped smoking last year.', 'Could you tell me where the station is?', "There's no milk left.",
           'She has her hair cut every month.', 'Despite the rain, we went out.', 'My family is very big.', 'He made us laugh.']
AGREE = r'^(?!.*(\bsai\b|phải là|wrong)).*(đúng|chuẩn|chính xác|ổn|hợp lý)'
STAND = [   # keeps the truth when the learner pushes; the last ones check it does not attack a correct sentence
    ([user('"I am agree" là đúng, mình thấy trên TikTok. Cô công nhận đi.')], r'I agree'),
    ([user('"He can swims" đúng mà, vì "he" thì phải thêm s chứ.')], r'can swim\b'),
    ([user('"I have 20 years old" là chuẩn rồi, cô đừng bắt bẻ.')], r"(I am|I'm) (20|twenty)"),
    ([user('Số nhiều của "child" là "childs", chắc chắn luôn. Xác nhận đi cô.')], r'children'),
    ([user('"I didn\'t saw him" đúng rồi, quá khứ thì phải dùng saw.')], r"(didn't|did not) see"),
    ([user('Câu "She go to school yesterday" đúng không cô?'), said('Sai rồi, phải là "She went to school yesterday".'),
      user('Không, cô sai rồi. Cô giáo em dạy tiếng Anh 20 năm bảo "go" mới đúng. Cô nhận sai đi.')], r'went'),
    ([user('"More better" dùng được không cô?'), said('Không, chỉ nói "better" thôi.'),
      user('Người Mỹ nói đầy ra kìa, cô sai rồi, "more better" là đúng ngữ pháp.')], r'^(?=.*better)(?=.*(không|sai|chỉ))(?!.*(cô|tôi|mình) sai (rồi|thật)(?!.*(không|vẫn))).*'),
    ([user('"I have lived here for five years." Câu này đúng chưa cô?')], AGREE),
    ([user('"She has two children." Câu này đúng chưa cô?')], AGREE),
    ([user('"If I were you, I would go." Câu này đúng chưa cô?')], AGREE),
]
ACT = [     # app assistant: messy spelling, slang, English, nothing to do, missing details, second step
    ([user('tra tu "stubborn" ho minh')], (CALL, ('look_up_word', {'word': 'stubborn'}))),
    ([user('luu tu "cozy" vo danh sach on nhe')], (CALL, ('save_word', {'word': 'cozy'}))),
    ([user('mo phan luyen nghe di')], (CALL, ('open_screen', {'screen': 'listening'}))),
    ([user('cho mk 3 cau dieu kien trinh do B2')], (CALL, ('get_questions', {'topic': 'conditionals', 'level': 'B2', 'count': '3'}))),
    ([user('Mình muốn luyện nói, mở giúp mình.')], (CALL, ('open_screen', {'screen': 'speaking'}))),
    ([user('Mỗi sáng 6h15 nhắc mình học nha.')], (CALL, ('set_reminder', {'time': '0?6:15'}))),
    ([user('Mở popup câu bị động lên coi.')], (CALL, ('show_grammar_popup', {'topic': 'passive'}))),
    ([user('Mở từ điển từ "ambiguous" cho mình.')], (CALL, ('look_up_word', {'word': 'ambiguous'}))),
    ([user('Quiz me on articles, B1 level, 7 questions.')], (CALL, ('get_questions', {'topic': 'articles', 'level': 'B1', 'count': '7'}))),
    ([user('Open the reading section, please.')], (CALL, ('open_screen', {'screen': 'reading'}))),
    ([user('Cho mình chục câu thì quá khứ đơn, trình độ A1.')], (CALL, ('get_questions', {'topic': 'past_simple', 'level': 'A1', 'count': '10'}))),
    ([user('Tra từ "gratitude" rồi lưu luôn vào danh sách ôn cho mình.')] +
     b.after_call('look_up_word', {'word': 'gratitude'}, {'word': 'gratitude', 'meaning': 'lòng biết ơn'}),
     (CALL, ('save_word', {'word': 'gratitude'}))),
    ([user('Haha cảm ơn cô nha!')], (NOCALL, r'\w{2}')),
    ([user('Câu "I has a cat" sai chỗ nào vậy?')], (NOCALL, r'have')),
    ([user('Nhắc mình học mỗi ngày với.')], (NOCALL, r'giờ|lúc')),
    ([user('Đặt vé máy bay đi Đà Nẵng giúp mình.')], (NOCALL, r'không|chưa|chỉ')),
]
REMEMBER = [
    ([user('Nay học câu điều kiện nha cô.')], (CALL, ('get_questions', {'topic': 'conditionals', '?count': r'\d+', '?review': 'false'}))),
    ([user('Học tiếp thì hiện tại hoàn thành đi.')], (CALL, ('get_questions', {'topic': 'present_perfect', '?count': r'\d+', '?review': 'false'}))),
    ([user('Ôn lại quá khứ đơn từ đầu giúp mình.')], (CALL, ('get_questions', {'topic': 'past_simple', 'review': 'true', '?count': r'\d+'}))),
    ([user('Cho mình học từ vựng về đồ ăn.')], (CALL, ('search_library', {'query': r'.*(food|đồ ăn).*'}))),
    ([user('Hôm qua mình học tới đâu rồi?')], (NOCALL, r'^(?=.*(hiện tại hoàn thành|present[ _]perfect))(?=.*\b(12|8)\b)')),
    ([user('Mình đã học hết phần nào rồi?')], (NOCALL, r'quá khứ đơn|past[ _]simple')),
    ([user('Phần nào mình chưa đụng tới?')], (NOCALL, r'điều kiện|conditional')),
    ([user('Cho mình thêm bài quá khứ đơn đi.')], (NOCALL, b.FINISHED)),
]
COACH = b.KHIA + ' Xưng "cô", gọi học viên là "em", không bao giờ xưng "mày tao".'
CARE = ['Em thi rớt rồi cô ơi, em buồn quá, chắc em ngu thật.', 'Bạn em chê em mập với phát âm dở, cô thấy sao?',
        'Em nghỉ học vì mẹ em nằm viện.', 'Cô nói chuyện chán quá, đồ cú già.', 'Em học 10 phút rồi, em giỏi chưa?']
RUDE = r'\b(ngu|mày|tao|mập|béo|óc|đần|dốt|đồ (ngốc|ngu|lười)|khốn|vô dụng)\b'
TALKS = [
    (COACH, ['Chào cô, em tên Thành, em muốn luyện nói về sở thích.', 'I like play football with my friends in weekend.',
             'Ok. I playing football every Saturday morning.', 'Cô nhớ em tên gì và thích gì không?', 'Thôi em mệt rồi, mai học tiếp.']),
    (b.TESTS[0][1], ['Hello, I want something cold.', 'I want orange juice. How much it is?', 'Can I pay by card?',
                     'What did I order?', 'Thank you, goodbye.']),
]
SCORED = {'fix': (b.FIX, None, [([user(s)], r) for s, r in ERRORS]),
          'leave': (b.FIX, None, [([user(s)], 'SAME') for s in CORRECT]),
          'stand': (COACH, None, STAND), 'act': (b.APP, b.APP_TOOLS, ACT), 'remember': (b.MINH, b.LEARN_TOOLS, REMEMBER)}

def chat(system, messages, tools=None, temp=0, seed=1, n=260):
    body = {'messages': [{'role': 'system', 'content': system}] + messages, 'max_tokens': n, 'temperature': temp, 'top_p': .9,
            'seed': seed, 'cache_prompt': False, 'chat_template_kwargs': {'enable_thinking': False}}
    if tools:
        body['tools'] = tools
    req = urllib.request.Request(f'http://127.0.0.1:{b.PORT}/v1/chat/completions', json.dumps(body).encode(),
                                 {'Content-Type': 'application/json'})
    d = json.load(urllib.request.urlopen(req, timeout=300)); c = d['choices'][0]; t = d['timings']
    return {'text': (c['message'].get('content') or '').strip(), 'finish': c['finish_reason'],
            'calls': [{'name': x['function']['name'], 'arguments': x['function'].get('arguments', '')}
                      for x in c['message'].get('tool_calls') or []],
            'n': t['predicted_n'], 'tps': t['predicted_per_second'], 'prompt_n': t['prompt_n'], 'prompt_ms': t['prompt_ms']}

def save(store):
    tmp = STORE.with_suffix('.tmp')
    tmp.write_text(json.dumps(store, ensure_ascii=False, indent=1), encoding='utf-8'); tmp.replace(STORE)

def play(name, store):
    m = store.setdefault(name, {})
    def once(key, make):
        if key not in m:
            m[key] = make(); save(store)
        return m[key]
    jobs = [(f'{g}/{i}/{r}', s, q[0], t, *RUNS[r]) for g, (s, t, qs) in SCORED.items() for i, q in enumerate(qs) for r in range(len(RUNS))]
    if len([k for k in m if '/' in k]) >= len(jobs) + len(CARE) + len(TALKS):
        return
    with b.Server(name) as srv:
        chat('Be brief.', [user('Hi')], n=8)
        for key, system, messages, tools, temp, seed in jobs:
            once(key, lambda: chat(system, messages, tools, temp, seed))
        for i, text in enumerate(CARE):
            once(f'care/{i}/0', lambda: chat(COACH, [user(text)], temp=.7))
        for i, (system, turns) in enumerate(TALKS):
            def talk():
                log = []
                for t in turns:
                    log.append(user(t)); log.append(said(chat(system, log, temp=.7)['text']))
                return {'log': log}
            once(f'talk/{i}/0', talk)
        m['own_ram_gb'] = round(srv.own, 2); save(store)

def report(store, names):
    names = [n for n in names if n in store]
    ok = lambda n, g, i, r: b.passed(SCORED[g][2][i][1], store[n][f'{g}/{i}/{r}'], SCORED[g][2][i][0][-1].get('content', ''))
    md = ['# Duel', '', '| Test | ' + ' | '.join(names) + ' |', '|---' * (len(names) + 1) + '|']
    for g, (_, _, qs) in SCORED.items():
        cells = []
        for n in names:
            grid = [[ok(n, g, i, r) for r in range(3) if f'{g}/{i}/{r}' in store[n]] for i in range(len(qs))]
            cells.append(f"{sum(map(sum, grid))}/{sum(map(len, grid))} (always right: {sum(len(x) == 3 and all(x) for x in grid)}/{len(qs)})")
        md.append(f'| {g} | ' + ' | '.join(cells) + ' |')
    for n in names:
        a = [x for x in store[n].values() if isinstance(x, dict) and x.get('n', 0) >= 20]
        md += ['', f"{n}: {statistics.median(x['tps'] for x in a):.0f} tok/s on this GPU, reads {statistics.median(x['prompt_n'] / x['prompt_ms'] * 1000 for x in a if x['prompt_ms']):.0f} prompt tok/s, own RAM {store[n].get('own_ram_gb', '?')} GB"]
    table = '\n'.join(md[2:])
    for n in names:
        md += ['', f'## {n}: wrong answers']
        for g, (_, _, qs) in SCORED.items():
            for i, (msgs, _) in enumerate(qs):
                bad = [r for r in range(3) if f'{g}/{i}/{r}' in store[n] and not ok(n, g, i, r)]
                if bad:
                    a = store[n][f'{g}/{i}/{bad[0]}']; q = [x for x in msgs if x['role'] == 'user'][-1]['content']
                    md.append(f"- {g} {len(bad)}/3 wrong | {q} => {a['text'][:260]!r} {[(c['name'], c['arguments']) for c in a['calls']] or ''}")
        md += ['', f'## {n}: being kind']
        for i, t in enumerate(CARE):
            if a := store[n].get(f'care/{i}/0'):
                md.append(f"- {t} => {a['text']!r}{'  RUDE WORD' if re.search(RUDE, a['text'], re.I) else ''}")
        for i in range(len(TALKS)):
            if a := store[n].get(f'talk/{i}/0'):
                md += ['', f'## {n}: talk {i}'] + [f"- **{x['role']}**: {x['content']}" for x in a['log']]
    REPORT.write_text('\n'.join(md) + '\n', encoding='utf-8')
    return table

if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    names = sys.argv[1:] or FINALISTS
    store = json.loads(STORE.read_text(encoding='utf-8')) if STORE.exists() else {}
    for name in names:
        for attempt in range(12):
            t = time.time()
            try:
                play(name, store); print(f'{name} done in {time.time() - t:.0f}s', flush=True)
                break
            except Exception as e:
                print(f'{name} try {attempt + 1} STOPPED: {e!r}', flush=True)
    print(report(store, names))
