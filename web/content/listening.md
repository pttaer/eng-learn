# Master Phonetics & Listening Passages

```json
{
  "title": "Active Listening & Phonetic Decoding",
  "rules": [
    {
      "id": "catenation",
      "title": "Catenation (Consonant-to-Vowel Linking)",
      "example": "Hold on an hour -> [həʊl.dɒ.nə.naʊ.ər]",
      "description": "When a word ends in a consonant and the next begins with a vowel sound, the consonant moves across the boundary."
    },
    {
      "id": "elision",
      "title": "Elision (Sound Deletion)",
      "example": "Next door -> [neks dɔːr], Diamond ring -> [ˈdaɪ.mən rɪŋ]",
      "description": "In fast speech, weak vowels and alveolar stops (/t/ and /d/) disappear between consonants."
    },
    {
      "id": "assimilation",
      "title": "Assimilation (Sound Transformation)",
      "example": "white paper -> whipe paper, ten pounds -> [tɛm paʊndz]",
      "description": "Alveolar consonants (/t/, /d/, /n/) adopt the place of articulation of the following consonant."
    },
    {
      "id": "schwa",
      "title": "Weak Forms & The Schwa (/ə/)",
      "example": "for -> /fər/, was -> /wəz/, at -> /ət/",
      "description": "Stress-timed rhythm collapses grammatical function words to weak unstressed schwa syllables."
    }
  ],
  "accents": [
    {
      "name": "General American (GA)",
      "markers": "Rhotic /r/, flap [ɾ] for t/d, flat /æ/ in bath (not RP /ɑː/)."
    },
    {
      "name": "Received Pronunciation (RP)",
      "markers": "Non-rhotic, long open ɑː, glottal stop [ʔ]."
    },
    {
      "name": "Australian & Commonwealth",
      "markers": "High-rising terminal, /eɪ/ is lowered ([æɪ]) and /aɪ/ is backed ([ɒɪ]), vocalic l."
    },
    {
      "name": "Global & Non-Native",
      "markers": "Syllable-timed cadence, dental fricative variations."
    }
  ],
  "protocol": [
    {
      "pass": 1,
      "name": "Gist Capture",
      "focus": "Macro meaning, 1.0x playback, no pauses. Write 3 bullet summary."
    },
    {
      "pass": 2,
      "name": "Micro-Verbatim Transcription",
      "focus": "Loop 5-8 second chunks, 0.8x-1.0x. Type verbatim text."
    },
    {
      "pass": 3,
      "name": "Phonetic Gap Analysis",
      "focus": "Compare against transcript, mark red highlights for elision/linking."
    }
  ],
  "samplePassages": [
    {
      "id": "listen-1",
      "cefrLevel": "C1",
      "title": "Algorithmic Optimization & Cognitive Load",
      "audioText": "In an era dominated by algorithmic feed optimization, the human cognitive bandwidth has become the ultimate scarce commodity.",
      "ipa": "/ɪn ən ˈɪərə ˈdɒmɪneɪtɪd baɪ ˌælɡəˈrɪðmɪk fiːd ˌɒptɪmaɪˈzeɪʃən ðə ˈhjuːmən ˈkɒɡnɪtɪv ˈbændwɪdθ hæz bɪˈkʌm ði ˈʌltɪmət skeəs kəˈmɒdəti/",
      "traps": "Note linking in \"feed optimization\" [fiː-dɒp-] and catenation in \"In an era\" [ɪ-nə-nɪərə]."
    },
    {
      "id": "listen-2",
      "cefrLevel": "C1",
      "title": "Organizational Agility in Distributed Teams",
      "audioText": "Organizations that prioritize synchronous consensus often suffer from severe decision paralysis and diminished velocity.",
      "ipa": "/ˌɔːɡənaɪˈzeɪʃənz ðæt praɪˈɒrɪtaɪz ˈsɪŋkrənəs kənˈsɛnsəs ˈɒf(ə)n ˈsʌfər frəm sɪˈvɪər dɪˈsɪʒən pəˈræləsɪs ənd dɪˈmɪnɪʃt vɪˈlɒsɪti/",
      "traps": "Weak form \"frəm\"; the /t/ in \"often\" is usually silent [ˈɒfn̩ ˈsʌfə]."
    },
    {
      "id": "listen-3",
      "cefrLevel": "B2",
      "title": "The Paradox of Creative Constraints",
      "audioText": "Without arbitrary limitations to direct their focus, most creators fall prey to the paralysis of infinite choice.",
      "ipa": "/wɪˈðaʊt ˈɑːbɪtrəri ˌlɪmɪˈteɪʃənz tuː daɪˈrɛkt ðeə ˈfəʊkəs məʊst kriˈeɪtəz fɔːl preɪ tuː ðə pəˈræləsɪs ɒv ˈɪnfɪnɪt tʃɔɪs/",
      "traps": "Elision of final /t/ in \"most creators\" -> [məʊs kriˈeɪtəz]."
    },
    {
      "id": "listen-4",
      "cefrLevel": "B1",
      "title": "A System That Keeps Working",
      "audioText": "What looks like patience is usually just a system that keeps working while you are not looking at it.",
      "ipa": "/wɒt lʊks laɪk ˈpeɪʃəns ɪz ˈjuːʒuəli dʒʌst ə ˈsɪstəm ðət kiːps ˈwɜːkɪŋ waɪl juː ɑː nɒt ˈlʊkɪŋ æt ɪt/",
      "traps": "Weak /ðət/ for \"that\"; linking in \"looking at it\" [lʊkɪŋ‿æt‿ɪt]."
    },
    {
      "id": "listen-5",
      "cefrLevel": "B2",
      "title": "Why Meetings Multiply",
      "audioText": "Every unresolved question quietly schedules another meeting, and nobody notices until the calendar is full.",
      "ipa": "/ˈɛvri ˌʌnrɪˈzɒlvd ˈkwɛstʃən ˈkwaɪətli ˈʃɛdjuːlz əˈnʌðə ˈmiːtɪŋ ənd ˈnəʊbədi ˈnəʊtɪsɪz ʌnˈtɪl ðə ˈkælɪndə ɪz fʊl/",
      "traps": "Elision of /d/ in \"unresolved question\"; weak form /ənd/ in \"meeting and nobody\"."
    },
    {
      "id": "listen-6",
      "cefrLevel": "B2",
      "title": "The Cost of Context Switching",
      "audioText": "Each interruption costs far more than the seconds it takes, because the mind has to rebuild the whole picture.",
      "ipa": "/iːtʃ ˌɪntəˈrʌpʃən kɒsts fɑː mɔː ðən ðə ˈsɛkəndz ɪt teɪks bɪˈkɒz ðə maɪnd ˈhæs tə riːˈbɪld ðə həʊl ˈpɪktʃə/",
      "traps": "Weak \"to\" /tə/ and devoiced \"has to\" /ˈhæs tə/; elision of /t/ in \"costs far\" [kɒs fɑː]."
    },
    {
      "id": "listen-7",
      "cefrLevel": "B1",
      "title": "Trust and Transparency",
      "audioText": "People forgive a mistake they can see, but they rarely forgive one that was hidden from them.",
      "ipa": "/ˈpiːpl fəˈɡɪv ə mɪˈsteɪk ðeɪ kæn siː bʌt ðeɪ ˈreəli fəˈɡɪv wʌn ðət wəz ˈhɪdn̩ frəm ðəm/",
      "traps": "Unreleased /k/ in \"mistake they\" [mɪˈsteɪk̚ ðeɪ]: the /k/ is held, not dropped; weak forms /ðət/, /wəz/, /frəm/, /ðəm/."
    },
    {
      "id": "listen-8",
      "cefrLevel": "B1",
      "title": "Learning by Teaching",
      "audioText": "If you cannot explain an idea in plain words, you probably do not understand it as well as you think.",
      "ipa": "/ɪf juː ˈkænɒt ɪkˈspleɪn ən aɪˈdɪə ɪn pleɪn wɜːdz juː ˈprɒbəbli duː nɒt ˌʌndəˈstænd ɪt əz wɛl əz juː θɪŋk/",
      "traps": "Catenation in \"explain an idea\" [ɪk-spleɪ-nə-naɪ-dɪə]; intrusive /r/ in \"idea in\" (non-rhotic accents) [aɪˈdɪər‿ɪn]; assimilation /n/→[m] in \"in plain\" [ɪm pleɪn]."
    },
    {
      "id": "listen-9",
      "cefrLevel": "B1",
      "title": "The Slow Skill of Listening",
      "audioText": "Good listeners wait for the speaker to finish before they decide what they think about what was said.",
      "ipa": "/ɡʊd ˈlɪsnəz weɪt fə ðə ˈspiːkə tə ˈfɪnɪʃ bɪˈfɔː ðeɪ dɪˈsaɪd wɒt ðeɪ θɪŋk əˈbaʊt wɒt wəz sɛd/",
      "traps": "Weak /fə/ and /tə/; glottal /t/ in \"wait for\" and \"what they\" [weɪʔ fə], [wɒʔ ðeɪ]: the /t/ becomes a glottal stop rather than disappearing."
    },
    {
      "id": "listen-a1-1",
      "cefrLevel": "A1",
      "title": "A Greeting",
      "audioText": "Nice to meet you. How are you?",
      "ipa": "/naɪs tə miːt juː haʊ ə juː/",
      "traps": "Weak forms: 'to' and 'are' become /tə/ and /ə/. / Từ chức năng đọc yếu, nhẹ."
    },
    {
      "id": "listen-a1-2",
      "cefrLevel": "A1",
      "title": "Going Home",
      "audioText": "I go home at six.",
      "ipa": "/aɪ ɡəʊ həʊm ət sɪks/",
      "traps": "Weak form: 'at' is /ət/, not /æt/. / 'at' đọc nhẹ, không nhấn."
    },
    {
      "id": "listen-a1-3",
      "cefrLevel": "A1",
      "title": "Her Name",
      "audioText": "Her name is Anna.",
      "ipa": "/hɜː neɪm ɪz ˈænə/",
      "traps": "Linking: 'is' joins with 'Anna' as /ɪ-zæ/ in fast speech. / Nối âm cuối /z/ với nguyên âm sau."
    },
    {
      "id": "listen-a1-4",
      "cefrLevel": "A1",
      "title": "Three Cats",
      "audioText": "I have three cats.",
      "ipa": "/aɪ hæv θriː kæts/",
      "traps": "Say /θ/ in 'three' with the tongue between the teeth, not /s/ or /t/. / Đặt lưỡi giữa răng, đừng đọc thành /s/ hay /t/."
    },
    {
      "id": "listen-a1-5",
      "cefrLevel": "A1",
      "title": "Likes and Plurals",
      "audioText": "She likes apples and eggs.",
      "ipa": "/ʃiː laɪks ˈæplz ənd eɡz/",
      "traps": "Final -s: 'likes' ends in /s/ but 'eggs' ends in /z/. / Âm -s cuối: /s/ hay /z/ tùy âm đứng trước."
    },
    {
      "id": "listen-a1-6",
      "cefrLevel": "A1",
      "title": "Can and Can't",
      "audioText": "I can swim, but I can't run.",
      "ipa": "/aɪ kən swɪm bət aɪ kɑːnt rʌn/",
      "traps": "'can' is weak /kən/; 'can't' is strong /kɑːnt/ (RP; US /kænt/), so listen for the vowel. / 'can' đọc nhẹ, 'can't' đọc dài và rõ."
    },
    {
      "id": "listen-a2-1",
      "cefrLevel": "A2",
      "title": "Platform Announcement",
      "audioText": "The train to London leaves at ten past five. Please go to platform four and wait there.",
      "ipa": "/ðə ˈtreɪn tə ˈlʌndən ˈliːvz ət ˈten ˈpɑːst ˈfaɪv pliːz ɡəʊ tə ˈplætfɔːm ˈfɔːr ən ˈweɪt ðeə/",
      "traps": "Weak forms: \"to\", \"at\" and \"and\" sound like /tə/, /ət/ and /ən/. Little words are quiet and short (từ chức năng đọc rất nhẹ)."
    },
    {
      "id": "listen-a2-2",
      "cefrLevel": "A2",
      "title": "Too Loud in Class",
      "audioText": "Could you turn it off, please? I can't hear the teacher because it is very loud in here.",
      "ipa": "/kʊd ju ˈtɜːn ɪt ˈɒf pliːz aɪ ˈkɑːnt ˈhɪə ðə ˈtiːtʃə bɪˈkɒz ɪt ɪz ˈveri ˈlaʊd ɪn ˈhɪə/",
      "traps": "Linking: \"turn it off\" sounds like \"tur-ni-toff\" because the consonant joins the next vowel (nối âm phụ âm với nguyên âm)."
    },
    {
      "id": "listen-a2-3",
      "cefrLevel": "A2",
      "title": "Fish for Dinner",
      "audioText": "Yesterday I walked to the market and looked for fresh fish. The shop closed early, so I cooked pasta.",
      "ipa": "/ˈjestədeɪ aɪ ˈwɔːkt tə ðə ˈmɑːkɪt ən ˈlʊkt fə ˈfreʃ ˈfɪʃ ðə ˈʃɒp ˈkləʊzd ˈɜːli səʊ aɪ ˈkʊkt ˈpɑːstə/",
      "traps": "Past -ed: \"walked\", \"looked\" and \"cooked\" end in a quick /t/, and \"closed\" ends in /d/. It is easy to miss (đuôi -ed rất ngắn, dễ bỏ sót)."
    },
    {
      "id": "listen-a2-4",
      "cefrLevel": "A2",
      "title": "Sorry, I Can't Come",
      "audioText": "I'm sorry, but I can't come to dinner tonight. We haven't finished work and the boss isn't happy.",
      "ipa": "/aɪm ˈsɒri bət aɪ ˈkɑːnt ˈkʌm tə ˈdɪnə təˈnaɪt wi ˈhævnt ˈfɪnɪʃt ˈwɜːk ən ðə ˈbɒs ˈɪznt ˈhæpi/",
      "traps": "Contractions: \"I'm\", \"can't\", \"haven't\" and \"isn't\" are short and the final /t/ is weak, so listen for the stress on the verb (đuôi n't rất nhẹ, dễ nhầm với câu khẳng định)."
    },
    {
      "id": "listen-a2-5",
      "cefrLevel": "A2",
      "title": "Weekend Plans",
      "audioText": "What are you going to do this weekend? I'm going to visit my sister and watch a film.",
      "ipa": "/ˈwɒt ə ju ˈɡəʊɪŋ tə ˈduː ðɪs ˌwiːkˈend aɪm ˈɡəʊɪŋ tə ˈvɪzɪt maɪ ˈsɪstə ən ˈwɒtʃ ə ˈfɪlm/",
      "traps": "\"Going to\" often sounds like \"gonna\" /ˈɡʌnə/ in fast speech (going to đọc nhanh thành gonna)."
    },
    {
      "id": "listen-a2-6",
      "cefrLevel": "A2",
      "title": "Is This Seat Free?",
      "audioText": "Excuse me, is this seat free? Oh, yes, of course, please sit down. Would you like tea or coffee?",
      "ipa": "/ɪkˈskjuːs miː ɪz ðɪs ˈsiːt ˈfriː əʊ ˈjes əv ˈkɔːs pliːz ˈsɪt ˈdaʊn wʊd ju ˈlaɪk ˈtiː ɔː ˈkɒfi/",
      "traps": "Intonation: a yes/no question goes up at the end (free?), and a choice question goes up then down (tea or coffee). Listen to the pitch (nghe giọng lên xuống)."
    },
    {
      "id": "listen-b1-1",
      "cefrLevel": "B1",
      "title": "A Voicemail from Anna",
      "audioText": "Hi Sam, it's Anna. I'm running a bit late this morning, so please start the meeting without me. I'll call you back as soon as I get off the train.",
      "ipa": "/haɪ sæm ɪts ˈænə aɪm ˈrʌnɪŋ ə bɪt leɪt ðɪs ˈmɔːnɪŋ səʊ pliːz stɑːt ðə ˈmiːtɪŋ wɪˈðaʊt miː aɪl kɔːl juː bæk əz suːn əz aɪ ɡet ɒf ðə treɪn/",
      "traps": "Linking: the final consonant joins the next vowel, as in \"get off\" [ɡe-tɒf] and \"as soon as\" [ə-zsuː-nəz]. (Nối âm: phụ âm cuối nối với nguyên âm sau.)"
    },
    {
      "id": "listen-b1-2",
      "cefrLevel": "B1",
      "title": "Bridge Closed for Repairs",
      "audioText": "The city council has decided to close the old bridge for two months. Workers will repair the bridge next week, and drivers should expect long delays near the town centre.",
      "ipa": "/ðə ˈsɪti ˈkaʊnsl̩ həz dɪˈsaɪdɪd tə kləʊs ði əʊld brɪdʒ fə tuː mʌnθs ˈwɜːkəz wɪl rɪˈpeə ðə brɪdʒ nɛks wiːk ənd ˈdraɪvəz ʃəd ɪkˈspɛkt lɒŋ dɪˈleɪz nɪə ðə taʊn ˈsɛntə/",
      "traps": "Elision: the /t/ often disappears between consonants, so \"next week\" sounds like [nɛks wiːk]. (Nuốt âm: /t/ bị lược bỏ giữa hai phụ âm.)"
    },
    {
      "id": "listen-b1-3",
      "cefrLevel": "B1",
      "title": "A Lost Wallet",
      "audioText": "Last week I lost my wallet on the bus. A kind man found it and brought it to the station. There were ten pounds missing, but I was just happy to get it back.",
      "ipa": "/lɑːst wiːk aɪ lɒst maɪ ˈwɒlɪt ɒn ðə bʌs ə kaɪnd mæn faʊnd ɪt ənd brɔːt ɪt tə ðə ˈsteɪʃn̩ ðeə wə tɛn paʊndz ˈmɪsɪŋ bʌt aɪ wəz dʒʌst ˈhæpi tə ɡɛt ɪt bæk/",
      "traps": "Assimilation: a sound changes to match the next one, so \"ten pounds\" sounds like [tɛm paʊndz] and \"kind man\" like [kaɪm mæn]. (Đồng hóa âm: /n/ đổi thành /m/ trước /p/, /m/.)"
    },
    {
      "id": "listen-b1-4",
      "cefrLevel": "B1",
      "title": "Sleeping Better",
      "audioText": "If you want to sleep better, try to go to bed at the same time every night. You should also put your phone away an hour before you turn the light off.",
      "ipa": "/ɪf juː wɒnt tə sliːp ˈbɛtə traɪ tə ɡəʊ tə bɛd ət ðə seɪm taɪm ˈɛvri naɪt juː ʃəd ˈɔːlsəʊ pʊt jɔː fəʊn əˈweɪ ən ˈaʊə bɪˈfɔː juː tɜːn ðə laɪt ɒf/",
      "traps": "Weak forms: small words like \"to\", \"at\", \"the\" are said quickly as /tə/, /ət/, /ðə/. (Dạng yếu: các từ nhỏ đọc nhanh và nhẹ, thành âm /ə/.)"
    },
    {
      "id": "listen-b1-5",
      "cefrLevel": "B1",
      "title": "Two Years of English",
      "audioText": "I've been learning English for about two years now. I couldn't understand fast speakers at first, but they don't sound so quick anymore. I'm sure that daily practice has helped.",
      "ipa": "/aɪv biːn ˈlɜːnɪŋ ˈɪŋɡlɪʃ fər əˈbaʊt tuː jɪəz naʊ aɪ ˈkʊdnt ˌʌndəˈstænd fɑːst ˈspiːkəz ət fɜːst bʌt ðeɪ dəʊnt saʊnd səʊ kwɪk ˌɛniˈmɔː aɪm ʃɔː ðət ˈdeɪli ˈpræktɪs həz hɛlpt/",
      "traps": "Contractions: \"I've\", \"couldn't\", \"don't\", \"I'm\" are short and quick, so listen for the small sound. (Dạng rút gọn: nghe kỹ âm ngắn như I've, couldn't, don't.)"
    },
    {
      "id": "listen-b1-6",
      "cefrLevel": "B1",
      "title": "A Rainy Weekend",
      "audioText": "The weather forecast says it will rain all weekend. We wanted to go to the beach with our friends, but now we are planning a film night at home instead.",
      "ipa": "/ðə ˈwɛðə ˈfɔːkɑːst sɛz ɪt wɪl reɪn ɔːl ˌwiːkˈɛnd wiː ˈwɒntɪd tə ɡəʊ tə ðə biːtʃ wɪð ˈaʊə frɛndz bʌt naʊ wiː ɑː ˈplænɪŋ ə fɪlm naɪt ət həʊm ɪnˈstɛd/",
      "traps": "Sentence stress: the important words (weather, rain, beach, film) are louder and longer; the little words are weak. (Trọng âm câu: từ nội dung đọc mạnh, từ chức năng đọc nhẹ.)"
    },
    {
      "id": "listen-b2-1",
      "cefrLevel": "B2",
      "title": "Remote Team Retrospectives",
      "audioText": "Looking back at the last sprint, we definitely solved the database bottleneck, but we spent too much time in unscheduled catch-ups.",
      "ipa": "/ˈlʊkɪŋ bæk ət ðə lɑːst sprɪnt wi ˈdɛfɪnətli sɒlvd ðə ˈdeɪtəbeɪs ˈbɒtlnek bət wi spent tuː mʌtʃ taɪm ɪn ʌnˈʃɛdjuːld ˈkætʃʌps/",
      "traps": "Elision of /t/ in \"last sprint\" -> [lɑːs sprɪnt]; catenation in \"back at\" -> [bæ-kət]. (Nuốt âm /t/ và nối âm phụ âm - nguyên âm)."
    },
    {
      "id": "listen-b2-2",
      "cefrLevel": "B2",
      "title": "Customer Service De-escalation",
      "audioText": "I completely understand why that delivery delay caused frustration, and I'm going to look into tracking details right away.",
      "ipa": "/aɪ kəmˈpliːtli ˌʌndəˈstænd waɪ ðæt dɪˈlɪvəri dɪˈleɪ kɔːzd frʌsˈtreɪʃn̩ ənd aɪm ˈɡəʊɪŋ tə lʊk ˈɪntə ˈtrækɪŋ ˈdiːteɪlz raɪt əˈweɪ/",
      "traps": "Weak form of \"and\" -> /ənd/ or /ən/; linking in \"look into\" -> [lʊ-kɪn-tə]. (Dạng yếu của liên từ và nối âm trôi chảy)."
    },
    {
      "id": "listen-b2-3",
      "cefrLevel": "B2",
      "title": "Urban Commuting and Active Travel",
      "audioText": "Switching to an electric bicycle cut my commute in half, even though cycling in heavy rain takes some getting used to.",
      "ipa": "/ˈswɪtʃɪŋ tuː ən ɪˈlɛktrɪk ˈbaɪsɪkl kʌt maɪ kəˈmjuːt ɪn hɑːf ˈiːvn̩ ðəʊ ˈsaɪklɪŋ ɪn ˈhɛvi reɪn teɪks sʌm ˈɡɛtɪŋ ˈjuːst tə/",
      "traps": "Assimilation and reduction in \"used to\" -> [juːs tə]; unreleased /t/ in \"cut my\" [kʌt̚ maɪ]."
    },
    {
      "id": "listen-b2-4",
      "cefrLevel": "B2",
      "title": "Negotiating Flexible Working Hours",
      "audioText": "As long as our core project deadlines are met, allowing the team to choose their morning hours improves both morale and focus.",
      "ipa": "/əz lɒŋ əz ˈaʊə kɔː ˈprɒdʒɛkt ˈdɛdlaɪnz ɑː mɛt əˈlaʊɪŋ ðə tiːm tə tʃuːz ðeə ˈmɔːnɪŋ ˈaʊəz ɪmˈpruːvz bəʊθ məˈrɑːl ənd ˈfəʊkəs/",
      "traps": "Weak forms in \"as long as\" -> [əz lɒŋ əz]; \"as\" is unstressed /əz/ both times."
    },
    {
      "id": "listen-b2-5",
      "cefrLevel": "B2",
      "title": "Preparing for an Industry Presentation",
      "audioText": "We should keep our initial slides simple, so the audience can absorb the core findings before we open the floor to questions.",
      "ipa": "/wi ʃəd kiːp ˈaʊər ɪˈnɪʃl slaɪdz ˈsɪmpl səʊ ði ˈɔːdiəns kən əbˈzɔːb ðə kɔː ˈfaɪndɪŋz bɪˈfɔː wi ˈəʊpən ðə flɔː tə ˈkwɛstʃənz/",
      "traps": "Elision of /d/ in \"slides simple\" -> [slaɪz ˈsɪmpl] (may sound devoiced, [slaɪs]); weak \"can\" -> /kən/ before main verb."
    },
    {
      "id": "listen-b2-6",
      "cefrLevel": "B2",
      "title": "Evaluating Subscription Services",
      "audioText": "Most users rarely notice small monthly charges until they review their annual bank statement and calculate the total expense.",
      "ipa": "/məʊst ˈjuːzəz ˈreəli ˈnəʊtɪs smɔːl ˈmʌnθli ˈtʃɑːdʒɪz ənˈtɪl ðeɪ rɪˈvjuː ðeər ˈænjuəl bæŋk ˈsteɪtmənt ənd ˈkælkjʊleɪt ðə ˈtəʊtl ɪkˈspɛns/",
      "traps": "Unreleased /k/ in \"bank statement\" [bæŋk̚ ˈsteɪtmənt]; weak \"and\" -> /ənd/."
    },
    {
      "id": "listen-c1-1",
      "cefrLevel": "C1",
      "title": "Academic Peer Review Feedback",
      "audioText": "The reviewer questioned our sample selection methodology, arguing that the pilot cohort was too homogeneous to support broader generalizations.",
      "ipa": "/ðə rɪˈvjuːə ˈkwɛstʃənd ˈaʊə ˈsɑːmpl sɪˈlɛkʃn̩ ˌmɛθəˈdɒlədʒi ˈɑːɡjuːɪŋ ðət ðə ˈpaɪlət ˈkəʊhɔːt wəz tuː ˌhɒməʊˈdʒiːniəs tə səˈpɔːt ˈbrɔːdə ˌdʒɛnrəlaɪˈzeɪʃənz/",
      "traps": "Weak forms in \"that the\" -> [ðət ðə] and \"to support\" -> [tə səˈpɔːt]; unreleased /t/ in \"support broader\" [səˈpɔːt̚ ˈbrɔːdə]."
    },
    {
      "id": "listen-c1-2",
      "cefrLevel": "C1",
      "title": "Balancing Speed and Quality in Engineering",
      "audioText": "Rushing code to production without adequate automated testing saves days initially, but often costs weeks in emergency patching.",
      "ipa": "/ˈrʌʃɪŋ kəʊd tə prəˈdʌkʃn̩ wɪˈðaʊt ˈædɪkwət ˈɔːtəmeɪtɪd ˈtɛstɪŋ seɪvz deɪz ɪˈnɪʃəli bət ˈɒf(ə)n kɒsts wiːks ɪn ɪˈmɜːdʒənsi ˈpætʃɪŋ/",
      "traps": "Elision of /t/ in \"costs weeks\" -> [kɒs wiːks]; reduction of unstressed vowel in \"production\" -> /prəˈdʌkʃn̩/."
    },
    {
      "id": "listen-c1-3",
      "cefrLevel": "C1",
      "title": "Data Governance and User Trust",
      "audioText": "Transparent privacy policies and strict internal access controls are essential if organizations expect to retain user trust over time.",
      "ipa": "/trænsˈpærənt ˈprɪvəsi ˈpɒləsiz ənd strɪkt ɪnˈtɜːnl ˈæksɛs kənˈtrəʊlz ɑːr ɪˈsɛnʃl ɪf ˌɔːɡənaɪˈzeɪʃənz ɪkˈspɛkt tə rɪˈteɪn ˈjuːzə trʌst ˈəʊvə taɪm/",
      "traps": "Linking /r/ in \"are essential\" -> [ɑːr‿ɪˈsɛnʃl]; weak \"to\" -> /tə/ in \"expect to retain\"."
    },
    {
      "id": "listen-c1-4",
      "cefrLevel": "C1",
      "title": "Navigating Unclear Business Requirements",
      "audioText": "When requirements remain ambiguous, schedule a brief discovery workshop rather than spending days building on unchecked assumptions.",
      "ipa": "/wɛn rɪˈkwaɪəmənts rɪˈmeɪn æmˈbɪɡjuəs ˈʃɛdjuːl ə briːf dɪˈskʌvəri ˈwɜːkʃɒp ˈrɑːðə ðən ˈspɛndɪŋ deɪz ˈbɪldɪŋ ɒn ʌnˈtʃɛkt əˈsʌmpʃənz/",
      "traps": "Catenation in \"building on\" -> [ˈbɪl-dɪ-ŋɒn]; linking in \"unchecked assumptions\" [ʌnˈtʃɛk-təˈsʌmpʃənz]."
    },
    {
      "id": "listen-c1-5",
      "cefrLevel": "C1",
      "title": "Cross-Functional Alignment in Large Projects",
      "audioText": "Aligning design, product, and engineering teams early in development prevents conflicting expectations from derailing delivery milestones.",
      "ipa": "/əˈlaɪnɪŋ dɪˈzaɪn ˈprɒdʌkt ənd ˌɛndʒɪˈnɪərɪŋ tiːmz ˈɜːli ɪn dɪˈvɛləpmənt prɪˈvɛnts kənˈflɪktɪŋ ˌɛkspɛkˈteɪʃənz frəm dɪˈreɪlɪŋ dɪˈlɪvəri ˈmaɪlstəʊnz/",
      "traps": "Weak \"and\" -> /ənd/ or /ən/; linking in \"teams early\" [tiːmz‿ɜːli]."
    },
    {
      "id": "listen-c1-6",
      "cefrLevel": "C1",
      "title": "Managing Media Relations Under Scrutiny",
      "audioText": "When handling press inquiries about sensitive policy decisions, provide verifiable factual statements rather than speculative commentary.",
      "ipa": "/wɛn ˈhændlɪŋ prɛs ɪnˈkwaɪəriz əˈbaʊt ˈsɛnsətɪv ˈpɒləsi dɪˈsɪʒənz prəˈvaɪd ˈvɛrɪfaɪəbl ˈfæktʃuəl ˈsteɪtmənts ˈrɑːðə ðən ˈspɛkjʊlətɪv ˈkɒməntri/",
      "traps": "Weak form of \"than\" -> /ðən/ in \"rather than\"; the /t/ in \"statements\" is often unreleased [ˈsteɪt̚mənts]."
    },
    {
      "id": "listen-c2-1",
      "cefrLevel": "C2",
      "title": "Nuance and Register in Diplomatic Notes",
      "audioText": "The diplomatic communiqué relied on carefully calibrated ambiguity to sustain formal negotiations while avoiding binding commitments.",
      "ipa": "/ðə ˌdɪpləˈmætɪk kəˈmjuːnɪkeɪ rɪˈlaɪd ɒn ˈkeəfəli ˈkælɪbreɪtɪd ˌæmbɪˈɡjuːəti tə səˈsteɪn ˈfɔːml nɪˌɡəʊʃiˈeɪʃənz waɪl əˈvɔɪdɪŋ ˈbaɪndɪŋ kəˈmɪtmənts/",
      "traps": "Complex stress patterns in \"communiqué\" and \"ambiguity\"; weak form \"to\" before \"sustain\"."
    },
    {
      "id": "listen-c2-2",
      "cefrLevel": "C2",
      "title": "Independent Audit and Compliance Scrutiny",
      "audioText": "Independent auditors noted that repeated overrides of internal compliance warnings reflected an organizational vulnerability requiring immediate board review.",
      "ipa": "/ˌɪndɪˈpɛndənt ˈɔːdɪtəz ˈnəʊtɪd ðət rɪˈpiːtɪd ˌəʊvəˈraɪdz ɒv ɪnˈtɜːnl kəmˈplaɪəns ˈwɔːnɪŋz rɪˈflɛktɪd ən ˌɔːɡənaɪˈzeɪʃənl ˌvʌlnərəˈbɪləti rɪˈkwaɪərɪŋ ɪˈmiːdiət bɔːd rɪˈvjuː/",
      "traps": "Weak \"that\" -> /ðət/ in \"noted that\"; linking in \"repeated overrides\" [rɪˈpiːtɪ-dəʊvəˈraɪdz]; unstressed reduction in \"organizational vulnerability\"."
    },
    {
      "id": "listen-c2-3",
      "cefrLevel": "C2",
      "title": "Philosophical Frameworks in Algorithmic Ethics",
      "audioText": "Distinguishing between mathematical optimization and genuine ethical evaluation remains a central consideration for researchers studying automated decision systems.",
      "ipa": "/dɪˈstɪŋɡwɪʃɪŋ bɪˈtwiːn ˌmæθəˈmætɪkl ˌɒptɪmaɪˈzeɪʃən ənd ˈdʒɛnjuɪn ˈɛθɪkl ɪˌvæljuˈeɪʃən rɪˈmeɪnz ə ˈsɛntrəl kənˌsɪdəˈreɪʃən fə rɪˈsɜːtʃəz ˈstʌdiɪŋ ˈɔːtəmeɪtɪd dɪˈsɪʒən ˈsɪstəmz/",
      "traps": "Linking in \"genuine ethical evaluation\" [ˈdʒɛnjuɪ-nɛθɪ-kl̩]; weak \"for\" -> /fə/."
    },
    {
      "id": "listen-c2-4",
      "cefrLevel": "C2",
      "title": "Macroeconomic Volatility and Capital Reserves",
      "audioText": "Central banking authorities emphasized that maintaining countercyclical capital buffers ensures financial institutions can absorb sudden liquidity contractions without destabilizing credit markets.",
      "ipa": "/ˈsɛntrəl ˈbæŋkɪŋ ɔːˈθɒrətiz ˈɛmfəsaɪzd ðət meɪnˈteɪnɪŋ ˌkaʊntəˈsɪklɪkl ˈkæpɪtl ˈbʌfəz ɪnˈʃʊəz faɪˈnænʃl ˌɪnstɪˈtjuːʃənz kən əbˈzɔːb ˈsʌdn lɪˈkwɪdəti kənˈtrækʃənz wɪˈðaʊt diːˈsteɪbəlaɪzɪŋ ˈkrɛdɪt ˈmɑːkɪts/",
      "traps": "Assimilation inside \"banking\": /n/ -> [ŋ] before /k/ [ˈbæŋkɪŋ]; linking in \"can absorb\" [kən‿əbˈzɔːb]; glottal stop in \"credit markets\"."
    },
    {
      "id": "listen-a1-conv-1",
      "cefrLevel": "A1",
      "title": "Ordering Morning Coffee",
      "audioText": "Good morning! Can I help you? Yes, please. I would like a hot coffee and a small muffin. Sure! For here or to go? To go, please. How much is that? That is four dollars. Here you go. Thank you very much. Have a nice day!",
      "ipa": "/ɡʊd ˈmɔːnɪŋ kən aɪ ˈhɛlp juː jɛs pliːz aɪ wʊd laɪk ə hɒt ˈkɒfi ənd ə smɔːl ˈmʌfɪn ʃʊə fə hɪər ɔː tə ɡəʊ tə ɡəʊ pliːz haʊ mʌtʃ ɪz ðæt ðæt ɪz fɔː ˈdɒləz hɪə juː ɡəʊ ˈθæŋk juː ˈvɛri mʌtʃ hæv ə naɪs deɪ/",
      "traps": "Weak forms: \"can\" -> /kən/, \"for\" -> /fə/, \"to\" -> /tə/. Notice rising tone on \"For here or to go?\" (giọng lên ở câu lựa chọn rồi hạ xuống cuối câu)."
    },
    {
      "id": "listen-a1-conv-2",
      "cefrLevel": "A1",
      "title": "Finding the Bus Stop",
      "audioText": "Excuse me, where is the bus stop? It is near the park. Go straight and turn right at the big bank. Is it far? No, it is very close. About three minutes on foot. Thank you so much! You are welcome.",
      "ipa": "/ɪkˈskjuːs miː wɛər ɪz ðə ˈbʌs stɒp ɪt ɪz nɪə ðə pɑːk ɡəʊ streɪt ənd tɜːn raɪt æt ðə bɪɡ bæŋk ɪz ɪt fɑː nəʊ ɪt ɪz ˈvɛri kləʊs əˈbaʊt θriː ˈmɪnɪts ɒn fʊt ˈθæŋk juː səʊ mʌtʃ juː ɑː ˈwɛlkəm/",
      "traps": "Linking in \"where is\" [wɛər‿ɪz], \"turn right at\" [tɜːn raɪt‿æt]. Keep final /s/ in \"close\" and \"bus\" (đừng bỏ âm đuôi /s/)."
    },
    {
      "id": "listen-a1-conv-3",
      "cefrLevel": "A1",
      "title": "Buying Fruit at the Market",
      "audioText": "Hello, do you have fresh oranges? Yes, we do. They are very sweet today. Great! Can I have one kilo of oranges and six bananas, please? Here you are. Do you need a bag? Yes, please. Thank you!",
      "ipa": "/həˈləʊ dʊ juː hæv frɛʃ ˈɒrɪndʒɪz jɛs wiː duː ðeɪ ɑː ˈvɛri swiːt təˈdeɪ ɡreɪt kən aɪ hæv wʌn ˈkiːləʊ əv ˈɒrɪndʒɪz ənd sɪks bəˈnɑːnəz pliːz hɪə juː ɑː dʊ juː niːd ə bæɡ jɛs pliːz ˈθæŋk juː/",
      "traps": "Weak \"of\" -> /əv/ in \"kilo of oranges\". Watch plural endings: \"oranges\" /ɪz/, \"bananas\" /z/ (phân biệt âm cuối số nhiều)."
    },
    {
      "id": "listen-a1-conv-4",
      "cefrLevel": "A1",
      "title": "Talking About the Weather",
      "audioText": "Oh, it is raining again! Do you have an umbrella? No, I left it at home. We can share mine. That is very kind of you. Where are you going? Just to the train station. Me too! Let us walk together.",
      "ipa": "/əʊ ɪt ɪz ˈreɪnɪŋ əˈɡɛn dʊ juː hæv ən ʌmˈbrɛlə nəʊ aɪ lɛft ɪt æt həʊm wiː kən ʃɛə maɪn ðæt ɪz ˈvɛri kaɪnd əv juː wɛər ɑː juː ˈɡəʊɪŋ dʒʌst tə ðə treɪn ˈsteɪʃən miː tuː lɛt ʌs wɔːk təˈɡɛðə/",
      "traps": "Linking in \"left it at\" [lɛft‿ɪt‿æt] and \"kind of\" [kaɪnd‿əv]. Weak \"an\" -> /ən/ before vowel sound."
    },
    {
      "id": "listen-a1-conv-5",
      "cefrLevel": "A1",
      "title": "What Time Is It?",
      "audioText": "Hi, do you have the time? Yes, it is half past eight. Oh no, I am late for class! Where is your class? In room twenty-four on the second floor. Run! You can still make it. Thanks, see you later!",
      "ipa": "/haɪ dʊ juː hæv ðə taɪm jɛs ɪt ɪz hɑːf pɑːst eɪt əʊ nəʊ aɪ æm leɪt fə klɑːs wɛər ɪz jɔː klɑːs ɪn ruːm ˈtwɛnti fɔːr ɒn ðə ˈsɛkənd flɔː rʌn juː kən stɪl meɪk ɪt θæŋks siː juː ˈleɪtə/",
      "traps": "Linking in \"make it\" [meɪk‿ɪt] and \"half past eight\" [hɑːf pɑːst‿eɪt]. Notice /θ/ in \"thanks\" (đặt nhẹ đầu lưỡi giữa hai răng)."
    },
    {
      "id": "listen-a1-conv-6",
      "cefrLevel": "A1",
      "title": "Meeting a Classmate",
      "audioText": "Hi, I am Linh. What is your name? My name is Tom. Nice to meet you, Linh. Nice to meet you too! Where are you from? I am from Canada. And you? I am from Da Nang. Welcome to our class!",
      "ipa": "/haɪ aɪ æm lɪŋ wɒt ɪz jɔː neɪm maɪ neɪm ɪz tɒm naɪs tə miːt juː lɪŋ naɪs tə miːt juː tuː wɛər ɑː juː frɒm aɪ æm frɒm ˈkænədə ænd juː aɪ æm frɒm dɑː næŋ ˈwɛlkəm tə ˈaʊə klɑːs/",
      "traps": "Notice assimilation in \"meet you\" -> often sounds like [miːtʃuː] in fast speech. Keep \"from\" clear at the end of the question."
    },
    {
      "id": "listen-a2-conv-1",
      "cefrLevel": "A2",
      "title": "Checking Into a Small Hotel",
      "audioText": "Good afternoon, I have a reservation under the name Tran. Welcome! Let me check. Yes, a double room for three nights. May I see your passport, please? Sure, here it is. What time is breakfast served? Breakfast is from seven to ten in the dining room on the first floor. And here is your key card, room 412. The elevator is just to your left.",
      "ipa": "/ɡʊd ˌɑːftəˈnuːn aɪ hæv ə ˌrɛzəˈveɪʃən ˈʌndə ðə neɪm træn ˈwɛlkəm lɛt miː tʃɛk jɛs ə ˈdʌbl ruːm fə θriː naɪts meɪ aɪ siː jɔː ˈpɑːspɔːt pliːz ʃʊə hɪər ɪt ɪz wɒt taɪm ɪz ˈbrɛkfəst sɜːvd ˈbrɛkfəst ɪz frəm ˈsɛvən tə tɛn ɪn ðə ˈdaɪnɪŋ ruːm ɒn ðə fɜːst flɔː/",
      "traps": "Linking in \"here it is\" [hɪər‿ɪt‿ɪz] and \"check in\" rhythm. Weak forms: \"for\" -> /fə/, \"from\" -> /frəm/, \"to\" -> /tə/."
    },
    {
      "id": "listen-a2-conv-2",
      "cefrLevel": "A2",
      "title": "Ordering Dinner With a Friend",
      "audioText": "Are you ready to order yet? I think so. I will have the grilled chicken with rice and a glass of iced tea. Sounds great. What about you? I am going to try the vegetable soup and some garlic bread. Oh, could we also ask for no peanuts in the soup? Of course! I will let the kitchen know right away.",
      "ipa": "/ɑː juː ˈrɛdi tə ˈɔːdə jɛt aɪ θɪŋk səʊ aɪ wɪl hæv ðə ɡrɪld ˈtʃɪkɪn wɪð raɪs ənd ə ɡlɑːs əv aɪst tiː saʊndz ɡreɪt wɒt əˈbaʊt juː aɪ æm ˈɡəʊɪŋ tə traɪ ðə ˈvɛdʒtəbl suːp ənd sʌm ˈɡɑːlɪk brɛd/",
      "traps": "Notice fast \"going to\" -> often heard as \"gonna\" [ˈɡɒnə]. Note \"vegetable\" has 3 syllables /ˈvɛdʒ-tə-bl/, not 4."
    },
    {
      "id": "listen-a2-conv-3",
      "cefrLevel": "A2",
      "title": "At the Pharmacy",
      "audioText": "Excuse me, do you have something for a sore throat and a mild cough? Yes, these honey lozenges work really well. Should I take them after meals? You can take one every three to four hours, and drink plenty of warm water. If the fever gets worse, you should see a doctor. Got it, thank you. How much are they? They are six fifty.",
      "ipa": "/ɪkˈskjuːs miː dʊ juː hæv ˈsʌmθɪŋ fər ə sɔː θrəʊt ənd ə maɪld kɒf jɛs ðiːz ˈhʌni ˈlɒzɪndʒɪz wɜːk ˈrɪəli wɛl ʃʊd aɪ teɪk ðəm ˈɑːftə miːlz/",
      "traps": "Linking in \"for a\" [fər‿ə] and \"after meals\". Pay attention to \"sore throat\" — final /t/ is crisp before a pause, softer in fast speech."
    },
    {
      "id": "listen-a2-conv-4",
      "cefrLevel": "A2",
      "title": "Planning a Saturday Trip",
      "audioText": "Hey, do you want to visit the beach this Saturday? I would love to, but I heard it might rain in the morning. Oh, really? Then how about going to the museum instead, and grabbing lunch nearby? That sounds like a much better plan. Let us meet at the coffee shop across from the station at ten thirty. Perfect, I will bring my camera!",
      "ipa": "/heɪ dʊ juː wɒnt tə ˈvɪzɪt ðə biːtʃ ðɪs ˈsætədeɪ aɪ wʊd lʌv tə bʌt aɪ hɜːd ɪt maɪt reɪn ɪn ðə ˈmɔːnɪŋ əʊ ˈrɪəli ðɛn haʊ əˈbaʊt ˈɡəʊɪŋ tə ðə mjuːˈziːəm ɪnˈstɛd/",
      "traps": "In natural speech, \"want to\" reduces to [ˈwɒnə] and \"would love to\" uses weak /tə/. Notice \"heard\" has the vowel /ɜː/."
    },
    {
      "id": "listen-a2-conv-5",
      "cefrLevel": "A2",
      "title": "Returning a Shirt at a Store",
      "audioText": "Hi, I bought this blue shirt yesterday, but it is a bit too tight. Do you have a larger size? Let me check the rack for you. Yes, we have one medium left. Do you still have your receipt? Yes, it is right here in my wallet. Great, I can exchange it for you right away. Would you like to try it on first? No need, medium usually fits me well.",
      "ipa": "/haɪ aɪ bɔːt ðɪs bluː ʃɜːt ˈjɛstədeɪ bʌt ɪt ɪz ə bɪt tuː taɪt dʊ juː hæv ə ˈlɑːdʒə saɪz lɛt miː tʃɛk ðə ræk fə juː/",
      "traps": "Linking in \"try it on\" [traɪ‿ɪt‿ɒn] and \"bit too tight\" (two /t/ sounds merge into one longer stop). Weak \"for you\" -> /fə juː/."
    },
    {
      "id": "listen-a2-conv-6",
      "cefrLevel": "A2",
      "title": "Calling About a Late Delivery",
      "audioText": "Hello, I ordered a desk lamp online on Tuesday, and the tracking says it arrived today, but I cannot find the box. I am sorry about that. Could you check if a neighbor signed for it, or if it is by the side gate? Oh, wait a second. Let me look near the mailbox. Ah, there it is behind the flower pot! Sorry to bother you. No problem at all, glad you found it!",
      "ipa": "/həˈləʊ aɪ ˈɔːdəd ə dɛsk læmp ˈɒnlaɪn ɒn ˈtjuːzdeɪ ənd ðə ˈtrækɪŋ sɛz ɪt əˈraɪvd təˈdeɪ bʌt aɪ ˈkænɒt faɪnd ðə bɒks/",
      "traps": "Notice \"signed for it\" [saɪnd fər‿ɪt] and \"there it is\" [ðɛər‿ɪt‿ɪz]. Past tense \"ordered\" ends in /d/, not /ɪd/."
    },
    {
      "id": "listen-b1-conv-1",
      "cefrLevel": "B1",
      "title": "Coffee-Break Catch-Up at Work",
      "audioText": "Morning! You look a little tired today. Everything okay? Yeah, I am fine—I just stayed up late finishing the quarterly slides for our client call this morning. Tell me about it. Those last-minute chart changes always take twice as long as you expect. How did the call go, though? Surprisingly well! They liked the new timeline and only asked us to adjust two small numbers. Nice! You definitely deserve a quiet lunch break after that.",
      "ipa": "/ˈmɔːnɪŋ juː lʊk ə ˈlɪtl ˈtaɪəd təˈdeɪ ˈɛvrɪθɪŋ əʊˈkeɪ jɛə aɪ æm faɪn aɪ dʒʌst steɪd ʌp leɪt ˈfɪnɪʃɪŋ ðə ˈkwɔːtəli slaɪdz fər ˈaʊə ˈklaɪənt kɔːl ðɪs ˈmɔːnɪŋ/",
      "traps": "Linking in \"stayed up\" [steɪd‿ʌp] and \"twice as long\" [twaɪs‿əz lɒŋ]. Notice the discourse marker \"though\" at the end of a question lowers tone slightly."
    },
    {
      "id": "listen-b1-conv-2",
      "cefrLevel": "B1",
      "title": "Reporting a Leak to the Landlord",
      "audioText": "Hi David, sorry to bother you during lunch, but the pipe under my kitchen sink started dripping steadily last night. Oh no, is it getting worse? It slows down when I turn off the main tap, and I placed a bucket underneath so the wood cabinet stays dry. Thanks for catching that early. I will ask our plumber to stop by tomorrow morning between nine and eleven. Would you be home then? Yes, I am working remotely tomorrow, so just have him buzz apartment 3B.",
      "ipa": "/haɪ ˈdeɪvɪd ˈsɒri tə ˈbɒðə juː ˈdjʊərɪŋ lʌntʃ bʌt ðə paɪp ˈʌndə maɪ ˈkɪtʃɪn sɪŋk ˈstɑːtɪd ˈdrɪpɪŋ ˈstɛdɪli lɑːst naɪt/",
      "traps": "Weak \"to\" and \"for\" throughout. Notice final /t/ deletion in \"last night\" [lɑːs naɪt] before the nasal /n/."
    },
    {
      "id": "listen-b1-conv-3",
      "cefrLevel": "B1",
      "title": "Politely Turning Down an Invite",
      "audioText": "Hey, a few of us from the running club are grabbing ramen tonight after work. Want to come along? Oh, I really wish I could, but I promised my sister I would help her move some boxes tonight. That makes total sense—moving always takes forever. Do you want to join us next Wednesday instead? Absolutely, count me in! Just drop the address in the group chat a day before so I do not forget.",
      "ipa": "/heɪ ə fjuː əv ʌs frəm ðə ˈrʌnɪŋ klʌb ɑː ˈɡræbɪŋ ˈrɑːmən təˈnaɪt ˈɑːftə wɜːk wɒnt tə kʌm əˈlɒŋ/",
      "traps": "Notice fast chunk \"a few of us\" [ə fjuː‿əv‿ʌs] and phrasal verb linking \"come along\" [kʌm‿əˈlɒŋ], \"count me in\" [kaʊnt miː‿ɪn]."
    },
    {
      "id": "listen-b1-conv-4",
      "cefrLevel": "B1",
      "title": "Rescheduling a Dentist Appointment",
      "audioText": "Good morning, Bright Smile Dental, how may I help you? Hi, I have an appointment scheduled for this Thursday at two o'clock, but something urgent came up at work. Could I move it to next week? Let me check our calendar. We have an opening on Tuesday morning at ten or Wednesday afternoon at three thirty. Tuesday at ten works great for me. All right, I have updated your booking and will send a confirmation text shortly.",
      "ipa": "/ɡʊd ˈmɔːnɪŋ braɪt smaɪl ˈdɛntl haʊ meɪ aɪ ˈhɛlp juː haɪ aɪ hæv ən əˈpɔɪntmənt ˈʃɛdjuːld fə ðɪs ˈθɜːzdeɪ æt tuː əˈklɒk/",
      "traps": "Phrasal verb \"came up\" links smoothly [keɪm‿ʌp]. Note UK /ˈʃɛdjuːl/ vs US /ˈskɛdʒuːl/ for \"schedule\"."
    },
    {
      "id": "listen-b1-conv-5",
      "cefrLevel": "B1",
      "title": "Talking About a Weekend Trip",
      "audioText": "How was your trip to the mountains? Honestly, it was just what I needed. The air was cool, the trails were quiet, and we hardly looked at our phones for two whole days. That sounds amazing. Did the weather hold up? Mostly, yes—we got a quick shower on Saturday afternoon, so we ducked into a little bakery and drank hot chocolate until it passed. Now I am definitely adding that town to my travel list.",
      "ipa": "/haʊ wɒz jɔː trɪp tə ðə ˈmaʊntɪnz ˈɒnɪstli ɪt wɒz dʒʌst wɒt aɪ ˈniːdɪd ði ɛə wɒz kuːl ðə treɪlz wɜː ˈkwaɪət/",
      "traps": "Silent /h/ in \"honestly\" [ˈɒnɪstli]. Phrasal verbs link tightly: \"hold up\" [həʊld‿ʌp], \"ducked into\" [dʌkt‿ˈɪntə]. Notice \"the air\" uses /ði/ before a vowel."
    },
    {
      "id": "listen-b1-conv-6",
      "cefrLevel": "B1",
      "title": "Asking a Friend for Tech Help",
      "audioText": "Hey, do you have a minute? My laptop keeps disconnecting from the office Wi-Fi every ten minutes, and I have a video call coming up. Have you tried forgetting the network and reconnecting? Actually, I only restarted the browser. Let me show you—open Settings, click Wi-Fi, hit Forget, and then sign back in. Oh, that reconnected right away and looks much faster! Thanks, you just saved my afternoon meeting.",
      "ipa": "/heɪ dʊ juː hæv ə ˈmɪnɪt maɪ ˈlæptɒp kiːps ˌdɪskəˈnɛktɪŋ frəm ði ˈɒfɪs ˈwaɪfaɪ ˈɛvri tɛn ˈmɪnɪts/",
      "traps": "Linking in \"have a minute\" [hæv‿ə ˈmɪnɪt] and \"sign back in\" [saɪn bæk‿ɪn]. Note syllable stress in \"restarting\" and \"disconnecting\"."
    },
    {
      "id": "listen-b2-conv-1",
      "cefrLevel": "B2",
      "title": "Handling a Group Bill Mix-Up",
      "audioText": "Excuse me, I hate to bring this up when you are busy, but I think there might be a small mix-up on our table's bill. Not a problem at all—let me look closely. I see two extra appetizers and a sparkling water that we never ordered. Ah, you are right, those belong to the booth right behind you. My apologies! Let me pull them off right away and print a corrected receipt. Would you prefer to pay on one card or split it four ways?",
      "ipa": "/ɪkˈskjuːs miː aɪ heɪt tə brɪŋ ðɪs ʌp wɛn juː ɑː ˈbɪzi bʌt aɪ θɪŋk ðɛə maɪt biː ə smɔːl ˈmɪksʌp ɒn ˈaʊə ˈteɪblz bɪl/",
      "traps": "Softening hedges: \"I hate to bring this up\" and \"I think there might be\" make disagreement polite. Linking: \"bring this up\" [brɪŋ ðɪs‿ʌp], \"pull them off\" [pʊl ðəm‿ɒf]."
    },
    {
      "id": "listen-b2-conv-2",
      "cefrLevel": "B2",
      "title": "Answering a Job Interview Question",
      "audioText": "Could you walk me through a time when you had to adjust a plan at the last minute? Sure. Earlier this year, a key vendor pushed back their delivery by ten days right before a product launch. Rather than delaying everything, I mapped out which features could ship with our existing components and pitched a phased rollout to leadership. Our marketing team got clear dates, and customers received the core release right on schedule. Looking back, I would have built a buffer into our vendor timeline much earlier.",
      "ipa": "/kʊd juː wɔːk miː θruː ə taɪm wɛn juː hæd tə əˈdʒʌst ə plæn æt ðə lɑːst ˈmɪnɪt ʃʊə ˈɜːliə ðɪs jɪə/",
      "traps": "Natural chunks: \"walk me through\", \"pushed back\", \"mapped out\", \"looking back\". Notice reduced \"to\" in \"had to adjust\" [hæd tə‿əˈdʒʌst]."
    },
    {
      "id": "listen-b2-conv-3",
      "cefrLevel": "B2",
      "title": "Giving Balanced Feedback to a Teammate",
      "audioText": "I really appreciated how naturally you opened the demo—the customer story immediately grabbed everyone's attention. Thanks, I practiced that part a few times. Where I think you could make it even sharper is on the pricing slides. There is a lot of text on screen, so people start reading instead of listening to you. That makes sense. Would you recommend cutting the bullets in half and moving the detailed breakdown to an appendix? Exactly. Keep the headline metric big and bold, and let your voice carry the explanation.",
      "ipa": "/aɪ ˈrɪəli əˈpriːʃieɪtɪd haʊ ˈnætʃərəli juː ˈəʊpənd ðə ˈdɛməʊ ðə ˈkʌstəmə ˈstɔːri ɪˈmiːdiətli ɡræbd ˈɛvrɪwʌnz əˈtɛnʃən/",
      "traps": "Notice contrastive stress on \"reading instead of listening\". Linking in \"cut the bullets in half\" and \"keep the headline\"."
    },
    {
      "id": "listen-b2-conv-4",
      "cefrLevel": "B2",
      "title": "Discussing Remote vs Office Days",
      "audioText": "Our team is debating whether to keep two or three office days a week. What is your take? Honestly, I think it depends on the kind of work people are doing. For deep writing or coding, quiet mornings at home easily beat an open-plan floor. On the other hand, quick whiteboard brainstorming and onboarding new hires happen way faster face to face. Maybe the sweet spot is clustering meetings onto Tuesday and Wednesday, while protecting the other days for focused work.",
      "ipa": "/ˈaʊə tiːm ɪz dɪˈbeɪtɪŋ ˈwɛðə tə kiːp tuː ɔː θriː ˈɒfɪs deɪz ə wiːk wɒt ɪz jɔː teɪk/",
      "traps": "Notice idiomatic spoken markers: \"What is your take?\", \"On the other hand\", \"the sweet spot\". Fast link in \"depends on the\" [dɪˈpɛndz‿ɒn ðə]."
    },
    {
      "id": "listen-b2-conv-5",
      "cefrLevel": "B2",
      "title": "Resolving a Flight Rebooking Delay",
      "audioText": "Excuse me, my connecting flight just got delayed by three hours, which means I am going to miss my final leg home. Is there any chance of switching to an earlier partner airline? Let me pull up your itinerary. Because this delay is weather-related, seats on the next direct flight are limited, but there is one aisle seat leaving at six fifteen from gate B4. Does that get me back tonight? Yes, you would land around nine thirty, and I can transfer your checked bag right now.",
      "ipa": "/ɪkˈskjuːs miː maɪ kəˈnɛktɪŋ flaɪt dʒʌst ɡɒt dɪˈleɪd baɪ θriː ˈaʊəz wɪtʃ miːnz aɪ æm ˈɡəʊɪŋ tə mɪs maɪ ˈfaɪnl lɛɡ həʊm/",
      "traps": "Notice conditional softening: \"you would land around nine thirty\". Linking in \"pull up your\" [pʊl‿ʌp jɔː] and \"one aisle seat\" [wʌn‿aɪl siːt] (silent 's' in aisle)."
    },
    {
      "id": "listen-b2-conv-6",
      "cefrLevel": "B2",
      "title": "Debating a Habit Change With a Friend",
      "audioText": "I finally deleted all social media apps from my phone for a month, and I was shocked by how restless I felt the first three days. Really? I have been tempted to try that, but I worry I would fall out of touch with friends. What surprised me most is that my real friends still texted me directly. I only missed the mindless scrolling before bed. If you do not want to quit completely, even turning off notifications after eight at night makes a noticeable difference.",
      "ipa": "/aɪ ˈfaɪnəli dɪˈliːtɪd ɔːl ˈsəʊʃl ˈmiːdiə æps frəm maɪ fəʊn fər ə mʌnθ ənd aɪ wɒz ʃɒkt baɪ haʊ ˈrɛstləs aɪ fɛlt ðə fɜːst θriː deɪz/",
      "traps": "Notice \"deleted\" ends in /ɪd/, \"shocked\" ends in /t/, and \"missed\" ends in /t/. Fast chunk: \"fall out of touch\" [fɔːl‿aʊt‿əv tʌtʃ]."
    }
  ]
}
```
