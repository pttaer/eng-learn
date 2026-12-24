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
      "title": "A Quick Coffee",
      "audioText": "Good morning! What can I get you? Hi. Can I have a small coffee, please? Sure. Anything to eat? Um, what are those? Banana muffins. They're still warm. Oh, lovely! One of those too, please. For here or to take away? To take away. I'm late for work! OK. That's four pounds fifty, please. Here you go. Thank you. And here's your coffee. Careful, it's very hot. Thanks. Have a nice day! You too!",
      "turns": [
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "Good morning! What can I get you?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Hi. Can I have a small coffee, please?"
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "Sure. Anything to eat?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Um, what are those?"
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "Banana muffins. They're still warm."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Oh, lovely! One of those too, please."
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "For here or to take away?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "To take away. I'm late for work!"
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "OK. That's four pounds fifty, please."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Here you go."
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "Thank you. And here's your coffee. Careful, it's very hot."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Thanks. Have a nice day!"
        },
        {
          "speaker": "Barista",
          "voice": "f",
          "text": "You too!"
        }
      ],
      "ipa": "what can I get you → /ˌwɒt kən‿aɪ ˈɡet ju/ · can I have a small coffee → /kən‿aɪ ˌhæv‿ə ˌsmɔːl ˈkɒf.i/ · one of those too → /ˌwʌn‿əv ˌðəʊz ˈtuː/ · for here or to take away → /fə ˈhɪər‿ɔː tə ˌteɪk‿əˈweɪ/ · here's your coffee → /ˌhɪəz jə ˈkɒf.i/",
      "traps": "The little words 'can', 'for' and 'to' are quick and weak: /kən/, /fə/, /tə/. Listen for the strong words, like 'small' and 'coffee'. (Các từ nhỏ như can, for, to được đọc lướt rất nhẹ. Bạn hãy bám vào những từ được nhấn mạnh.)",
      "clozeGaps": [
        "small",
        "eat",
        "warm",
        "late",
        "fifty",
        "hot",
        "nice"
      ],
      "questions": [
        {
          "q": "What is Omar doing?",
          "options": [
            "He is eating breakfast in the café.",
            "He is buying breakfast before work.",
            "He is working in a coffee shop."
          ],
          "answer": 1,
          "why": "He buys a coffee and a muffin to take away because he is late for work.",
          "whyVi": "Omar mua cà phê và bánh mang đi vì sắp trễ giờ làm."
        },
        {
          "q": "What does he buy?",
          "options": [
            "Only a small coffee",
            "Two banana muffins",
            "A coffee and a muffin"
          ],
          "answer": 2,
          "why": "He asks for a small coffee. Then he says 'One of those too', so he wants a muffin as well.",
          "whyVi": "Anh ấy gọi một ly cà phê nhỏ rồi xin thêm một cái bánh. 'Too' ở đây nghĩa là 'cũng, thêm nữa', không phải số hai."
        },
        {
          "q": "Why doesn't he stay in the café?",
          "options": [
            "He hasn't got much time.",
            "He doesn't like hot coffee.",
            "He has only got four pounds."
          ],
          "answer": 0,
          "why": "He says he is late for work.",
          "whyVi": "Anh ấy nói mình trễ giờ làm rồi nên không ngồi lại được."
        }
      ]
    },
    {
      "id": "listen-a1-conv-2",
      "cefrLevel": "A1",
      "title": "Left or Right?",
      "audioText": "Excuse me. Is there a bus stop near here? Yes, there is. Can you see that big bank? The white one, on the corner? That's it. Turn right at the bank, then go straight on. Sorry, left at the bank? No, right. The bus stop is opposite the park. Right at the bank. OK. Is it far? No, it's very close. About three minutes on foot. Great! Thank you so much. You're welcome!",
      "turns": [
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Excuse me. Is there a bus stop near here?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "Yes, there is. Can you see that big bank?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "The white one, on the corner?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "That's it. Turn right at the bank, then go straight on."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Sorry, left at the bank?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "No, right. The bus stop is opposite the park."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Right at the bank. OK. Is it far?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "No, it's very close. About three minutes on foot."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Great! Thank you so much."
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "You're welcome!"
        }
      ],
      "ipa": "is there a bus stop → /ɪz ðər‿ə ˈbʌs ˌstɒp/ · can you see → /kən ju ˈsiː/ · that's it → /ˌðæts‿ˈɪt/ · turn right at the bank → /ˌtɜːn ˈraɪt‿ət ðə ˌbæŋk/ · three minutes on foot → /ˌθriː ˌmɪn.ɪts‿ɒn ˈfʊt/",
      "traps": "The end of a word joins the next word: 'right at' sounds like 'righ-tat'. When you ask the way, say it back to check, like Yuki. (Âm cuối của từ trước nối sang từ sau. Khi hỏi đường, bạn nên nhắc lại hướng đi để chắc là mình nghe đúng.)",
      "clozeGaps": [
        "near",
        "corner",
        "straight",
        "left",
        "opposite",
        "far",
        "foot"
      ],
      "questions": [
        {
          "q": "What does Yuki want to do?",
          "options": [
            "Go to the bank",
            "Walk in the park",
            "Take a bus"
          ],
          "answer": 2,
          "why": "She asks for a bus stop near here.",
          "whyVi": "Cô ấy hỏi gần đây có trạm xe buýt không."
        },
        {
          "q": "What does she do at the bank?",
          "options": [
            "She turns right.",
            "She turns left.",
            "She waits for the bus."
          ],
          "answer": 0,
          "why": "She says 'left', but the man says 'No, right'.",
          "whyVi": "Yuki hỏi lại có phải rẽ trái không, và Ben sửa lại là rẽ phải."
        },
        {
          "q": "Where is the bus stop?",
          "options": [
            "Next to the white bank",
            "Across the road from the park",
            "On the corner, near the bank"
          ],
          "answer": 1,
          "why": "It is opposite the park. That means on the other side of the road.",
          "whyVi": "'Opposite the park' nghĩa là đối diện công viên, ở bên kia đường."
        }
      ]
    },
    {
      "id": "listen-a1-conv-3",
      "cefrLevel": "A1",
      "title": "At the Market",
      "audioText": "Hello. Are these oranges sweet? Very sweet! Here, try a piece. Oh, that's lovely. How much are they? Three pounds a kilo. OK, one kilo, please. And have you got any bananas? Yes, over there, next to the apples. How many would you like? Six, please. Here you are. Anything else? No, that's all, thanks. That's five pounds, then. Do you need a bag? No, thanks. I've got one here. Great. See you next week! See you! Bye!",
      "turns": [
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Hello. Are these oranges sweet?"
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "Very sweet! Here, try a piece."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh, that's lovely. How much are they?"
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "Three pounds a kilo."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "OK, one kilo, please. And have you got any bananas?"
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "Yes, over there, next to the apples. How many would you like?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Six, please."
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "Here you are. Anything else?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "No, that's all, thanks."
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "That's five pounds, then. Do you need a bag?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "No, thanks. I've got one here."
        },
        {
          "speaker": "Seller",
          "voice": "m",
          "text": "Great. See you next week!"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "See you! Bye!"
        }
      ],
      "ipa": "have you got any bananas → /həv ju ˌɡɒt‿en.i bəˈnɑː.nəz/ · next to the apples → /ˌneks tə ði ˈæp.əlz/ · how many would you like → /haʊ ˌmen.i wʊdʒ.u ˈlaɪk/ · anything else → /ˌen.i.θɪŋ‿ˈels/ · that's all → /ˌðæts‿ˈɔːl/ · do you need a bag → /də ju ˌniːd‿ə ˈbæɡ/",
      "traps": "You don't hear the last /t/ of 'next' in 'next to'. 'How much' asks about the price, and 'how many' asks about the number. (Âm /t/ cuối của 'next' biến mất trong 'next to'. 'How much' hỏi giá tiền, 'how many' hỏi số lượng.)",
      "clozeGaps": [
        "try",
        "much",
        "bananas",
        "many",
        "else",
        "five",
        "week"
      ],
      "questions": [
        {
          "q": "What does Sofia buy?",
          "options": [
            "Oranges and apples",
            "Oranges and bananas",
            "Apples and bananas"
          ],
          "answer": 1,
          "why": "She asks for a kilo of oranges and six bananas. She doesn't want any apples.",
          "whyVi": "Cô ấy mua một ký cam và sáu quả chuối. Người bán nhắc đến táo chỉ để chỉ chỗ để chuối."
        },
        {
          "q": "Why does she buy the oranges?",
          "options": [
            "She tries a piece and likes it.",
            "They are next to the apples.",
            "Six oranges are three pounds."
          ],
          "answer": 0,
          "why": "The seller gives her a piece, and she says it is lovely.",
          "whyVi": "Người bán mời cô ấy ăn thử một miếng, và cô ấy thấy rất ngon."
        },
        {
          "q": "How much does she pay for everything?",
          "options": [
            "Three pounds",
            "Six pounds",
            "Five pounds"
          ],
          "answer": 2,
          "why": "Three pounds is for one kilo of oranges. Everything together is five pounds.",
          "whyVi": "Ba bảng là giá một ký cam, còn tổng cộng là năm bảng."
        }
      ]
    },
    {
      "id": "listen-a1-conv-4",
      "cefrLevel": "A1",
      "title": "Raining Again",
      "audioText": "Oh no, it's raining again! Have you got an umbrella? No, it's at home. It was sunny this morning! I know! Well, mine's big. We can share it. Really? That's very kind of you. No problem. Where are you going? Just to the station. Me too! Let's walk together. Great, thank you. I'm Nam, by the way. Hi, Nam. I'm Grace. What time is your train? Six o'clock. That's in ten minutes! Come on, let's go!",
      "turns": [
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Oh no, it's raining again!"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Have you got an umbrella?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "No, it's at home. It was sunny this morning!"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "I know! Well, mine's big. We can share it."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Really? That's very kind of you."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "No problem. Where are you going?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Just to the station."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Me too! Let's walk together."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Great, thank you. I'm Nam, by the way."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Hi, Nam. I'm Grace. What time is your train?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Six o'clock."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "That's in ten minutes! Come on, let's go!"
        }
      ],
      "ipa": "it's raining again → /ɪts ˌreɪ.nɪŋ‿əˈɡen/ · have you got an umbrella → /həv ju ˌɡɒt‿ən‿ʌmˈbrel.ə/ · it's at home → /ɪts‿ət ˈhəʊm/ · very kind of you → /ˌver.i ˈkaɪnd‿əv ju/ · where are you going → /ˌweər‿ə ju ˈɡəʊ.ɪŋ/ · just to the station → /ˌdʒʌs tə ðə ˈsteɪ.ʃən/",
      "traps": "'Where are you' is very short: /ˌweər‿ə ju/. In 'just to', you hear only one /t/. ('Are' và 'you' đọc rất nhẹ và dính vào từ trước. Trong 'just to' bạn chỉ nghe thấy một âm /t/.)",
      "clozeGaps": [
        "raining",
        "sunny",
        "share",
        "kind",
        "station",
        "together",
        "minutes"
      ],
      "questions": [
        {
          "q": "Why hasn't Nam got an umbrella with him?",
          "options": [
            "He left it on the train this morning.",
            "He gave it to Grace at the station.",
            "The weather was good this morning."
          ],
          "answer": 2,
          "why": "It was sunny this morning, so his umbrella is at home.",
          "whyVi": "Sáng nay trời nắng nên anh ấy để ô ở nhà."
        },
        {
          "q": "What do Nam and Grace do?",
          "options": [
            "They walk under one umbrella.",
            "They wait until it is sunny again.",
            "They buy a big umbrella."
          ],
          "answer": 0,
          "why": "Grace has a big umbrella, so they share it on the way to the station.",
          "whyVi": "Ô của Grace to nên hai người che chung rồi cùng đi ra ga."
        },
        {
          "q": "What do we know about Nam and Grace?",
          "options": [
            "They are old friends.",
            "They are meeting for the first time.",
            "They take the train together every day."
          ],
          "answer": 1,
          "why": "They only tell each other their names now.",
          "whyVi": "Lúc này họ mới giới thiệu tên với nhau, tức là trước đó chưa quen."
        }
      ]
    },
    {
      "id": "listen-a1-conv-5",
      "cefrLevel": "A1",
      "title": "What Time Is It?",
      "audioText": "Tom, what time is it? It's half past eight. Half past eight? Oh no, I'm late for class! Where's your class? Room twenty-four, on the second floor. OK, the lift's over there. No, it's too slow. Where are the stairs? Just behind you. Run! You can still make it. Thanks, Tom. See you later! Wait! Is this your bag? Oh, yes! Thank you! Bye!",
      "turns": [
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Tom, what time is it?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "It's half past eight."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Half past eight? Oh no, I'm late for class!"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Where's your class?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Room twenty-four, on the second floor."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "OK, the lift's over there."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "No, it's too slow. Where are the stairs?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Just behind you. Run! You can still make it."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Thanks, Tom. See you later!"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Wait! Is this your bag?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Oh, yes! Thank you! Bye!"
        }
      ],
      "ipa": "what time is it → /ˌwɒ ˈtaɪm‿ɪz‿ɪt/ · half past eight → /ˌhɑːf pɑːst‿ˈeɪt/ · late for class → /ˌleɪt fə ˈklɑːs/ · where are the stairs → /ˌweər‿ə ðə ˈsteəz/ · you can still make it → /ju kən ˌstɪl ˈmeɪk‿ɪt/ · is this your bag → /ɪz ˌðɪs jə ˈbæɡ/",
      "traps": "In 'what time', the two /t/ sounds become one. 'You can still make it' means there is still time. (Hai âm /t/ trong 'what time' nhập làm một. 'You can still make it' nghĩa là bạn vẫn còn kịp.)",
      "clozeGaps": [
        "late",
        "second",
        "slow",
        "stairs",
        "still",
        "later",
        "bag"
      ],
      "questions": [
        {
          "q": "What is Priya's problem?",
          "options": [
            "She doesn't know her room number.",
            "Her class is starting without her.",
            "The lift isn't working today."
          ],
          "answer": 1,
          "why": "It is half past eight, and she says she is late for class.",
          "whyVi": "Đã tám giờ rưỡi rồi và cô ấy nói mình trễ giờ học."
        },
        {
          "q": "How does she go to the second floor?",
          "options": [
            "She takes the slow lift.",
            "She waits for Tom.",
            "She runs up the stairs."
          ],
          "answer": 2,
          "why": "She says the lift is too slow, so she takes the stairs.",
          "whyVi": "Cô ấy thấy thang máy chậm quá nên chạy thang bộ."
        },
        {
          "q": "Why does Tom say 'Wait'?",
          "options": [
            "She is leaving without her bag.",
            "She is running to the wrong room.",
            "She is taking his bag."
          ],
          "answer": 0,
          "why": "She nearly forgets her bag, and Tom sees it.",
          "whyVi": "Cô ấy suýt để quên túi, may mà Tom nhìn thấy."
        }
      ]
    },
    {
      "id": "listen-a1-conv-6",
      "cefrLevel": "A1",
      "title": "Nice to Meet You",
      "audioText": "Hi! Are you new here? Yes, it's my first day. I'm Tom. Hi, Tom. I'm Linh. Sorry, can you say that again? Linh. L, I, N, H. Linh. Got it. Nice to meet you! Where are you from? Here! I'm from Da Nang. How about you? I'm from Canada. It's really cold there now. Wow. Is it too hot for you here? No, I love it! Good! Come and sit with us. The teacher's coming. OK. Thanks, Linh!",
      "turns": [
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Hi! Are you new here?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Yes, it's my first day. I'm Tom."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Hi, Tom. I'm Linh."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Sorry, can you say that again?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Linh. L, I, N, H."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Linh. Got it. Nice to meet you! Where are you from?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Here! I'm from Da Nang. How about you?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "I'm from Canada. It's really cold there now."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Wow. Is it too hot for you here?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "No, I love it!"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Good! Come and sit with us. The teacher's coming."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "OK. Thanks, Linh!"
        }
      ],
      "ipa": "it's my first day → /ɪts maɪ ˌfɜːs ˈdeɪ/ · can you say that again → /kən ju ˌseɪ ˌðæt‿əˈɡen/ · nice to meet you → /ˌnaɪs tə ˈmiː.tʃu/ · where are you from → /ˌweər‿ə ju ˈfrɒm/ · too hot for you → /ˌtuː ˈhɒt fə ju/ · come and sit with us → /ˌkʌm‿ən ˈsɪt wɪð‿əs/",
      "traps": "'Meet you' often sounds like /ˈmiː.tʃu/. If you don't hear a name, ask: 'Sorry, can you say that again?' ('Meet you' nói nhanh nghe gần như 'mít-chu'. Nếu chưa nghe rõ tên, bạn cứ hỏi lại như Tom.)",
      "clozeGaps": [
        "new",
        "first",
        "again",
        "meet",
        "cold",
        "love",
        "sit"
      ],
      "questions": [
        {
          "q": "Who is Tom?",
          "options": [
            "A new student",
            "The new teacher",
            "Linh's old friend"
          ],
          "answer": 0,
          "why": "It is his first day, and Linh asks him to sit with her group.",
          "whyVi": "Hôm nay là ngày đầu tiên của Tom, và Linh rủ cậu ấy ngồi cùng nhóm."
        },
        {
          "q": "Why does Linh say 'L, I, N, H'?",
          "options": [
            "She wants to know his name.",
            "He doesn't hear her name well.",
            "The teacher asks for her name."
          ],
          "answer": 1,
          "why": "Tom asks her to say it again, so she spells her name.",
          "whyVi": "Tom chưa nghe rõ tên và nhờ nói lại, nên Linh đánh vần cho cậu ấy."
        },
        {
          "q": "What does Tom think about the weather in Da Nang?",
          "options": [
            "It is too hot for him.",
            "It is really cold now.",
            "He likes it very much."
          ],
          "answer": 2,
          "why": "Linh asks if it is too hot, and he says 'No, I love it!'",
          "whyVi": "Linh hỏi ở đây có nóng quá không, và Tom nói là rất thích."
        }
      ]
    },
    {
      "id": "listen-a2-conv-1",
      "cefrLevel": "A2",
      "title": "Checking In",
      "audioText": "Good afternoon. Can I help you? Hi. I've got a booking. The name's Tran. Let me have a look. A double room for three nights? That's right. Could I see your passport, please? Sure. Just a second. Here it is. Thanks. You're in room four one two, on the fourth floor. Is it quiet? I didn't sleep at all on the plane. Yes, very quiet. It's at the back, above the garden. Perfect. And what time is breakfast? From seven to ten, in the room just behind you. Great. Is there a lift? My suitcase is really heavy. It's over there, but don't worry. I'll bring your suitcase up. Oh, thank you! That's very kind. No problem. Enjoy your stay!",
      "turns": [
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Good afternoon. Can I help you?"
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Hi. I've got a booking. The name's Tran."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Let me have a look. A double room for three nights?"
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "That's right."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Could I see your passport, please?"
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Sure. Just a second. Here it is."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Thanks. You're in room four one two, on the fourth floor."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Is it quiet? I didn't sleep at all on the plane."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Yes, very quiet. It's at the back, above the garden."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Perfect. And what time is breakfast?"
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "From seven to ten, in the room just behind you."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Great. Is there a lift? My suitcase is really heavy."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "It's over there, but don't worry. I'll bring your suitcase up."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Oh, thank you! That's very kind."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "No problem. Enjoy your stay!"
        }
      ],
      "ipa": "let me have a look → /ˌlem.i ˌhæv‿ə ˈlʊk/ · could I see your passport → /kəd‿aɪ ˌsiː jə ˈpɑːs.pɔːt/ · here it is → /ˌhɪər‿ɪt‿ˈɪz/ · I didn't sleep at all → /aɪ ˌdɪd.ən ˌsliːp‿ə ˈtɔːl/ · what time is breakfast → /ˌwɒ ˌtaɪm‿ɪz ˈbrek.fəst/ · just behind you → /ˌdʒʌs bɪˈhaɪnd ju/",
      "traps": "'Let me' often sounds like 'lemme', and the /t/ in 'didn't' and 'just' can disappear. People say room numbers one by one: four one two. ('Let me' nghe như 'lemme', âm /t/ trong 'didn't' và 'just' hay bị nuốt. Số phòng thường được đọc từng chữ số.)",
      "clozeGaps": [
        "booking",
        "double",
        "passport",
        "fourth",
        "garden",
        "breakfast",
        "heavy",
        "stay"
      ],
      "questions": [
        {
          "q": "How does Hoa's check-in go?",
          "options": [
            "There is a problem with her passport.",
            "Everything is fine, and she gets her room.",
            "They can't find her booking at first."
          ],
          "answer": 1,
          "why": "They find her booking, look at her passport and tell her the room number.",
          "whyVi": "Khách sạn tìm thấy tên đặt phòng, xem hộ chiếu rồi báo số phòng cho cô ấy, không có trục trặc gì."
        },
        {
          "q": "Why does she want a quiet room?",
          "options": [
            "She wants to look at the garden.",
            "She has to get up at seven.",
            "She is tired after her flight."
          ],
          "answer": 2,
          "why": "She didn't sleep at all on the plane.",
          "whyVi": "Cô ấy không chợp mắt được chút nào trên máy bay."
        },
        {
          "q": "What will the receptionist probably do next?",
          "options": [
            "Carry her suitcase to her room",
            "Show her the garden at the back",
            "Bring breakfast to her room"
          ],
          "answer": 0,
          "why": "He says he will bring her suitcase up.",
          "whyVi": "Anh ấy nói sẽ mang va li lên phòng giúp cô."
        }
      ]
    },
    {
      "id": "listen-a2-conv-2",
      "cefrLevel": "A2",
      "title": "What Are You Having?",
      "audioText": "Are you ready to order? Nearly. What are you having? The grilled chicken, I think. I had it last time, and it was great. Again? You always have that! I know! What about you? I'm going to try something new. The vegetable soup, with some garlic bread. Hang on. It says there are peanuts in the soup. Really? Oh no, I can't eat peanuts. They make me ill. Well, let's ask the waiter. Maybe they can make it without them. Good idea. And shall we share a big iced tea? Yes, let's. It's so hot today. Look, he's coming now. Excuse me!",
      "turns": [
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Are you ready to order?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Nearly. What are you having?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "The grilled chicken, I think. I had it last time, and it was great."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Again? You always have that!"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I know! What about you?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "I'm going to try something new. The vegetable soup, with some garlic bread."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Hang on. It says there are peanuts in the soup."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Really? Oh no, I can't eat peanuts. They make me ill."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Well, let's ask the waiter. Maybe they can make it without them."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Good idea. And shall we share a big iced tea?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Yes, let's. It's so hot today."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Look, he's coming now. Excuse me!"
        }
      ],
      "ipa": "what are you having → /ˌwɒt‿ə ju ˈhæv.ɪŋ/ · what about you → /ˌwɒt‿ə.baʊt ˈjuː/ · I'm going to try → /aɪm ɡə.nə ˈtraɪ/ · hang on → /ˌhæŋ‿ˈɒn/ · I can't eat peanuts → /aɪ ˌkɑːnt‿iːt ˈpiː.nʌts/ · a big iced tea → /ə ˌbɪɡ‿aɪs ˈtiː/",
      "traps": "'Going to' often sounds like 'gonna' /ɡə.nə/. In a restaurant, 'What are you having?' means 'What do you want to eat?' ('Going to' nói nhanh thành 'gonna'. Trong quán ăn, 'What are you having?' nghĩa là 'Bạn ăn món gì?'.)",
      "clozeGaps": [
        "ready",
        "chicken",
        "always",
        "garlic",
        "ill",
        "without",
        "share",
        "coming"
      ],
      "questions": [
        {
          "q": "What are Anna and Omar doing?",
          "options": [
            "Making soup at home",
            "Choosing what to eat",
            "Waiting for their food"
          ],
          "answer": 1,
          "why": "They are in a restaurant and talk about what to order.",
          "whyVi": "Hai người đang ở quán ăn và bàn xem nên gọi món gì."
        },
        {
          "q": "What is the problem with the soup?",
          "options": [
            "It made Omar ill last time.",
            "It doesn't come with bread.",
            "Anna can't eat something in it."
          ],
          "answer": 2,
          "why": "There are peanuts in it, and peanuts make Anna ill.",
          "whyVi": "Trong súp có đậu phộng, mà Anna không ăn được đậu phộng vì sẽ bị ốm."
        },
        {
          "q": "What will Anna probably ask the waiter for?",
          "options": [
            "Soup without peanuts",
            "Chicken, like last time",
            "Only some garlic bread"
          ],
          "answer": 0,
          "why": "Omar says maybe they can make the soup without peanuts, and she likes that idea.",
          "whyVi": "Omar nói có thể nhờ quán nấu súp không bỏ đậu phộng, và Anna thấy ý đó hay."
        }
      ]
    },
    {
      "id": "listen-a2-conv-3",
      "cefrLevel": "A2",
      "title": "At the Pharmacy",
      "audioText": "Hello there. How can I help? Hi. Have you got anything for a sore throat? Yes, of course. When did it start? On Sunday. And last night I started coughing too. Oh dear. Have you got a temperature? No, I don't think so. I'm just tired. OK. These honey sweets really help. Take one every three or four hours. Before or after food? It doesn't matter. And drink lots of warm water. Right. How much are they? Six pounds fifty. And try to rest. If you don't feel better by Friday, you should see a doctor. OK, I will. Thanks for your help. You're welcome. Get well soon!",
      "turns": [
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "Hello there. How can I help?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Hi. Have you got anything for a sore throat?"
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "Yes, of course. When did it start?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "On Sunday. And last night I started coughing too."
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "Oh dear. Have you got a temperature?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "No, I don't think so. I'm just tired."
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "OK. These honey sweets really help. Take one every three or four hours."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Before or after food?"
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "It doesn't matter. And drink lots of warm water."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Right. How much are they?"
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "Six pounds fifty. And try to rest. If you don't feel better by Friday, you should see a doctor."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "OK, I will. Thanks for your help."
        },
        {
          "speaker": "Pharmacist",
          "voice": "f",
          "text": "You're welcome. Get well soon!"
        }
      ],
      "ipa": "when did it start → /ˌwen dɪd‿ɪt ˈstɑːt/ · I don't think so → /aɪ ˌdəʊn ˈθɪŋk ˌsəʊ/ · three or four hours → /ˌθriː‿ɔː ˌfɔːr‿ˈaʊəz/ · lots of warm water → /ˌlɒts‿ə ˌwɔːm ˈwɔː.tər/ · you should see a doctor → /ju ʃəd ˌsiː‿ə ˈdɒk.tər/ · thanks for your help → /ˌθæŋks fə jə ˈhelp/",
      "traps": "British people don't say the r in 'four', but you hear it before a vowel: 'four hours' /ˌfɔːr‿ˈaʊəz/. (Người Anh không đọc âm r ở cuối từ, nhưng nếu từ sau bắt đầu bằng nguyên âm thì r hiện ra và nối sang.)",
      "clozeGaps": [
        "throat",
        "coughing",
        "temperature",
        "honey",
        "matter",
        "warm",
        "rest",
        "soon"
      ],
      "questions": [
        {
          "q": "What is wrong with Minh?",
          "options": [
            "His throat hurts and he has a cough.",
            "He is hot and has a temperature.",
            "He ate too many honey sweets."
          ],
          "answer": 0,
          "why": "He has a sore throat, and he started coughing last night.",
          "whyVi": "Minh bị đau họng và từ tối qua bắt đầu ho."
        },
        {
          "q": "How should he take the sweets?",
          "options": [
            "Always after food, with warm water",
            "One at a time, with or without food",
            "Three or four at the same time"
          ],
          "answer": 1,
          "why": "He takes one every three or four hours. Before or after food is fine.",
          "whyVi": "Cứ ba, bốn tiếng ngậm một viên, trước hay sau khi ăn đều được."
        },
        {
          "q": "When should he see a doctor?",
          "options": [
            "Today, because he is so tired",
            "On Sunday, if he has a temperature",
            "On Friday, if he still feels bad"
          ],
          "answer": 2,
          "why": "The pharmacist says he should go if he isn't better by Friday.",
          "whyVi": "Dược sĩ dặn nếu đến thứ Sáu mà chưa đỡ thì nên đi khám bác sĩ."
        }
      ]
    },
    {
      "id": "listen-a2-conv-4",
      "cefrLevel": "A2",
      "title": "Plans for Saturday",
      "audioText": "Hey, Sofia. Do you want to go to the beach on Saturday? I'd love to, but I think it's going to rain. Really? It's so sunny today! I know, but I checked this morning. It says rain all day. Oh, that's a shame. How about the museum, then? Hmm. I went there with my school, and it was a bit boring. No, not that one. The new motorbike museum! It's much better. Oh, OK! I'd like to see that. And we can have lunch near there. Good idea. Shall we meet at the station at half past ten? Half past ten is fine. I'll bring my camera. And your umbrella!",
      "turns": [
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Hey, Sofia. Do you want to go to the beach on Saturday?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "I'd love to, but I think it's going to rain."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Really? It's so sunny today!"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "I know, but I checked this morning. It says rain all day."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Oh, that's a shame. How about the museum, then?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Hmm. I went there with my school, and it was a bit boring."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "No, not that one. The new motorbike museum! It's much better."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh, OK! I'd like to see that. And we can have lunch near there."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Good idea. Shall we meet at the station at half past ten?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Half past ten is fine. I'll bring my camera."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "And your umbrella!"
        }
      ],
      "ipa": "do you want to go → /də jə ˌwɒn.ə ˈɡəʊ/ · I'd love to → /aɪd ˈlʌv tu/ · it's going to rain → /ɪts ɡə.nə ˈreɪn/ · that's a shame → /ˌðæts‿ə ˈʃeɪm/ · meet at the station → /ˌmiːt‿ət ðə ˈsteɪ.ʃən/ · half past ten → /ˌhɑːf pɑːs ˈten/",
      "traps": "'Want to' often sounds like 'wanna', and 'going to' like 'gonna'. After 'I'd love to', wait for 'but': it is a polite no. ('Want to' nghe như 'wanna', 'going to' nghe như 'gonna'. 'I'd love to, but...' là cách từ chối lịch sự.)",
      "clozeGaps": [
        "beach",
        "sunny",
        "checked",
        "shame",
        "boring",
        "lunch",
        "station",
        "umbrella"
      ],
      "questions": [
        {
          "q": "Why don't they go to the beach?",
          "options": [
            "It is too sunny today.",
            "The weather will be bad.",
            "Sofia went there with her school."
          ],
          "answer": 1,
          "why": "Sofia checked, and it is going to rain all day.",
          "whyVi": "Sofia đã xem dự báo, thứ Bảy sẽ mưa cả ngày."
        },
        {
          "q": "How does Sofia feel about the motorbike museum?",
          "options": [
            "She thinks it is boring.",
            "She doesn't want to go there again.",
            "She would like to see it."
          ],
          "answer": 2,
          "why": "The other museum was boring, but she says she would like to see this one.",
          "whyVi": "Cô ấy chê bảo tàng kia chán, còn bảo tàng xe máy thì muốn đi xem."
        },
        {
          "q": "What is the plan?",
          "options": [
            "Meet in the morning and eat near the museum",
            "Meet at the museum after lunch on Saturday",
            "Go to the beach when the rain stops"
          ],
          "answer": 0,
          "why": "They meet at half past ten, visit the museum and have lunch near there.",
          "whyVi": "Họ hẹn mười giờ rưỡi ở ga, đi bảo tàng rồi ăn trưa gần đó."
        }
      ]
    },
    {
      "id": "listen-a2-conv-5",
      "cefrLevel": "A2",
      "title": "A Blue Shirt",
      "audioText": "Hi. I bought this blue shirt yesterday, but it's too small. No problem. Would you like a bigger one? Yes, please. Have you got a medium? Let me check. Sorry, we've only got a medium in green. Green? Hmm, I'm not sure. Can I try it on? Of course. The changing room's just over there. Thanks. So, how is it? Actually, I like it better than the blue one! It looks great on you. Have you got your receipt? Yes, it's in my wallet. Here you are. Thank you. It's the same price, so you don't need to pay anything. Brilliant! Can I wear it now? I'm going to a party. Of course. Have fun!",
      "turns": [
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Hi. I bought this blue shirt yesterday, but it's too small."
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "No problem. Would you like a bigger one?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Yes, please. Have you got a medium?"
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "Let me check. Sorry, we've only got a medium in green."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Green? Hmm, I'm not sure. Can I try it on?"
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "Of course. The changing room's just over there."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Thanks."
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "So, how is it?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Actually, I like it better than the blue one!"
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "It looks great on you. Have you got your receipt?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Yes, it's in my wallet. Here you are."
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "Thank you. It's the same price, so you don't need to pay anything."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Brilliant! Can I wear it now? I'm going to a party."
        },
        {
          "speaker": "Shop assistant",
          "voice": "f",
          "text": "Of course. Have fun!"
        }
      ],
      "ipa": "would you like a bigger one → /wʊdʒ.u ˌlaɪk‿ə ˈbɪɡ.ə wʌn/ · can I try it on → /kən‿aɪ ˌtraɪ‿ɪt‿ˈɒn/ · just over there → /ˌdʒʌst‿ˌəʊ.və ˈðeər/ · how is it → /ˌhaʊ‿ˈɪz‿ɪt/ · have you got your receipt → /həv ju ˌɡɒt jə rɪˈsiːt/ · you don't need to pay → /ju ˌdəʊn ˌniːd tə ˈpeɪ/",
      "traps": "'Try it on' runs together like one word: /ˌtraɪ‿ɪt‿ˈɒn/. The p in 'receipt' is silent. ('Try it on' nghĩa là mặc thử, đọc dính liền như một từ. Chữ p trong 'receipt' không đọc.)",
      "clozeGaps": [
        "bought",
        "bigger",
        "try",
        "changing",
        "better",
        "wallet",
        "price",
        "party"
      ],
      "questions": [
        {
          "q": "Why does Nam go back to the shop?",
          "options": [
            "He wants a green shirt.",
            "He forgot his receipt.",
            "The shirt doesn't fit him."
          ],
          "answer": 2,
          "why": "He bought it yesterday, but it is too small.",
          "whyVi": "Anh ấy mới mua áo hôm qua nhưng mặc không vừa, áo nhỏ quá."
        },
        {
          "q": "Why does he try on a green shirt?",
          "options": [
            "There is no blue one in his size.",
            "It is cheaper than the blue one.",
            "He needs a green one for a party."
          ],
          "answer": 0,
          "why": "The shop has only got a medium in green.",
          "whyVi": "Cửa hàng chỉ còn cỡ M màu xanh lá."
        },
        {
          "q": "How does he feel at the end?",
          "options": [
            "Sad about the blue shirt",
            "Happy with the green shirt",
            "Angry about the price"
          ],
          "answer": 1,
          "why": "He likes it better than the blue one and wants to wear it now.",
          "whyVi": "Anh ấy thích chiếc này hơn chiếc màu xanh dương và muốn mặc luôn."
        }
      ]
    },
    {
      "id": "listen-a2-conv-6",
      "cefrLevel": "A2",
      "title": "Nobody Rang the Bell",
      "audioText": "Good afternoon, Leo speaking. How can I help? Hi. I ordered a lamp last week, and your message says it came today. But I can't find it! Oh, sorry to hear that. What's your order number? It's seven three oh five. Thanks. OK, the driver was there at two o'clock. But I was at home at two, and nobody rang the bell. Hmm. Did you look outside? Yes, by the front door. There's nothing there. What about your neighbours? Maybe they've got it. Wait a second. There's a box behind the flowers. Oh, it's my lamp! Great! Is it OK? Yes, it looks fine. I'm so sorry! Don't worry, it happens all the time. Enjoy your new lamp!",
      "turns": [
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Good afternoon, Leo speaking. How can I help?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Hi. I ordered a lamp last week, and your message says it came today. But I can't find it!"
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Oh, sorry to hear that. What's your order number?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "It's seven three oh five."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Thanks. OK, the driver was there at two o'clock."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "But I was at home at two, and nobody rang the bell."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Hmm. Did you look outside?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Yes, by the front door. There's nothing there."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "What about your neighbours? Maybe they've got it."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Wait a second. There's a box behind the flowers. Oh, it's my lamp!"
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Great! Is it OK?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Yes, it looks fine. I'm so sorry!"
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Don't worry, it happens all the time. Enjoy your new lamp!"
        }
      ],
      "ipa": "I can't find it → /aɪ ˌkɑːn ˈfaɪnd‿ɪt/ · sorry to hear that → /ˌsɒr.i tə ˈhɪə ðæt/ · nobody rang the bell → /ˌnəʊ.bə.di ˌræŋ ðə ˈbel/ · did you look outside → /dɪdʒ.u ˌlʊk‿aʊtˈsaɪd/ · what about your neighbours → /ˌwɒt‿ə.baʊt jə ˈneɪ.bəz/ · wait a second → /ˌweɪt‿ə ˈsek.ənd/",
      "traps": "In 'I can't find it', the /t/ almost disappears. The long /ɑː/ tells you it is 'can't', because 'can' is only /kən/. (Âm /t/ trong 'can't' gần như mất, nên bạn hãy nghe nguyên âm: /ɑː/ dài là không thể, /kən/ ngắn là có thể.)",
      "clozeGaps": [
        "ordered",
        "find",
        "driver",
        "nobody",
        "outside",
        "behind",
        "fine",
        "happens"
      ],
      "questions": [
        {
          "q": "Why does Trang call?",
          "options": [
            "She wants to order another new lamp.",
            "She can't find something she bought.",
            "The driver broke her lamp."
          ],
          "answer": 1,
          "why": "The message says the lamp came today, but she can't find it.",
          "whyVi": "Tin nhắn báo đèn đã giao hôm nay nhưng cô ấy tìm không thấy."
        },
        {
          "q": "What did the driver probably do?",
          "options": [
            "Left the box outside and went away",
            "Gave the box to one of the neighbours",
            "Rang the bell and waited"
          ],
          "answer": 0,
          "why": "Nobody rang the bell, and the box was behind the flowers.",
          "whyVi": "Không ai bấm chuông cả, còn cái hộp thì nằm sau mấy khóm hoa."
        },
        {
          "q": "How does Trang feel at the end?",
          "options": [
            "Still angry with the driver",
            "Worried about the box",
            "Happy, but a little sorry"
          ],
          "answer": 2,
          "why": "She has her lamp now, and she says sorry to Leo for the call.",
          "whyVi": "Cô ấy tìm được đèn rồi và thấy ngại vì đã làm phiền Leo."
        }
      ]
    },
    {
      "id": "listen-b1-conv-1",
      "cefrLevel": "B1",
      "title": "How Did It Go?",
      "audioText": "Morning, Priya! Coffee? Yes, please. A big one. I was up until one last night. One in the morning? What were you doing? Finishing the slides for our new client. They changed the numbers at the last minute, so I had to do half of them again. Oh, tell me about it. That happens to me every time. So when's the call? We've already done it! It was at nine this morning. And? How did it go? Really well, actually. I was so nervous, but they liked nearly everything. They only want two small changes. Well done! You must be so relieved. I am. I'm exhausted, but I'm happy. So are you going home early? I wish! I've got meetings all afternoon. Right, then you need a proper lunch. Let's go to that noodle place round the corner. It's on me. Are you sure? You paid last time. Of course I'm sure. You've earned it. Thanks, Tom. Just don't let me fall asleep in my soup!",
      "turns": [
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Morning, Priya! Coffee?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Yes, please. A big one. I was up until one last night."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "One in the morning? What were you doing?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Finishing the slides for our new client. They changed the numbers at the last minute, so I had to do half of them again."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Oh, tell me about it. That happens to me every time. So when's the call?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "We've already done it! It was at nine this morning."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "And? How did it go?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Really well, actually. I was so nervous, but they liked nearly everything. They only want two small changes."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Well done! You must be so relieved."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "I am. I'm exhausted, but I'm happy."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "So are you going home early?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "I wish! I've got meetings all afternoon."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Right, then you need a proper lunch. Let's go to that noodle place round the corner. It's on me."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Are you sure? You paid last time."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Of course I'm sure. You've earned it."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Thanks, Tom. Just don't let me fall asleep in my soup!"
        }
      ],
      "ipa": "I was up until one → /aɪ wəz‿ˌʌp‿ənˌtɪl ˈwʌn/ · at the last minute → /ət ðə ˌlɑːs ˈmɪn.ɪt/ · tell me about it → /ˌtel mi‿əˈbaʊt‿ɪt/ · how did it go → /ˌhaʊ dɪd‿ɪt ˈɡəʊ/ · you must be so relieved → /ju ˌmʌs bi ˌsəʊ rɪˈliːvd/ · it's on me → /ɪts‿ɒn ˈmiː/",
      "traps": "The /t/ in 'last minute' and 'must be' disappears: /ˌlɑːs ˈmɪn.ɪt/, /ˌmʌs bi/. 'I was up' here means 'I was awake, not in bed'. (Âm /t/ đứng giữa hai phụ âm thường bị nuốt. 'Be up' ở đây là còn thức, chưa đi ngủ.)",
      "clozeGaps": [
        "until",
        "finishing",
        "minute",
        "nervous",
        "relieved",
        "early",
        "proper",
        "paid",
        "asleep"
      ],
      "questions": [
        {
          "q": "Why is Priya so tired?",
          "options": [
            "She was working until late at night.",
            "She had a call at one in the morning.",
            "She has already had meetings all day."
          ],
          "answer": 0,
          "why": "She was finishing her slides until one in the morning.",
          "whyVi": "Cô ấy ngồi làm slide đến tận một giờ sáng."
        },
        {
          "q": "What does Tom mean when he says 'tell me about it'?",
          "options": [
            "He wants to hear the whole story.",
            "He knows the problem very well himself.",
            "He wants to know about the new client."
          ],
          "answer": 1,
          "why": "He isn't asking a question. He says it happens to him every time.",
          "whyVi": "Tom không bảo Priya kể tiếp. Ý anh ấy là mình cũng hay bị như vậy nên rất hiểu."
        },
        {
          "q": "How did the call go?",
          "options": [
            "They have to do it again this afternoon.",
            "The client wanted to change half the slides.",
            "The client was happy with almost everything."
          ],
          "answer": 2,
          "why": "They liked nearly everything and only want two small changes.",
          "whyVi": "Khách thích gần hết, chỉ muốn sửa hai chỗ nhỏ."
        },
        {
          "q": "What will Tom and Priya probably do next?",
          "options": [
            "Go out for lunch, and Tom will pay",
            "Go home early and get some sleep",
            "Have a meeting about the numbers"
          ],
          "answer": 0,
          "why": "Tom suggests a noodle place and says 'It's on me', which means he will pay.",
          "whyVi": "Tom rủ đi ăn mì và nói 'It's on me', nghĩa là bữa này anh ấy trả tiền."
        }
      ]
    },
    {
      "id": "listen-b1-conv-2",
      "cefrLevel": "B1",
      "title": "Under the Kitchen Sink",
      "audioText": "Hello? Hi, David, it's Yuki from flat twelve. Sorry to bother you on a Sunday. That's all right. Is everything OK? Well, not really. There's water coming from a pipe under the kitchen sink. Oh no. A lot? No, just a few drops at a time, but it went on all night. I've put a bucket under it. Good thinking. And have you turned the water off? Yeah, but then I can't have a shower, so I keep turning it on and off. OK. Well, thanks for telling me so quickly. I'll call the plumber now. Will you be in tomorrow? Yes, I'm working from home. Great. I'll ask her to come between nine and eleven. Is that OK? Perfect. Could you tell her to knock, though? The doorbell doesn't work. The doorbell as well? How long has it been broken? Um, since I moved in. Since May? Yuki, you should've told me! I know. I didn't want to be a pain. You're not a pain at all. I'll come and fix it myself on Tuesday. And ring me straight away if the pipe gets worse. I will. Thanks, David.",
      "turns": [
        {
          "speaker": "David",
          "voice": "m",
          "text": "Hello?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Hi, David, it's Yuki from flat twelve. Sorry to bother you on a Sunday."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "That's all right. Is everything OK?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Well, not really. There's water coming from a pipe under the kitchen sink."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "Oh no. A lot?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "No, just a few drops at a time, but it went on all night. I've put a bucket under it."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "Good thinking. And have you turned the water off?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Yeah, but then I can't have a shower, so I keep turning it on and off."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "OK. Well, thanks for telling me so quickly. I'll call the plumber now. Will you be in tomorrow?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Yes, I'm working from home."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "Great. I'll ask her to come between nine and eleven. Is that OK?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Perfect. Could you tell her to knock, though? The doorbell doesn't work."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "The doorbell as well? How long has it been broken?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Um, since I moved in."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "Since May? Yuki, you should've told me!"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "I know. I didn't want to be a pain."
        },
        {
          "speaker": "David",
          "voice": "m",
          "text": "You're not a pain at all. I'll come and fix it myself on Tuesday. And ring me straight away if the pipe gets worse."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "I will. Thanks, David."
        }
      ],
      "ipa": "sorry to bother you → /ˌsɒr.i tə ˈbɒð.ə ju/ · a few drops at a time → /ə ˌfjuː ˌdrɒps‿ət‿ə ˈtaɪm/ · a bucket under it → /ə ˈbʌk.ɪt‿ˌʌn.dər‿ɪt/ · how long has it been broken → /ˌhaʊ ˌlɒŋ‿əz‿ɪt bɪn ˈbrəʊ.kən/ · you should've told me → /ju ˈʃʊd‿əv ˌtəʊld mi/ · not a pain at all → /ˌnɒt‿ə ˌpeɪn‿ə ˈtɔːl/",
      "traps": "In 'how long has it been', 'has' loses its h: /ˌlɒŋ‿əz‿ɪt/. 'You should've told me' means 'but you didn't tell me'. (Từ 'has' mất âm h khi nói nhanh. 'You should've told me' nghĩa là đáng lẽ bạn phải nói với tôi, nhưng bạn đã không nói.)",
      "clozeGaps": [
        "bother",
        "drops",
        "bucket",
        "shower",
        "quickly",
        "between",
        "knock",
        "moved",
        "worse"
      ],
      "questions": [
        {
          "q": "Why is Yuki calling David?",
          "options": [
            "There's no water in her shower.",
            "Something in her kitchen is leaking.",
            "She wants to move to another flat."
          ],
          "answer": 1,
          "why": "Water is coming from a pipe under her kitchen sink.",
          "whyVi": "Ống nước dưới bồn rửa trong bếp của cô ấy bị rò."
        },
        {
          "q": "What has Yuki already done?",
          "options": [
            "She has asked a plumber to come.",
            "She has fixed the pipe.",
            "She has tried to catch the water."
          ],
          "answer": 2,
          "why": "She has put a bucket under the pipe.",
          "whyVi": "Cô ấy đã đặt một cái xô bên dưới để hứng nước."
        },
        {
          "q": "What will happen tomorrow morning?",
          "options": [
            "Someone will come to look at the pipe.",
            "David will come and fix the doorbell.",
            "Yuki will go to work at nine."
          ],
          "answer": 0,
          "why": "The plumber will come between nine and eleven. David will only come on Tuesday.",
          "whyVi": "Thợ sửa ống nước sẽ đến trong khoảng chín đến mười một giờ, còn David thì thứ Ba mới qua."
        },
        {
          "q": "Why didn't Yuki tell David about the doorbell?",
          "options": [
            "She thought it would be quick to fix.",
            "It only broke last night.",
            "She didn't want to trouble him."
          ],
          "answer": 2,
          "why": "She says she didn't want to be a pain, so she said nothing.",
          "whyVi": "Cô ấy sợ làm phiền David nên không nói gì."
        }
      ]
    },
    {
      "id": "listen-b1-conv-3",
      "cefrLevel": "B1",
      "title": "After the Run",
      "audioText": "Hey, Linh! Well done. That was a good run. Thanks! My legs don't think so. Same here! Listen, a few of us are going for noodles now. Do you fancy coming? Oh, I'd love to, but I can't tonight. I promised my sister I'd help her. She's moving into a new flat. Oh no. Moving house is the worst. I know! She said she had a few boxes, but I've just seen a photo. There are about forty! Forty? Is she moving a library? Basically, yes! She never throws a book away. Anyway, I'm really sorry about tonight. Don't worry about it. We go every Wednesday, so why don't you come next week? Yeah, count me in! Where do you usually go? There's a little place behind the station. I can never remember the name, but the soup's amazing. Sounds great. Can you send me a message the day before? I've got a terrible memory. Sure, no problem. Good luck with the books! Thanks. I'll need it!",
      "turns": [
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Hey, Linh! Well done. That was a good run."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Thanks! My legs don't think so."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Same here! Listen, a few of us are going for noodles now. Do you fancy coming?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Oh, I'd love to, but I can't tonight. I promised my sister I'd help her. She's moving into a new flat."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Oh no. Moving house is the worst."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "I know! She said she had a few boxes, but I've just seen a photo. There are about forty!"
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Forty? Is she moving a library?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Basically, yes! She never throws a book away. Anyway, I'm really sorry about tonight."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Don't worry about it. We go every Wednesday, so why don't you come next week?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Yeah, count me in! Where do you usually go?"
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "There's a little place behind the station. I can never remember the name, but the soup's amazing."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Sounds great. Can you send me a message the day before? I've got a terrible memory."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Sure, no problem. Good luck with the books!"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Thanks. I'll need it!"
        }
      ],
      "ipa": "a few of us → /ə ˈfjuː‿əv‿əs/ · do you fancy coming → /dʒə ˌfæn.si ˈkʌm.ɪŋ/ · but I can't tonight → /bət‿aɪ ˌkɑːn təˈnaɪt/ · don't worry about it → /ˌdəʊn ˈwʌr.i‿ə.baʊt‿ɪt/ · why don't you come → /ˌwaɪ ˌdəʊn.tʃu ˈkʌm/ · count me in → /ˌkaʊnt mi‿ˈɪn/",
      "traps": "'Do you' is often just /dʒə/. 'Why don't you come?' is an invitation, not a question about the reason. ('Do you' nói nhanh chỉ còn /dʒə/. 'Why don't you come?' là lời rủ, không phải câu hỏi tại sao.)",
      "clozeGaps": [
        "legs",
        "promised",
        "worst",
        "photo",
        "throws",
        "count",
        "behind",
        "terrible",
        "luck"
      ],
      "questions": [
        {
          "q": "Why can't Linh go with them tonight?",
          "options": [
            "Her legs hurt too much after the run.",
            "She's moving into a new flat.",
            "She's helping someone in her family."
          ],
          "answer": 2,
          "why": "She promised to help her sister, who is moving.",
          "whyVi": "Linh đã hứa giúp chị gái chuyển nhà."
        },
        {
          "q": "What did she learn from the photo?",
          "options": [
            "There are many more boxes than she expected.",
            "The new flat is next to a big library.",
            "Her sister has already thrown some books away."
          ],
          "answer": 0,
          "why": "Her sister said 'a few boxes', but there are about forty.",
          "whyVi": "Chị của Linh nói chỉ có vài thùng, nhưng nhìn ảnh thì phải tới bốn mươi thùng."
        },
        {
          "q": "How does Daniel feel when she says no?",
          "options": [
            "He's annoyed, because she promised to come.",
            "He's fine about it, and he asks her again.",
            "He's worried, because she looks terrible."
          ],
          "answer": 1,
          "why": "He says 'Don't worry about it' and invites her for next week.",
          "whyVi": "Daniel nói không sao đâu rồi rủ Linh tuần sau đi."
        },
        {
          "q": "Why does Linh ask him for a message?",
          "options": [
            "She thinks she might forget.",
            "She wants the name of the soup.",
            "She doesn't know where the station is."
          ],
          "answer": 0,
          "why": "She says she has a terrible memory.",
          "whyVi": "Linh nói trí nhớ mình kém lắm, nên nhờ nhắn trước cho khỏi quên."
        }
      ]
    },
    {
      "id": "listen-b1-conv-4",
      "cefrLevel": "B1",
      "title": "A Call to the Dentist",
      "audioText": "Good morning, Park Street Dental. How can I help? Hi. I've got an appointment on Thursday at two, but I'm afraid I can't make it. That's all right. Can I take your name? It's Anna Novak. Thank you. Would you like to cancel it or move it? Move it, please. Something's come up at work. Have you got anything next week? Let me see. There's Tuesday at ten, or Wednesday at half past three. Hmm, Wednesday's tricky. I have to pick my son up from school. Did you say Tuesday at ten? Yes, ten in the morning. That should be fine. Oh, hang on. Is that with Doctor Lee? No, it's with Doctor Shah. Is that a problem? Well, I get really nervous at the dentist's, and Doctor Lee's so patient with me. Don't worry, you're not the only one. Let me check. Doctor Lee's free on Monday at quarter to nine. Perfect, I'll take that one. I can go to work afterwards. Lovely. You'll get a text in a minute. Great. Thanks so much for your help. You're welcome. See you on Monday!",
      "turns": [
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Good morning, Park Street Dental. How can I help?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Hi. I've got an appointment on Thursday at two, but I'm afraid I can't make it."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "That's all right. Can I take your name?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "It's Anna Novak."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Thank you. Would you like to cancel it or move it?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Move it, please. Something's come up at work. Have you got anything next week?"
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Let me see. There's Tuesday at ten, or Wednesday at half past three."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Hmm, Wednesday's tricky. I have to pick my son up from school. Did you say Tuesday at ten?"
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Yes, ten in the morning."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "That should be fine. Oh, hang on. Is that with Doctor Lee?"
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "No, it's with Doctor Shah. Is that a problem?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Well, I get really nervous at the dentist's, and Doctor Lee's so patient with me."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Don't worry, you're not the only one. Let me check. Doctor Lee's free on Monday at quarter to nine."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Perfect, I'll take that one. I can go to work afterwards."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "Lovely. You'll get a text in a minute."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Great. Thanks so much for your help."
        },
        {
          "speaker": "Receptionist",
          "voice": "m",
          "text": "You're welcome. See you on Monday!"
        }
      ],
      "ipa": "I'm afraid I can't make it → /aɪm‿əˌfreɪd‿aɪ ˌkɑːn ˈmeɪk‿ɪt/ · something's come up → /ˌsʌm.θɪŋz ˌkʌm‿ˈʌp/ · have you got anything next week → /həv ju ˌɡɒt‿en.i.θɪŋ ˌneks ˈwiːk/ · pick my son up from school → /ˌpɪk maɪ ˌsʌn‿ˌʌp frəm ˈskuːl/ · did you say Tuesday → /dɪdʒ.u ˌseɪ ˈtʃuːz.deɪ/ · you're not the only one → /jə ˌnɒt ði ˈəʊn.li wʌn/",
      "traps": "'I can't make it' means 'I can't come'. When people arrange a time on the phone, the day often changes, so keep listening until the end. ('I can't make it' nghĩa là tôi không đến được. Khi hẹn qua điện thoại, ngày giờ hay thay đổi, bạn nhớ nghe đến câu chốt cuối cùng.)",
      "clozeGaps": [
        "appointment",
        "cancel",
        "anything",
        "tricky",
        "pick",
        "nervous",
        "patient",
        "quarter",
        "text"
      ],
      "questions": [
        {
          "q": "What does Anna want at the beginning of the call?",
          "options": [
            "To cancel her appointment",
            "To change her appointment",
            "To make her first appointment"
          ],
          "answer": 1,
          "why": "She can't come on Thursday, and she asks the man to move the appointment.",
          "whyVi": "Thứ Năm cô ấy bận nên muốn dời lịch chứ không hủy."
        },
        {
          "q": "When is her new appointment?",
          "options": [
            "On Tuesday at ten",
            "On Wednesday afternoon",
            "On Monday morning"
          ],
          "answer": 2,
          "why": "Tuesday was free, but in the end she takes Monday at quarter to nine.",
          "whyVi": "Thứ Ba cũng có giờ trống, nhưng cuối cùng cô ấy chọn chín giờ kém mười lăm sáng thứ Hai."
        },
        {
          "q": "Why doesn't she take the Tuesday appointment?",
          "options": [
            "She'd feel better with a different dentist.",
            "She has to pick her son up from school then.",
            "She has to be at work at ten."
          ],
          "answer": 0,
          "why": "Tuesday is with Doctor Shah, but she feels calmer with Doctor Lee.",
          "whyVi": "Thứ Ba là bác sĩ Shah khám, còn cô ấy thấy yên tâm hơn với bác sĩ Lee."
        },
        {
          "q": "What does the man mean when he says 'you're not the only one'?",
          "options": [
            "Other people want the same time.",
            "Doctor Lee has a lot of patients that day.",
            "Many people are nervous at the dentist's."
          ],
          "answer": 2,
          "why": "She says she gets nervous, and he tells her that this is normal.",
          "whyVi": "Anna nói mình hay sợ khi đi nha sĩ, và anh lễ tân trấn an rằng nhiều người cũng vậy."
        }
      ]
    },
    {
      "id": "listen-b1-conv-5",
      "cefrLevel": "B1",
      "title": "Back from the Mountains",
      "audioText": "So, how was your weekend in the mountains? Oh, it was just what I needed. It was so cool and quiet up there. Lucky you! It was thirty-eight degrees here. I know, poor you! We walked for hours, and we hardly looked at our phones. You? Without your phone? I don't believe it! Well, to be honest, there was no signal. Ah, that explains it! And did it rain? Only on Saturday afternoon. It absolutely poured, so we ran into a tiny bakery and had hot chocolate until it stopped. That was the best part, actually. What, the rain? No, the bakery! The owner's about eighty, and she told us stories about the village. We stayed for two hours. That sounds lovely. I've always wanted to go there. You should! But go during the week if you can. The buses are packed at weekends. We had to stand all the way home! Good to know. I've got a few days off next month, so maybe I'll go then. Do it! And don't leave without trying the apple cake. I'll send you the name of the place.",
      "turns": [
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "So, how was your weekend in the mountains?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Oh, it was just what I needed. It was so cool and quiet up there."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Lucky you! It was thirty-eight degrees here."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "I know, poor you! We walked for hours, and we hardly looked at our phones."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "You? Without your phone? I don't believe it!"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Well, to be honest, there was no signal."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Ah, that explains it! And did it rain?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Only on Saturday afternoon. It absolutely poured, so we ran into a tiny bakery and had hot chocolate until it stopped. That was the best part, actually."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "What, the rain?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "No, the bakery! The owner's about eighty, and she told us stories about the village. We stayed for two hours."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "That sounds lovely. I've always wanted to go there."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "You should! But go during the week if you can. The buses are packed at weekends. We had to stand all the way home!"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Good to know. I've got a few days off next month, so maybe I'll go then."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Do it! And don't leave without trying the apple cake. I'll send you the name of the place."
        }
      ],
      "ipa": "just what I needed → /ˌdʒʌs ˌwɒt‿aɪ ˈniː.dɪd/ · we hardly looked at our phones → /wi ˌhɑːd.li ˌlʊkt‿ət‿ɑː ˈfəʊnz/ · to be honest → /tə bi‿ˈɒn.ɪst/ · until it stopped → /ənˌtɪl‿ɪt ˈstɒpt/ · a few days off → /ə ˌfjuː ˌdeɪz‿ˈɒf/ · don't leave without trying → /ˌdəʊn ˌliːv wɪˌðaʊt ˈtraɪ.ɪŋ/",
      "traps": "The h in 'honest' and 'hours' is silent. 'Hardly' doesn't mean 'hard'; it means 'almost not'. (Chữ h trong 'honest' và 'hours' không đọc. 'Hardly' nghĩa là hầu như không, chứ không phải 'chăm chỉ' hay 'vất vả'.)",
      "clozeGaps": [
        "needed",
        "degrees",
        "hardly",
        "signal",
        "poured",
        "eighty",
        "packed",
        "month",
        "trying"
      ],
      "questions": [
        {
          "q": "How was the trip for Trang?",
          "options": [
            "A bit boring without her phone",
            "Exactly the rest she wanted",
            "Nice, but the rain spoiled it"
          ],
          "answer": 1,
          "why": "She says it was just what she needed.",
          "whyVi": "Trang nói chuyến đi đúng là thứ cô ấy đang cần."
        },
        {
          "q": "Why did they hardly look at their phones?",
          "options": [
            "They were too busy walking and talking.",
            "They left them on the bus.",
            "The phones didn't work up there."
          ],
          "answer": 2,
          "why": "She admits there was no signal.",
          "whyVi": "Trang thú nhận là trên đó không có sóng."
        },
        {
          "q": "What did they do when it rained?",
          "options": [
            "They stayed in a bakery for two hours.",
            "They walked back to the village in the rain.",
            "They stood and waited for a bus."
          ],
          "answer": 0,
          "why": "They ran into a bakery and listened to the owner's stories.",
          "whyVi": "Họ chạy vào một tiệm bánh trú mưa rồi ngồi nghe bà chủ kể chuyện."
        },
        {
          "q": "What will Omar probably do?",
          "options": [
            "Go there by bus next weekend",
            "Go there on a weekday next month",
            "Ask Trang to bring him some cake"
          ],
          "answer": 1,
          "why": "He has a few days off next month, and Trang told him to go during the week.",
          "whyVi": "Tháng sau Omar được nghỉ vài ngày, và Trang khuyên anh ấy đi vào ngày thường."
        }
      ]
    },
    {
      "id": "listen-b1-conv-6",
      "cefrLevel": "B1",
      "title": "It Just Stops",
      "audioText": "Grace, have you got a minute? Sure. What's up? It's my laptop. It keeps losing the Wi-Fi. It works for about ten minutes, and then it just stops. How annoying! Have you tried turning it off and on again? Twice. And I've got a video call at three! OK, don't panic. Is it just your laptop, or is your phone the same? No, my phone's fine. Good, so it isn't the Wi-Fi. Go to Settings and click on the name of our network. OK, got it. Now click on Forget. Forget? Won't I lose all my files? No, no! It only forgets the password. Then you type it in again, and that usually works. All right. Um, so what's the password? It's on the wall, Minh. Right behind you. Oh, yes! Hang on. It's working! And it's much faster, too. Great. If it happens again, just give me a shout. I will. You're a lifesaver, Grace. I owe you one. Any time. Now go! It's nearly three!",
      "turns": [
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Grace, have you got a minute?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Sure. What's up?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "It's my laptop. It keeps losing the Wi-Fi. It works for about ten minutes, and then it just stops."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "How annoying! Have you tried turning it off and on again?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Twice. And I've got a video call at three!"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "OK, don't panic. Is it just your laptop, or is your phone the same?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "No, my phone's fine."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Good, so it isn't the Wi-Fi. Go to Settings and click on the name of our network."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "OK, got it."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Now click on Forget."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Forget? Won't I lose all my files?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "No, no! It only forgets the password. Then you type it in again, and that usually works."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "All right. Um, so what's the password?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "It's on the wall, Minh. Right behind you."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Oh, yes! Hang on. It's working! And it's much faster, too."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Great. If it happens again, just give me a shout."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "I will. You're a lifesaver, Grace. I owe you one."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Any time. Now go! It's nearly three!"
        }
      ],
      "ipa": "have you got a minute → /həv ju ˌɡɒt‿ə ˈmɪn.ɪt/ · turning it off and on again → /ˌtɜː.nɪŋ‿ɪt‿ˌɒf‿ən‿ˈɒn‿ə.ɡen/ · the name of our network → /ðə ˌneɪm‿əv‿ɑː ˈnet.wɜːk/ · type it in again → /ˌtaɪp‿ɪt‿ˈɪn‿ə.ɡen/ · it's on the wall → /ɪts‿ɒn ðə ˈwɔːl/ · I owe you one → /aɪ‿ˈəʊ ju ˌwʌn/",
      "traps": "'Turning it off and on again' sounds like one long word, because each ending joins the next vowel. 'It keeps losing the Wi-Fi' means it happens again and again. (Cả cụm được nói liền một hơi. 'Keep + V-ing' nghĩa là cứ lặp đi lặp lại.)",
      "clozeGaps": [
        "keeps",
        "annoying",
        "twice",
        "panic",
        "files",
        "type",
        "wall",
        "faster",
        "owe"
      ],
      "questions": [
        {
          "q": "What's wrong with Minh's laptop?",
          "options": [
            "It won't turn on again.",
            "All his files have gone.",
            "It doesn't stay online."
          ],
          "answer": 2,
          "why": "It loses the Wi-Fi after about ten minutes.",
          "whyVi": "Cứ khoảng mười phút là máy mất Wi-Fi."
        },
        {
          "q": "Why does Grace ask about his phone?",
          "options": [
            "To find out where the problem is",
            "To make the video call on it",
            "To get the password from it"
          ],
          "answer": 0,
          "why": "If the phone works, the problem must be the laptop, not the Wi-Fi.",
          "whyVi": "Nếu điện thoại vẫn vào mạng được thì lỗi là ở laptop chứ không phải Wi-Fi."
        },
        {
          "q": "What is Minh afraid of when Grace says 'Forget'?",
          "options": [
            "Forgetting his Wi-Fi password",
            "Losing everything on his laptop",
            "Being late for his call"
          ],
          "answer": 1,
          "why": "He asks, 'Won't I lose all my files?'",
          "whyVi": "Minh tưởng bấm 'Forget' là mất hết tài liệu trong máy."
        },
        {
          "q": "How does Minh feel at the end?",
          "options": [
            "Nervous, because it might stop again",
            "Annoyed, because it took such a long time",
            "Grateful, because Grace helped him in time"
          ],
          "answer": 2,
          "why": "He calls her a lifesaver and says he owes her one.",
          "whyVi": "Anh ấy gọi Grace là cứu tinh và nói nợ cô ấy một lần."
        }
      ]
    },
    {
      "id": "listen-b2-conv-1",
      "cefrLevel": "B2",
      "title": "Splitting the Bill",
      "audioText": "Excuse me, sorry. I know you're busy, but I think there's been a bit of a mix-up with our bill. Oh, I'm sorry. What seems to be the problem? Well, it says two prawn starters and a bottle of sparkling water, but we didn't have any of that. Let me have a look. Table nine, right? No, six. Ah, that explains it. Somebody must have pressed the wrong button. Those were for the people behind you. I'm really sorry about that. Don't worry, it happens. I used to work in a restaurant, so I know what Friday nights are like. Then you know exactly how I feel! Just give me a minute, and I'll print you a new one. Thanks. Oh, and could we split it, please? There are four of us. Of course. Four ways, then? Well, not exactly. My friend only had a soup, so it wouldn't be fair if we all paid the same. Fair enough. I'll bring the card machine, and you can each tell me what you had. Perfect. And is service included? It isn't, but please don't worry about that. Not after this! Don't be silly. You've been great. That's really kind of you. Well, at least let me get you all a coffee while you're waiting. It's on the house. Oh, you don't have to do that! I'd like to. And it gives me a chance to get the numbers right. In that case, three coffees, please. And could I have a mint tea?",
      "turns": [
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Excuse me, sorry. I know you're busy, but I think there's been a bit of a mix-up with our bill."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Oh, I'm sorry. What seems to be the problem?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Well, it says two prawn starters and a bottle of sparkling water, but we didn't have any of that."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Let me have a look. Table nine, right?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "No, six."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Ah, that explains it. Somebody must have pressed the wrong button. Those were for the people behind you. I'm really sorry about that."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Don't worry, it happens. I used to work in a restaurant, so I know what Friday nights are like."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Then you know exactly how I feel! Just give me a minute, and I'll print you a new one."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Thanks. Oh, and could we split it, please? There are four of us."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Of course. Four ways, then?"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Well, not exactly. My friend only had a soup, so it wouldn't be fair if we all paid the same."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "Fair enough. I'll bring the card machine, and you can each tell me what you had."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Perfect. And is service included?"
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "It isn't, but please don't worry about that. Not after this!"
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Don't be silly. You've been great."
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "That's really kind of you. Well, at least let me get you all a coffee while you're waiting. It's on the house."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Oh, you don't have to do that!"
        },
        {
          "speaker": "Waiter",
          "voice": "m",
          "text": "I'd like to. And it gives me a chance to get the numbers right."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "In that case, three coffees, please. And could I have a mint tea?"
        }
      ],
      "ipa": "there's been a bit of a mix-up → /ðəz bɪn‿ə ˌbɪt‿əv‿ə ˈmɪks.ʌp/ · what seems to be the problem → /ˌwɒt ˌsiːmz tə bi ðə ˈprɒb.ləm/ · must have pressed the wrong button → /ˌmʌst‿əv ˌpres ðə ˌrɒŋ ˈbʌt.ən/ · there are four of us → /ðər‿ə ˈfɔːr‿əv‿əs/ · what you had → /ˌwɒtʃ.u ˈhæd/ · you don't have to do that → /ju ˌdəʊn ˌhæf tə ˈduː ðæt/",
      "traps": "'Must have' sounds like /ˌmʌst‿əv/, and here it is a guess about the past. 'There's been a bit of a mix-up' is a soft, polite way to say 'this is wrong'. ('Must have + V3' là phỏng đoán về chuyện đã xảy ra. Nói 'a bit of a mix-up' giúp bạn phàn nàn mà vẫn lịch sự.)",
      "clozeGaps": [
        "busy",
        "explains",
        "button",
        "print",
        "split",
        "soup",
        "machine",
        "included",
        "silly",
        "chance"
      ],
      "questions": [
        {
          "q": "What's wrong with the bill?",
          "options": [
            "It includes things from another table.",
            "The starters aren't on it.",
            "It charges them twice for the soup."
          ],
          "answer": 0,
          "why": "The starters and the water were for the people behind them.",
          "whyVi": "Món khai vị và chai nước là của bàn phía sau."
        },
        {
          "q": "How does Anna react to the mistake?",
          "options": [
            "She's annoyed, because the waiter is so busy.",
            "She's relaxed, because she's done similar work.",
            "She's embarrassed, because she forgot her order."
          ],
          "answer": 1,
          "why": "She used to work in a restaurant, so she knows mistakes happen.",
          "whyVi": "Cô ấy từng làm ở nhà hàng nên hiểu chuyện nhầm lẫn là bình thường."
        },
        {
          "q": "Why doesn't she want to divide the bill equally?",
          "options": [
            "She'd like to pay for everybody herself.",
            "Two of them only had starters.",
            "One of them only had something small."
          ],
          "answer": 2,
          "why": "Her friend only had a soup, so paying the same wouldn't be fair.",
          "whyVi": "Bạn của Anna chỉ ăn một món súp, trả đều như nhau thì không công bằng."
        },
        {
          "q": "How does the waiter try to make up for the mistake?",
          "options": [
            "He takes the soup off the bill.",
            "He pays for the service himself.",
            "He offers them free drinks."
          ],
          "answer": 2,
          "why": "'On the house' means the restaurant pays, so the drinks cost them nothing.",
          "whyVi": "'On the house' nghĩa là nhà hàng mời, khách không phải trả tiền."
        }
      ]
    },
    {
      "id": "listen-b2-conv-2",
      "cefrLevel": "B2",
      "title": "When the Plan Went Wrong",
      "audioText": "So, Minh, can you tell me about a time when a plan went wrong at the last minute? Sure. Um, the first one that comes to mind is from last spring. I was working for a small furniture company, and we were about to open a new shop. OK. The adverts were out, everything was booked, and then, ten days before the opening, our main supplier rang. Half the furniture was going to be two weeks late. Oh dear. So what did you do? Well, my manager wanted to put the opening off. But we'd already invited over a hundred people, so I suggested opening anyway, with what we had. With half a shop? Basically, yes! We turned the empty half into a little café with free coffee, and we showed the missing furniture on a big screen. People could still order it, and we paid for the delivery. That's clever. And did it work? Better than we'd expected, actually. People stayed for ages, because they had somewhere to sit. We even kept the café in the end. Nice. And looking back, is there anything you'd do differently? Yes, definitely. I should have checked with the supplier weeks earlier. I just assumed everything was on its way. Well, thank you for being honest. You'd be surprised how many people tell me they've never made a mistake. I wish I could say that! Don't worry, I wouldn't have believed you. Right, let's talk about the job itself.",
      "turns": [
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "So, Minh, can you tell me about a time when a plan went wrong at the last minute?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Sure. Um, the first one that comes to mind is from last spring. I was working for a small furniture company, and we were about to open a new shop."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "OK."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "The adverts were out, everything was booked, and then, ten days before the opening, our main supplier rang. Half the furniture was going to be two weeks late."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "Oh dear. So what did you do?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Well, my manager wanted to put the opening off. But we'd already invited over a hundred people, so I suggested opening anyway, with what we had."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "With half a shop?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Basically, yes! We turned the empty half into a little café with free coffee, and we showed the missing furniture on a big screen. People could still order it, and we paid for the delivery."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "That's clever. And did it work?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Better than we'd expected, actually. People stayed for ages, because they had somewhere to sit. We even kept the café in the end."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "Nice. And looking back, is there anything you'd do differently?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Yes, definitely. I should have checked with the supplier weeks earlier. I just assumed everything was on its way."
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "Well, thank you for being honest. You'd be surprised how many people tell me they've never made a mistake."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "I wish I could say that!"
        },
        {
          "speaker": "Interviewer",
          "voice": "f",
          "text": "Don't worry, I wouldn't have believed you. Right, let's talk about the job itself."
        }
      ],
      "ipa": "we were about to open → /wi wər‿əˌbaʊt tu‿ˈəʊ.pən/ · what did you do → /ˌwɒt dɪdʒ.u ˈduː/ · we'd already invited → /wid‿ɔːlˌred.i‿ɪnˈvaɪ.tɪd/ · with what we had → /wɪð ˌwɒt wi ˈhæd/ · I should have checked → /aɪ ʃəd‿əv ˈtʃekt/ · on its way → /ˌɒn‿ɪts ˈweɪ/",
      "traps": "'I should have checked' sounds like /aɪ ʃəd‿əv ˈtʃekt/, and it means he didn't check. The quick /d/ in 'we'd already invited' is 'had'. ('Should have + V3' là đáng lẽ nên làm mà đã không làm. Âm /d/ rất ngắn trong 'we'd already invited' chính là 'had'.)",
      "clozeGaps": [
        "spring",
        "adverts",
        "main",
        "hundred",
        "empty",
        "screen",
        "ages",
        "differently",
        "assumed",
        "honest"
      ],
      "questions": [
        {
          "q": "What was the problem in Minh's story?",
          "options": [
            "Not enough people came to the opening.",
            "Some of the furniture was going to be late.",
            "The new shop was too small for a café."
          ],
          "answer": 1,
          "why": "The supplier rang to say that half the furniture would come two weeks late.",
          "whyVi": "Nhà cung cấp báo một nửa số đồ nội thất sẽ giao trễ hai tuần."
        },
        {
          "q": "What did Minh's manager want to do at first?",
          "options": [
            "Open the shop on a later date",
            "Invite a hundred more people",
            "Look for another supplier"
          ],
          "answer": 0,
          "why": "The manager wanted to put the opening off, which means doing it later.",
          "whyVi": "Sếp muốn hoãn ngày khai trương ('put off' là hoãn lại)."
        },
        {
          "q": "Why was the café a good idea?",
          "options": [
            "It made more money than the furniture.",
            "It was cheaper than the adverts.",
            "It gave people a reason to stay."
          ],
          "answer": 2,
          "why": "People had somewhere to sit, so they stayed much longer.",
          "whyVi": "Khách có chỗ ngồi nên nán lại lâu hơn nhiều."
        },
        {
          "q": "What does the interviewer like about his answer at the end?",
          "options": [
            "He says he has never made a mistake.",
            "He admits that he got something wrong.",
            "He knows a lot about the job itself."
          ],
          "answer": 1,
          "why": "He says he should have checked earlier, and she thanks him for being honest.",
          "whyVi": "Minh thừa nhận đáng lẽ phải kiểm tra sớm hơn, và người phỏng vấn quý sự thật thà đó."
        }
      ]
    },
    {
      "id": "listen-b2-conv-3",
      "cefrLevel": "B2",
      "title": "Be Honest",
      "audioText": "So, be honest. How was it? I loved the beginning. That story about your grandmother's first phone was brilliant. Everybody was listening. Oh, good. I must have practised that bit twenty times. It showed. You looked really relaxed. Hmm. I can hear a but coming. Just a small one! It's the slides in the middle, the ones about prices. There's so much text on them that people start reading and stop listening to you. Yeah, I was worried about that. I just didn't want to leave anything out. I know, but people can't do both at once. What if you had one big number on each slide and explained the rest yourself? And if somebody asks for the details? Then give them a handout at the end. They'll have all the details, and you'll have their attention. That makes sense. To tell you the truth, the text is really for me. When I get nervous, I just read what's on the screen. Lots of people do. But you don't need it, Daniel. You know this stuff better than anyone else in the room. Do you really think so? I know so. Just talk to them the way you did at the beginning. OK, I'll cut the text tonight. You couldn't listen to it one more time tomorrow, could you? I'll buy you a coffee. Make it a coffee and a piece of cake, and you've got a deal.",
      "turns": [
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "So, be honest. How was it?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "I loved the beginning. That story about your grandmother's first phone was brilliant. Everybody was listening."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Oh, good. I must have practised that bit twenty times."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "It showed. You looked really relaxed."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Hmm. I can hear a but coming."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Just a small one! It's the slides in the middle, the ones about prices. There's so much text on them that people start reading and stop listening to you."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Yeah, I was worried about that. I just didn't want to leave anything out."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "I know, but people can't do both at once. What if you had one big number on each slide and explained the rest yourself?"
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "And if somebody asks for the details?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Then give them a handout at the end. They'll have all the details, and you'll have their attention."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "That makes sense. To tell you the truth, the text is really for me. When I get nervous, I just read what's on the screen."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Lots of people do. But you don't need it, Daniel. You know this stuff better than anyone else in the room."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Do you really think so?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "I know so. Just talk to them the way you did at the beginning."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "OK, I'll cut the text tonight. You couldn't listen to it one more time tomorrow, could you? I'll buy you a coffee."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Make it a coffee and a piece of cake, and you've got a deal."
        }
      ],
      "ipa": "I must have practised → /aɪ ˌmʌst‿əv ˈpræk.tɪst/ · there's so much text on them → /ðəz ˌsəʊ mʌtʃ ˈtekst‿ɒn ðəm/ · leave anything out → /ˌliːv‿en.i.θɪŋ‿ˈaʊt/ · both at once → /ˌbəʊθ‿ət ˈwʌns/ · what's on the screen → /ˌwɒts‿ɒn ðə ˈskriːn/ · a piece of cake → /ə ˌpiːs‿ə ˈkeɪk/",
      "traps": "'I can hear a but coming' means 'I know you're going to criticise something now'. 'What if you had...?' is a gentle way to give advice. ('I can hear a but coming' là 'tôi biết sắp có chữ nhưng rồi'. 'What if you had...?' là cách góp ý nhẹ nhàng.)",
      "clozeGaps": [
        "brilliant",
        "twenty",
        "relaxed",
        "prices",
        "worried",
        "once",
        "handout",
        "nervous",
        "cut",
        "deal"
      ],
      "questions": [
        {
          "q": "What does Grace think of Daniel's talk?",
          "options": [
            "It starts well, but part of it needs work.",
            "The slides are great, but the story isn't.",
            "It's perfect, so he shouldn't cut anything."
          ],
          "answer": 0,
          "why": "She loved the beginning, but the slides in the middle have too much text.",
          "whyVi": "Cô ấy rất thích phần mở đầu, nhưng mấy slide ở giữa nhiều chữ quá."
        },
        {
          "q": "What happens when he shows the slides about prices?",
          "options": [
            "People ask him for more details.",
            "He leaves out the big numbers.",
            "People read and don't listen to him."
          ],
          "answer": 2,
          "why": "There's so much text that everybody starts reading.",
          "whyVi": "Slide nhiều chữ quá nên ai cũng mải đọc mà không nghe nữa."
        },
        {
          "q": "What is the real reason for all that text?",
          "options": [
            "He wants to use it as a handout.",
            "It helps him when he's nervous.",
            "Somebody asked him about the prices."
          ],
          "answer": 1,
          "why": "He says the text is really for him, because he reads it when he's nervous.",
          "whyVi": "Daniel thú nhận chữ trên slide là để cho mình, vì lúc run thì anh ấy cứ nhìn vào đó mà đọc."
        },
        {
          "q": "What will Grace probably do tomorrow?",
          "options": [
            "Listen to Daniel practise again",
            "Cut some text from his slides",
            "Make a cake for Daniel"
          ],
          "answer": 0,
          "why": "She agrees, as long as she gets a coffee and a piece of cake.",
          "whyVi": "Grace đồng ý nghe lại, miễn là được mời cà phê và một miếng bánh."
        }
      ]
    },
    {
      "id": "listen-b2-conv-4",
      "cefrLevel": "B2",
      "title": "Two Days or Three?",
      "audioText": "Have you answered that email yet? The one about how many days we want in the office? Not yet. I'm going to say two. What about you? Three, probably. I actually like coming in. Really? I get twice as much done at home. I can't write a report with six people talking round me. Fair enough, but it depends on the work, doesn't it? If I've got a question, I can just walk over to your desk. When you're at home, I send you a message and wait for ages. Oh, come on, I'm not that bad! Well, sometimes! And think about the new people. When I started, I learned nearly everything just by listening to the rest of you. Hmm. I hadn't thought of that. You're right, I've hardly spoken to Nam since he joined. Exactly. But if we all come in on different days, what's the point? Last Thursday I spent an hour on the bus, and then I sat in video calls all day. Yeah, that's just silly. So why don't we all choose the same days? Say, Tuesday and Wednesday. We could have all our meetings then. And no meetings on the other days? I could live with that. Me too. It's not three, but it's better than what we've got now. Great. So who's going to write the email? Well, if you came into the office tomorrow, we could do it together. Nice try, Omar. I'll call you at ten.",
      "turns": [
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Have you answered that email yet? The one about how many days we want in the office?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Not yet. I'm going to say two. What about you?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Three, probably. I actually like coming in."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Really? I get twice as much done at home. I can't write a report with six people talking round me."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Fair enough, but it depends on the work, doesn't it? If I've got a question, I can just walk over to your desk. When you're at home, I send you a message and wait for ages."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Oh, come on, I'm not that bad!"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Well, sometimes! And think about the new people. When I started, I learned nearly everything just by listening to the rest of you."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Hmm. I hadn't thought of that. You're right, I've hardly spoken to Nam since he joined."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Exactly."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "But if we all come in on different days, what's the point? Last Thursday I spent an hour on the bus, and then I sat in video calls all day."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Yeah, that's just silly. So why don't we all choose the same days? Say, Tuesday and Wednesday. We could have all our meetings then."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "And no meetings on the other days? I could live with that."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Me too. It's not three, but it's better than what we've got now."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Great. So who's going to write the email?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Well, if you came into the office tomorrow, we could do it together."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Nice try, Omar. I'll call you at ten."
        }
      ],
      "ipa": "twice as much → /ˌtwaɪs‿əz ˈmʌtʃ/ · it depends on the work → /ɪt dɪˌpendz‿ɒn ðə ˈwɜːk/ · I hadn't thought of that → /aɪ ˌhæd.ən ˈθɔːt‿əv ðæt/ · an hour on the bus → /ən‿ˌaʊər‿ɒn ðə ˈbʌs/ · what's the point → /ˌwɒts ðə ˈpɔɪnt/ · I could live with that → /aɪ kəd ˈlɪv wɪð ðæt/",
      "traps": "In 'I hadn't thought of that', the /t/ of 'hadn't' disappears: /ˌhæd.ən/. 'I could live with that' means 'it isn't perfect, but I accept it'. (Âm /t/ trong 'hadn't' bị nuốt nên rất dễ nghe sót nghĩa phủ định. 'I could live with that' nghĩa là tạm chấp nhận được.)",
      "clozeGaps": [
        "probably",
        "twice",
        "depends",
        "desk",
        "ages",
        "hardly",
        "silly",
        "choose",
        "together",
        "try"
      ],
      "questions": [
        {
          "q": "What do they agree on in the end?",
          "options": [
            "Everyone should be in on the same two days.",
            "Everyone should come in three days a week.",
            "Everyone should choose their own days."
          ],
          "answer": 0,
          "why": "They want everybody in on Tuesday and Wednesday, with all the meetings then.",
          "whyVi": "Họ muốn mọi người cùng lên văn phòng thứ Ba và thứ Tư, họp hành dồn hết vào hai ngày đó."
        },
        {
          "q": "Why does Yuki like working at home?",
          "options": [
            "She can have video calls all day.",
            "She can concentrate better there.",
            "She gets quicker answers there."
          ],
          "answer": 1,
          "why": "She says she can't write a report with six people talking round her.",
          "whyVi": "Cô ấy nói không thể viết báo cáo khi xung quanh có sáu người đang nói chuyện."
        },
        {
          "q": "Which of Omar's points makes Yuki think again?",
          "options": [
            "She takes too long to answer messages.",
            "Three days would be better than two.",
            "New people learn from the others."
          ],
          "answer": 2,
          "why": "She says 'I hadn't thought of that' when he talks about the new people.",
          "whyVi": "Khi Omar nhắc đến người mới, Yuki thừa nhận mình chưa nghĩ tới điều đó."
        },
        {
          "q": "What does Yuki mean when she says 'Nice try, Omar'?",
          "options": [
            "She likes the email he's written.",
            "She isn't coming in tomorrow.",
            "She's sorry she can't help him."
          ],
          "answer": 1,
          "why": "He's trying to get her into the office, but she'd rather call him.",
          "whyVi": "Omar đang dụ cô ấy lên văn phòng, nhưng cô ấy nhận ra ngay và chỉ hẹn gọi điện."
        }
      ]
    },
    {
      "id": "listen-b2-conv-5",
      "cefrLevel": "B2",
      "title": "Stuck at the Airport",
      "audioText": "Hi, I hope you can help. My flight's been delayed by three hours, so I'm going to miss my connection. Oh dear. Where are you trying to get to? Manchester. I'm supposed to change in Paris, but I won't get there in time now. OK, let me see what I can do. Could I have your passport, please? Here you are. The thing is, it's my daughter's birthday tomorrow, and I promised I'd be there for breakfast. Ah! How old is she going to be? Six. She made me promise about ten times. Then we'd better get you home! Right, because of the storm, everybody's trying to change their flights. I've got one at seven tomorrow morning. That's too late. Is there really nothing tonight? Bear with me. Oh, hang on, somebody's just cancelled. There's one seat on a direct flight at quarter past six. It's with another airline, but it won't cost you anything. You're joking! I'll take it! It's a middle seat in the back row, I'm afraid. I'd sit on the wing if I had to! What about my suitcase, though? I've already checked it in. I'll ask them to move it, but I can't promise it'll be on the same plane. If it isn't, we'll send it to your house. That's fine, as long as I've got her present with me. Great. You need gate four. They start boarding in twenty minutes, so I wouldn't stop for a coffee. Don't worry, I'm already running. Thank you so much!",
      "turns": [
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Hi, I hope you can help. My flight's been delayed by three hours, so I'm going to miss my connection."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "Oh dear. Where are you trying to get to?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Manchester. I'm supposed to change in Paris, but I won't get there in time now."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "OK, let me see what I can do. Could I have your passport, please?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Here you are. The thing is, it's my daughter's birthday tomorrow, and I promised I'd be there for breakfast."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "Ah! How old is she going to be?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Six. She made me promise about ten times."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "Then we'd better get you home! Right, because of the storm, everybody's trying to change their flights. I've got one at seven tomorrow morning."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "That's too late. Is there really nothing tonight?"
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "Bear with me. Oh, hang on, somebody's just cancelled. There's one seat on a direct flight at quarter past six. It's with another airline, but it won't cost you anything."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "You're joking! I'll take it!"
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "It's a middle seat in the back row, I'm afraid."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "I'd sit on the wing if I had to! What about my suitcase, though? I've already checked it in."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "I'll ask them to move it, but I can't promise it'll be on the same plane. If it isn't, we'll send it to your house."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "That's fine, as long as I've got her present with me."
        },
        {
          "speaker": "Agent",
          "voice": "f",
          "text": "Great. You need gate four. They start boarding in twenty minutes, so I wouldn't stop for a coffee."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Don't worry, I'm already running. Thank you so much!"
        }
      ],
      "ipa": "my flight's been delayed → /maɪ ˌflaɪts bɪn dɪˈleɪd/ · I'm going to miss → /aɪm ɡə.nə ˈmɪs/ · what I can do → /ˌwɒt‿aɪ kən ˈduː/ · we'd better get you home → /wid ˌbet.ə ˌɡetʃ.u ˈhəʊm/ · at quarter past six → /ət ˌkwɔː.tə pɑːs ˈsɪks/ · as long as I've got her present → /əz ˌlɒŋ‿əz‿aɪv ˌɡɒt‿ə ˈprez.ənt/",
      "traps": "'Bear with me' means 'please wait a moment'. In 'got her present', 'her' loses its h and sounds like 'a': /ˌɡɒt‿ə/. ('Bear with me' nghĩa là xin chờ một chút. Từ 'her' mất âm h khi nói nhanh, nghe gần giống 'a'.)",
      "clozeGaps": [
        "connection",
        "supposed",
        "passport",
        "daughter's",
        "storm",
        "cancelled",
        "airline",
        "wing",
        "suitcase",
        "boarding"
      ],
      "questions": [
        {
          "q": "What is Tom's problem at the start?",
          "options": [
            "His flight home has been cancelled.",
            "He'll arrive too late for his next flight.",
            "He's lost his passport and his suitcase."
          ],
          "answer": 1,
          "why": "His first flight is three hours late, so he'll miss the next one in Paris.",
          "whyVi": "Chuyến đầu bị trễ ba tiếng nên anh ấy sẽ lỡ chuyến nối ở Paris."
        },
        {
          "q": "Why does he want to be home tonight?",
          "options": [
            "He has another flight at seven tomorrow.",
            "His daughter is flying in the morning.",
            "He made a promise to his daughter."
          ],
          "answer": 2,
          "why": "It's her birthday tomorrow, and he promised to be there for breakfast.",
          "whyVi": "Mai là sinh nhật con gái, và anh ấy đã hứa sẽ có mặt lúc ăn sáng."
        },
        {
          "q": "How does he feel about the seat?",
          "options": [
            "He doesn't mind where he sits.",
            "He'd rather sit near the wing.",
            "He's sorry that it's in the middle."
          ],
          "answer": 0,
          "why": "He jokes that he'd even sit on the wing.",
          "whyVi": "Anh ấy đùa rằng có phải ngồi trên cánh máy bay cũng được."
        },
        {
          "q": "What does the agent mean by 'I wouldn't stop for a coffee'?",
          "options": [
            "The coffee at the airport isn't good.",
            "He'll get a free coffee on the plane.",
            "He should go to the gate straight away."
          ],
          "answer": 2,
          "why": "Boarding starts in twenty minutes, so he has to hurry.",
          "whyVi": "Hai mươi phút nữa là bắt đầu lên máy bay, nên ý cô ấy là anh ấy phải đi ngay."
        }
      ]
    },
    {
      "id": "listen-b2-conv-6",
      "cefrLevel": "B2",
      "title": "Did You See My Photos?",
      "audioText": "Did you see my photos from Hoi An? You didn't say anything. Oh, sorry, I haven't seen them! I deleted all my social media last month. All of it? Why? I looked at how much time I was spending on it. Nearly three hours a day! That's pretty normal, isn't it? Nam, that's almost a whole day every week! OK, when you put it like that, it sounds terrible. So how was it? The first few days were awful. I kept picking up my phone and then wondering why. After that, it was surprisingly easy. I've thought about doing it, but I'd be worried about losing touch with people. That's exactly what I thought. But the people who matter still text me. And my cousin rang me last Sunday, for the first time in years. We talked for two hours. So you're never going back? Oh, I probably will. I miss the silly cat videos. But not in bed! I've been sleeping so much better. I don't think I could do a whole month. Then start small. Turn off your notifications in the evening, and leave your phone in the kitchen when you go to bed. In the kitchen? But it's my alarm clock! You can buy a real one, you know. They're about five pounds. You've got an answer for everything, haven't you? All right, I'll try it for a week. But first, do you want to see my photos or not? Go on, then. Show me!",
      "turns": [
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Did you see my photos from Hoi An? You didn't say anything."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh, sorry, I haven't seen them! I deleted all my social media last month."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "All of it? Why?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "I looked at how much time I was spending on it. Nearly three hours a day!"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "That's pretty normal, isn't it?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Nam, that's almost a whole day every week!"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "OK, when you put it like that, it sounds terrible. So how was it?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "The first few days were awful. I kept picking up my phone and then wondering why. After that, it was surprisingly easy."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I've thought about doing it, but I'd be worried about losing touch with people."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "That's exactly what I thought. But the people who matter still text me. And my cousin rang me last Sunday, for the first time in years. We talked for two hours."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "So you're never going back?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh, I probably will. I miss the silly cat videos. But not in bed! I've been sleeping so much better."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I don't think I could do a whole month."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Then start small. Turn off your notifications in the evening, and leave your phone in the kitchen when you go to bed."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "In the kitchen? But it's my alarm clock!"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "You can buy a real one, you know. They're about five pounds."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "You've got an answer for everything, haven't you? All right, I'll try it for a week. But first, do you want to see my photos or not?"
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Go on, then. Show me!"
        }
      ],
      "ipa": "how much time I was spending → /ˌhaʊ mʌtʃ ˌtaɪm‿aɪ wəz ˈspen.dɪŋ/ · when you put it like that → /ˌwen ju ˌpʊt‿ɪt laɪk ˈðæt/ · the first few days → /ðə ˌfɜːs ˌfjuː ˈdeɪz/ · I kept picking up my phone → /aɪ ˌkep ˌpɪk.ɪŋ‿ʌp maɪ ˈfəʊn/ · for the first time in years → /fə ðə ˌfɜːs ˌtaɪm‿ɪn ˈjɪəz/ · haven't you → /ˈhæv.ən.tʃu/",
      "traps": "'When you put it like that' means 'now you say it that way, I see your point'. In 'first few' and 'kept picking', the /t/ disappears. ('When you put it like that' nghĩa là 'nghe bạn nói vậy thì đúng thật'. Âm /t/ kẹt giữa hai phụ âm thường bị nuốt.)",
      "clozeGaps": [
        "deleted",
        "normal",
        "awful",
        "wondering",
        "losing",
        "matter",
        "silly",
        "better",
        "alarm",
        "answer"
      ],
      "questions": [
        {
          "q": "Why hasn't Sofia seen the photos?",
          "options": [
            "She's been busy with her cousin.",
            "Nam forgot to send them to her phone.",
            "She's taken a break from social media."
          ],
          "answer": 2,
          "why": "She deleted all her social media last month.",
          "whyVi": "Cô ấy đã xóa hết mạng xã hội từ tháng trước."
        },
        {
          "q": "Why did she decide to do it?",
          "options": [
            "She was shocked by the hours she spent on it.",
            "People had stopped texting and calling her.",
            "She'd lost touch with her cousin because of it."
          ],
          "answer": 0,
          "why": "She was spending nearly three hours a day on it.",
          "whyVi": "Cô ấy phát hiện mình tốn gần ba tiếng mỗi ngày cho mạng xã hội."
        },
        {
          "q": "What is Nam worried about?",
          "options": [
            "Not sleeping well any more",
            "Losing contact with people",
            "Missing the silly videos"
          ],
          "answer": 1,
          "why": "He says he'd be worried about losing touch with people.",
          "whyVi": "Nam sợ mất liên lạc với mọi người."
        },
        {
          "q": "What will Sofia probably do in the future?",
          "options": [
            "Use social media again, but not in bed",
            "Stay away from social media forever",
            "Keep her phone in the kitchen all day"
          ],
          "answer": 0,
          "why": "She says she'll probably go back, but she sleeps better without it in bed.",
          "whyVi": "Cô ấy nói chắc sẽ dùng lại, nhưng không lướt trên giường nữa vì giờ ngủ ngon hơn hẳn."
        }
      ]
    },
    {
      "id": "listen-a1-talk-1",
      "cefrLevel": "A1",
      "title": "A Message from Mum",
      "audioText": "Hi Anna, it's Mum. I'm at Grandma's house, and I'm coming home late tonight. Your dinner is in the kitchen. It's fish and rice. And eat the vegetables too, please! Can you buy some eggs? We need them for breakfast. The shop closes at nine. Oh, and don't call my phone. It's on the kitchen table! This is Grandma's phone. Okay, see you later. Bye!",
      "turns": [
        {
          "speaker": "Mum",
          "voice": "f",
          "text": "Hi Anna, it's Mum. I'm at Grandma's house, and I'm coming home late tonight."
        },
        {
          "speaker": "Mum",
          "voice": "f",
          "text": "Your dinner is in the kitchen. It's fish and rice. And eat the vegetables too, please!"
        },
        {
          "speaker": "Mum",
          "voice": "f",
          "text": "Can you buy some eggs? We need them for breakfast. The shop closes at nine."
        },
        {
          "speaker": "Mum",
          "voice": "f",
          "text": "Oh, and don't call my phone. It's on the kitchen table! This is Grandma's phone. Okay, see you later. Bye!"
        }
      ],
      "ipa": "fish and rice → /ˌfɪʃ‿ən ˈraɪs/ · can you buy some eggs → /kən jə ˌbaɪ səm‿ˈeɡz/ · closes at nine → /ˌkləʊ.zɪz‿ət ˈnaɪn/ · don't call my phone → /ˌdəʊn ˌkɔːl maɪ ˈfəʊn/ · see you later → /ˌsiː jə ˈleɪ.tər/",
      "traps": "Words like 'can', 'some' and 'at' are short and quiet. Listen for the strong words: late, eggs, nine, table. (Những từ như can, some, at đọc rất ngắn và nhẹ. Bạn cứ bám theo các từ được nhấn mạnh: late, eggs, nine, table.)",
      "clozeGaps": [
        "late",
        "dinner",
        "some",
        "breakfast",
        "nine",
        "call",
        "table"
      ],
      "questions": [
        {
          "q": "Where is Mum now?",
          "options": [
            "At home",
            "At Grandma's house",
            "At the shop"
          ],
          "answer": 1,
          "why": "She says she is at Grandma's house.",
          "whyVi": "Mẹ nói mẹ đang ở nhà bà."
        },
        {
          "q": "What does Mum want Anna to do?",
          "options": [
            "Make breakfast.",
            "Call Grandma.",
            "Buy some eggs."
          ],
          "answer": 2,
          "why": "They need eggs for breakfast, and the shop closes at nine.",
          "whyVi": "Nhà cần trứng cho bữa sáng, nên mẹ nhờ Anna đi mua trước chín giờ."
        },
        {
          "q": "Why can't Anna call Mum's phone?",
          "options": [
            "Mum left it at home.",
            "Mum left it in the shop.",
            "Mum is busy in the kitchen."
          ],
          "answer": 0,
          "why": "Her phone is on the kitchen table, so it is at home.",
          "whyVi": "Điện thoại của mẹ đang nằm trên bàn trong bếp, tức là mẹ để quên ở nhà."
        }
      ]
    },
    {
      "id": "listen-a1-conv-7",
      "cefrLevel": "A1",
      "title": "What's Your Number?",
      "audioText": "Ben, what's your number? It's oh seven seven double oh. Oh seven seven double oh. Okay. Nine hundred, one six five. Nine hundred, one five six. Great! I'm calling you now. My phone isn't ringing. But there's a man talking! He says, hello, Pizza House. Pizza House? Sofia, that's not me! It's one six five, not one five six. Oh no! What do I say? Say two pizzas, please! I'm hungry.",
      "turns": [
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Ben, what's your number?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "It's oh seven seven double oh."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh seven seven double oh. Okay."
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "Nine hundred, one six five."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Nine hundred, one five six. Great! I'm calling you now."
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "My phone isn't ringing."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "But there's a man talking! He says, hello, Pizza House."
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "Pizza House? Sofia, that's not me! It's one six five, not one five six."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh no! What do I say?"
        },
        {
          "speaker": "Ben",
          "voice": "m",
          "text": "Say two pizzas, please! I'm hungry."
        }
      ],
      "ipa": "what's your number → /ˌwɒts jə ˈnʌm.bər/ · double oh → /ˌdʌb.əl‿ˈəʊ/ · I'm calling you now → /aɪm ˌkɔː.lɪŋ jə ˈnaʊ/ · isn't ringing → /ˌɪz.ən ˈrɪŋ.ɪŋ/ · there's a man talking → /ðəz‿ə ˌmæn ˈtɔː.kɪŋ/ · what do I say → /ˌwɒt du‿aɪ ˈseɪ/",
      "traps": "In a phone number, 'oh' is 0 and 'double oh' is 00. Sofia says the number again: is it the same? (Trong số điện thoại, oh là số 0, double oh là hai số 0. Bạn nghe thử xem Sofia nhắc lại có đúng không nhé.)",
      "clozeGaps": [
        "number",
        "calling",
        "phone",
        "man",
        "hello",
        "two",
        "hungry"
      ],
      "questions": [
        {
          "q": "What is the problem?",
          "options": [
            "Sofia has the wrong number.",
            "Ben's phone doesn't work.",
            "Pizza House is closed."
          ],
          "answer": 0,
          "why": "She calls Pizza House, not Ben.",
          "whyVi": "Sofia gọi nhầm sang tiệm Pizza House chứ không phải cho Ben."
        },
        {
          "q": "What is the end of Ben's number?",
          "options": [
            "one five six",
            "five one six",
            "one six five"
          ],
          "answer": 2,
          "why": "Ben says it's one six five, not one five six.",
          "whyVi": "Ben nói là một sáu năm, không phải một năm sáu."
        },
        {
          "q": "What does Ben want now?",
          "options": [
            "A new phone",
            "Some pizza",
            "Sofia's number"
          ],
          "answer": 1,
          "why": "He is hungry and wants two pizzas.",
          "whyVi": "Ben đang đói nên muốn gọi luôn hai cái pizza."
        }
      ]
    },
    {
      "id": "listen-a1-conv-8",
      "cefrLevel": "A1",
      "title": "Two Tickets, Please",
      "audioText": "Hello! Two tickets for the boat, please. Two adults? No, one adult and one child. How old is your daughter? She's four. Children under five are free. So that's eight pounds, please. Great. Oh, wait. She says she's five! Five? Yes. It's her birthday today. Sorry! Happy birthday! Then it's free for her today. Thank you! What time is the next boat? Half past two. And the birthday girl can sit at the front!",
      "turns": [
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Hello! Two tickets for the boat, please."
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "Two adults?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "No, one adult and one child."
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "How old is your daughter?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "She's four."
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "Children under five are free. So that's eight pounds, please."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Great. Oh, wait. She says she's five!"
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "Five?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Yes. It's her birthday today. Sorry!"
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "Happy birthday! Then it's free for her today."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Thank you! What time is the next boat?"
        },
        {
          "speaker": "Kate",
          "voice": "f",
          "text": "Half past two. And the birthday girl can sit at the front!"
        }
      ],
      "ipa": "one adult and one child → /ˌwʌn‿ˈæd.ʌlt‿ən ˌwʌn ˈtʃaɪld/ · how old is your daughter → /haʊ‿ˌəʊld‿ɪz jə ˈdɔː.tər/ · it's her birthday → /ɪts‿ə ˈbɜːθ.deɪ/ · next boat → /ˌneks ˈbəʊt/ · half past two → /ˌhɑːf pɑːs ˈtuː/ · sit at the front → /ˌsɪt‿ət ðə ˈfrʌnt/",
      "traps": "People often drop the h in 'her', so 'it's her birthday' sounds like 'it's a birthday'. In 'next boat' you don't hear the t. (Âm h trong 'her' hay bị bỏ, nên 'it's her birthday' nghe như 'it's a birthday'. Trong 'next boat', âm t cũng mất.)",
      "clozeGaps": [
        "tickets",
        "child",
        "four",
        "eight",
        "wait",
        "next",
        "front"
      ],
      "questions": [
        {
          "q": "What is the man doing?",
          "options": [
            "Buying a birthday present",
            "Looking for his daughter",
            "Buying boat tickets"
          ],
          "answer": 2,
          "why": "He asks for two tickets for the boat.",
          "whyVi": "Anh ấy hỏi mua hai vé đi thuyền."
        },
        {
          "q": "How old is the girl today?",
          "options": [
            "Four",
            "Five",
            "Eight"
          ],
          "answer": 1,
          "why": "He first says four, but she is five today.",
          "whyVi": "Lúc đầu anh ấy nói bốn tuổi, nhưng hôm nay bé vừa tròn năm tuổi."
        },
        {
          "q": "Why doesn't the girl pay?",
          "options": [
            "It's her birthday.",
            "She is under five.",
            "The boat is always free."
          ],
          "answer": 0,
          "why": "Children of five usually pay, but the woman makes it free for her birthday.",
          "whyVi": "Bé năm tuổi thì đúng ra phải mua vé, nhưng hôm nay là sinh nhật nên cô bán vé cho bé đi miễn phí."
        }
      ]
    },
    {
      "id": "listen-a1-conv-9",
      "cefrLevel": "A1",
      "title": "Dinner at Home",
      "audioText": "Minh, dinner's ready! Coming! What is it? Chicken, rice and soup. Oh, great! It smells so good. Can you get two glasses, please? Here you are. Hoa, where's the chicken? It's on the table. No, it isn't. There's only rice and soup. What? Where's the dog? He's under the table. He's eating something. Hey! That's our chicken! Well, it's his chicken now. Bad dog! Okay, soup and rice for us. That's fine. I love your soup.",
      "turns": [
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Minh, dinner's ready!"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Coming! What is it?"
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Chicken, rice and soup."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Oh, great! It smells so good."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Can you get two glasses, please?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Here you are. Hoa, where's the chicken?"
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "It's on the table."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "No, it isn't. There's only rice and soup."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "What? Where's the dog?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "He's under the table. He's eating something."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Hey! That's our chicken!"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Well, it's his chicken now."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Bad dog! Okay, soup and rice for us."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "That's fine. I love your soup."
        }
      ],
      "ipa": "dinner's ready → /ˌdɪn.əz ˈred.i/ · what is it → /ˌwɒt‿ˈɪz‿ɪt/ · rice and soup → /ˌraɪs‿ən ˈsuːp/ · it's on the table → /ɪts‿ɒn ðə ˈteɪ.bəl/ · that's our chicken → /ˌðæts‿ɑː ˈtʃɪk.ɪn/",
      "traps": "Listen for 'on' and 'under': one small word changes the story. The word 'and' is very short here, just /ən/. (Bạn nghe kỹ 'on' và 'under': chỉ một từ nhỏ là đổi cả câu chuyện. Từ 'and' ở đây rất ngắn, chỉ còn /ən/.)",
      "clozeGaps": [
        "ready",
        "glasses",
        "only",
        "under",
        "eating",
        "his",
        "love"
      ],
      "questions": [
        {
          "q": "Where is the chicken now?",
          "options": [
            "On the table with the rice",
            "Under the table with the dog",
            "In the kitchen with the soup"
          ],
          "answer": 1,
          "why": "The dog is under the table, and he is eating it.",
          "whyVi": "Con chó đang ở dưới gầm bàn và đang ăn món gà đó."
        },
        {
          "q": "What do Hoa and Minh have for dinner?",
          "options": [
            "Soup and rice",
            "Chicken and rice",
            "Only soup"
          ],
          "answer": 0,
          "why": "The dog has the chicken, so they have soup and rice.",
          "whyVi": "Món gà bị chó ăn mất rồi, nên hai người ăn canh với cơm."
        },
        {
          "q": "What does Minh think at the end?",
          "options": [
            "He wants more chicken.",
            "The dog is still hungry.",
            "Soup and rice is okay."
          ],
          "answer": 2,
          "why": "He says that's fine, and he loves the soup.",
          "whyVi": "Minh nói không sao, vì anh ấy rất thích món canh của Hoa."
        }
      ]
    },
    {
      "id": "listen-a2-conv-7",
      "cefrLevel": "A2",
      "title": "Lost Keys",
      "audioText": "Priya, I can't find my keys, and I'm already late! Did you look in your jacket? Yes, and in my bag, and on the table. Okay, think. What did you do when you came home last night? I put the shopping in the kitchen. Then I put the milk in the fridge. And your keys? They were in my hand, I think. Oh. One minute. Tom? Where are you going? Found them! They were in the fridge, next to the milk. You're joking! No, feel them! They're really cold. Great. Now go, or you'll miss your bus. Thanks, bye! Wait, where's my phone? Try the fridge!",
      "turns": [
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Priya, I can't find my keys, and I'm already late!"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Did you look in your jacket?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Yes, and in my bag, and on the table."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Okay, think. What did you do when you came home last night?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "I put the shopping in the kitchen. Then I put the milk in the fridge."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "And your keys?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "They were in my hand, I think. Oh. One minute."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Tom? Where are you going?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Found them! They were in the fridge, next to the milk."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "You're joking!"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "No, feel them! They're really cold."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Great. Now go, or you'll miss your bus."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Thanks, bye! Wait, where's my phone?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Try the fridge!"
        }
      ],
      "ipa": "can't find my keys → /ˌkɑːn ˌfaɪn maɪ ˈkiːz/ · did you look → /ˌdɪdʒə ˈlʊk/ · last night → /ˌlɑːs ˈnaɪt/ · where are you going → /ˌweər‿ə jə ˈɡəʊ.ɪŋ/ · next to the milk → /ˌneks tə ðə ˈmɪlk/",
      "traps": "The t is often lost in 'can't find', 'last night' and 'next to'. 'Can't' has a long sound, /kɑːn/; 'can' is short, /kən/. (Âm t thường mất trong can't find, last night, next to. Muốn phân biệt, bạn nghe nguyên âm: can't đọc dài /kɑːn/, can đọc ngắn /kən/.)",
      "clozeGaps": [
        "late",
        "jacket",
        "shopping",
        "hand",
        "next",
        "cold",
        "miss",
        "phone"
      ],
      "questions": [
        {
          "q": "How does Priya help Tom?",
          "options": [
            "She looks in his bag.",
            "She gives him her keys.",
            "She asks about last night."
          ],
          "answer": 2,
          "why": "She asks what he did when he came home, and then he remembers.",
          "whyVi": "Priya hỏi Tom tối qua về nhà đã làm những gì, nhờ vậy anh ấy nhớ ra."
        },
        {
          "q": "Why were the keys in the fridge?",
          "options": [
            "Tom put them there with the milk.",
            "Priya put them there as a joke.",
            "They fell out of Tom's jacket."
          ],
          "answer": 0,
          "why": "The keys were in his hand when he put the milk away.",
          "whyVi": "Lúc cất sữa, Tom đang cầm chìa khóa trên tay nên để luôn vào tủ lạnh."
        },
        {
          "q": "What is Tom's problem at the end?",
          "options": [
            "He is too late for the bus.",
            "He can't find his phone.",
            "His hands are too cold."
          ],
          "answer": 1,
          "why": "He has his keys now, but then he asks where his phone is.",
          "whyVi": "Vừa tìm được chìa khóa xong, Tom lại hỏi điện thoại đâu."
        }
      ]
    },
    {
      "id": "listen-a2-conv-8",
      "cefrLevel": "A2",
      "title": "At the Hairdresser's",
      "audioText": "Hello, come and sit down. Do I know you from somewhere? I don't think so. It's my first time here. Okay. So, what would you like today? Short hair, please. Really short. Are you sure? It's so long and beautiful! I'm sure. My sister and I are twins, and everyone thinks I'm her. I want to look different. Wait. Is your sister called Lan? Yes! How do you know? She was here this morning. And she wanted to look different too. What? What did you do? I cut her hair. It's really short now. Stop! Don't cut anything! Just wash it, please.",
      "turns": [
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Hello, come and sit down. Do I know you from somewhere?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "I don't think so. It's my first time here."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Okay. So, what would you like today?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Short hair, please. Really short."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Are you sure? It's so long and beautiful!"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "I'm sure. My sister and I are twins, and everyone thinks I'm her. I want to look different."
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "Wait. Is your sister called Lan?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Yes! How do you know?"
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "She was here this morning. And she wanted to look different too."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "What? What did you do?"
        },
        {
          "speaker": "Leo",
          "voice": "m",
          "text": "I cut her hair. It's really short now."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Stop! Don't cut anything! Just wash it, please."
        }
      ],
      "ipa": "come and sit down → /ˌkʌm‿ən ˌsɪt ˈdaʊn/ · what would you like → /ˌwɒt wʊdʒə ˈlaɪk/ · my sister and I → /maɪ ˌsɪs.tər‿ən‿ˈaɪ/ · what did you do → /ˌwɒt dɪdʒə ˈduː/ · I cut her hair → /aɪ ˌkʌt‿ə ˈheər/ · just wash it → /ˌdʒʌs ˈwɒʃ‿ɪt/",
      "traps": "'Would you' sounds like /wʊdʒə/ and 'did you' sounds like /dɪdʒə/. Twins are two children born on the same day to the same mother. (Would you nghe như /wʊdʒə/, did you nghe như /dɪdʒə/. Twins là cặp sinh đôi, từ này rất quan trọng để hiểu đoạn kết.)",
      "clozeGaps": [
        "somewhere",
        "first",
        "today",
        "beautiful",
        "twins",
        "called",
        "morning",
        "wash"
      ],
      "questions": [
        {
          "q": "Why does the woman want short hair?",
          "options": [
            "Her sister told her to do it.",
            "She wants to look different.",
            "Long hair is hard to wash."
          ],
          "answer": 1,
          "why": "Everyone thinks she is her twin sister, and she doesn't like that.",
          "whyVi": "Ai cũng nhầm cô ấy với người chị em sinh đôi, nên cô ấy muốn trông khác đi."
        },
        {
          "q": "What did the hairdresser do this morning?",
          "options": [
            "He called her sister.",
            "He washed Trang's hair.",
            "He cut her sister's hair."
          ],
          "answer": 2,
          "why": "Lan was there this morning, and now her hair is really short.",
          "whyVi": "Sáng nay Lan đã đến tiệm và được anh ấy cắt tóc rất ngắn."
        },
        {
          "q": "Why does the woman say stop?",
          "options": [
            "Her sister has short hair now.",
            "He is cutting too much.",
            "She hasn't got much time."
          ],
          "answer": 0,
          "why": "With short hair, the two sisters will look the same again.",
          "whyVi": "Nếu cô ấy cũng cắt ngắn thì hai chị em lại giống hệt nhau."
        }
      ]
    },
    {
      "id": "listen-a2-conv-9",
      "cefrLevel": "A2",
      "title": "A Birthday Present",
      "audioText": "Nam, did you get something for Mum's birthday? Yes, a scarf. It's blue, with little white flowers. No way. From the shop next to the bank? Yes. Why? Look in my bag. What? Linh, it's exactly the same! I bought it this morning. Can you take yours back? No, it was half price. They won't take it back. What about you? I threw away the receipt. Wait a minute. How many scarves did Mum lose last winter? Two. She left one on the bus and one at the dentist's. So it's perfect! She can wear one and lose the other. All right. But she opens mine first!",
      "turns": [
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Nam, did you get something for Mum's birthday?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Yes, a scarf. It's blue, with little white flowers."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "No way. From the shop next to the bank?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Yes. Why?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Look in my bag."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "What? Linh, it's exactly the same!"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "I bought it this morning. Can you take yours back?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "No, it was half price. They won't take it back. What about you?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "I threw away the receipt."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Wait a minute. How many scarves did Mum lose last winter?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Two. She left one on the bus and one at the dentist's."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "So it's perfect! She can wear one and lose the other."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "All right. But she opens mine first!"
        }
      ],
      "ipa": "something for Mum's birthday → /ˌsʌm.θɪŋ fə ˌmʌmz ˈbɜːθ.deɪ/ · look in my bag → /ˌlʊk‿ɪn maɪ ˈbæɡ/ · exactly the same → /ɪɡˌzæk.li ðə ˈseɪm/ · what about you → /ˌwɒt‿əˌbaʊt ˈjuː/ · last winter → /ˌlɑːs ˈwɪn.tər/ · lose the other → /ˌluːz ði‿ˈʌð.ər/",
      "traps": "Before a vowel sound, 'the' is /ði/, as in 'the other'. In 'exactly the same' and 'last winter', you don't hear the t. (Trước nguyên âm, the đọc là /ði/ như trong the other. Trong exactly the same và last winter, âm t gần như mất. Scarves là số nhiều của scarf, khăn quàng cổ.)",
      "clozeGaps": [
        "something",
        "blue",
        "bag",
        "half",
        "receipt",
        "winter",
        "wear",
        "first"
      ],
      "questions": [
        {
          "q": "What is the problem?",
          "options": [
            "They bought the same present.",
            "They forgot the birthday.",
            "They can't find a nice scarf."
          ],
          "answer": 0,
          "why": "They both bought the same blue scarf.",
          "whyVi": "Hai người mua trúng cùng một kiểu khăn màu xanh."
        },
        {
          "q": "Why can't Linh take her scarf back?",
          "options": [
            "It was half price.",
            "She hasn't got the receipt.",
            "The shop is closed."
          ],
          "answer": 1,
          "why": "She threw away the receipt. The half-price scarf is Nam's.",
          "whyVi": "Linh đã vứt hóa đơn. Chiếc khăn giảm nửa giá là của Nam."
        },
        {
          "q": "Why does Nam think two scarves are fine?",
          "options": [
            "Mum loves white flowers.",
            "Linh can wear one.",
            "Mum often loses them."
          ],
          "answer": 2,
          "why": "She lost two scarves last winter, so an extra one is useful.",
          "whyVi": "Mùa đông trước mẹ làm mất hai cái, nên có thêm một cái để dành là vừa."
        }
      ]
    },
    {
      "id": "listen-a2-talk-1",
      "cefrLevel": "A2",
      "title": "Welcome to the Museum",
      "audioText": "Good morning, everyone, and welcome to the City Museum. I'm Daniel, and I'm your guide today. The tour takes about an hour. First, we're going to see the old kitchen, and then we're going upstairs to the toy room. That's my favourite! You can take photos, but please don't touch anything. Now, people always ask me, what's the oldest thing in the museum? Is it a chair? A clock? No. Look down. It's the floor! It's four hundred years old, and you're standing on it. So please walk carefully, and no dancing! Okay, this way.",
      "turns": [
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Good morning, everyone, and welcome to the City Museum. I'm Daniel, and I'm your guide today."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "The tour takes about an hour. First, we're going to see the old kitchen, and then we're going upstairs to the toy room. That's my favourite! You can take photos, but please don't touch anything."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Now, people always ask me, what's the oldest thing in the museum? Is it a chair? A clock? No. Look down. It's the floor! It's four hundred years old, and you're standing on it."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "So please walk carefully, and no dancing! Okay, this way."
        }
      ],
      "ipa": "about an hour → /əˌbaʊt‿ən‿ˈaʊər/ · we're going to see → /wə ɡənə ˈsiː/ · don't touch anything → /ˌdəʊn ˌtʌtʃ‿ˈen.i.θɪŋ/ · the oldest thing → /ði‿ˈəʊl.dɪs ˌθɪŋ/ · is it a chair → /ˌɪz‿ɪt‿ə ˈtʃeər/ · standing on it → /ˈstæn.dɪŋ‿ˌɒn‿ɪt/",
      "traps": "'Going to' often sounds like 'gonna', /ɡənə/. The guide asks a question and gives two wrong answers first, so keep listening. (Going to nói nhanh nghe như gonna. Người hướng dẫn đặt câu hỏi rồi đưa ra hai đáp án sai trước, nên bạn nghe tiếp đến cuối nhé.)",
      "clozeGaps": [
        "guide",
        "hour",
        "kitchen",
        "photos",
        "touch",
        "clock",
        "floor",
        "hundred",
        "carefully"
      ],
      "questions": [
        {
          "q": "What is Daniel doing?",
          "options": [
            "Cleaning the floor",
            "Selling old clocks",
            "Starting a tour"
          ],
          "answer": 2,
          "why": "He welcomes the group and says what they are going to see.",
          "whyVi": "Anh ấy chào cả đoàn và nói mọi người sắp được xem những gì."
        },
        {
          "q": "What can visitors do?",
          "options": [
            "Play with the toys",
            "Take photos",
            "Dance in the old kitchen"
          ],
          "answer": 1,
          "why": "Photos are okay, but people can't touch anything.",
          "whyVi": "Khách được chụp ảnh, nhưng không được chạm vào bất cứ thứ gì."
        },
        {
          "q": "Why must people walk carefully?",
          "options": [
            "The floor is very old.",
            "There are toys on the floor.",
            "The stairs are not safe."
          ],
          "answer": 0,
          "why": "The floor is four hundred years old. It is the oldest thing there.",
          "whyVi": "Sàn nhà đã bốn trăm năm tuổi, là thứ cổ nhất trong bảo tàng."
        }
      ]
    },
    {
      "id": "listen-a2-talk-2",
      "cefrLevel": "A2",
      "title": "My New Flat",
      "audioText": "Hi Jack, it's Grace! Guess what? I've got a new flat! It's small, but I love it. There's a bedroom, a tiny kitchen and a balcony, and I get the sun all morning. It's on the fourth floor, and there's no lift, so I'm going to be very fit! There's just one problem. My sofa is too big for the door! So I'm sitting on my sofa, and my sofa is on the stairs. The neighbours are lovely about it. One of them just brought me a cup of tea! Anyway, are you free on Saturday? I need some strong friends. Bring your brother, and I'll make lunch. Call me back. Bye!",
      "turns": [
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Hi Jack, it's Grace! Guess what? I've got a new flat! It's small, but I love it."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "There's a bedroom, a tiny kitchen and a balcony, and I get the sun all morning. It's on the fourth floor, and there's no lift, so I'm going to be very fit!"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "There's just one problem. My sofa is too big for the door! So I'm sitting on my sofa, and my sofa is on the stairs. The neighbours are lovely about it. One of them just brought me a cup of tea!"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Anyway, are you free on Saturday? I need some strong friends. Bring your brother, and I'll make lunch. Call me back. Bye!"
        }
      ],
      "ipa": "on the fourth floor → /ɒn ðə ˌfɔːθ ˈflɔːr/ · there's no lift → /ðəz ˌnəʊ ˈlɪft/ · just one problem → /ˌdʒʌs ˌwʌn ˈprɒb.ləm/ · too big for the door → /ˌtuː ˌbɪɡ fə ðə ˈdɔːr/ · a cup of tea → /ə ˌkʌp‿ə ˈtiː/ · are you free on Saturday → /ə jə ˌfriː‿ɒn ˈsæt.ə.deɪ/",
      "traps": "'Of' is almost lost in 'a cup of tea'. In voice messages, the real reason often comes after 'Anyway'. (Of gần như biến mất trong a cup of tea. Trong tin nhắn thoại, lý do chính thường đến sau từ Anyway, bạn để ý nhé.)",
      "clozeGaps": [
        "small",
        "balcony",
        "fourth",
        "lift",
        "door",
        "stairs",
        "tea",
        "strong",
        "lunch"
      ],
      "questions": [
        {
          "q": "Why does Grace call Jack?",
          "options": [
            "She needs help with her sofa.",
            "She wants to see his flat.",
            "She is looking for a new flat."
          ],
          "answer": 0,
          "why": "Her sofa can't go through the door, so she needs strong friends.",
          "whyVi": "Ghế sofa không lọt qua cửa, nên Grace cần mấy người bạn khỏe đến giúp."
        },
        {
          "q": "Where is Grace now?",
          "options": [
            "On the balcony",
            "In the kitchen",
            "On the stairs"
          ],
          "answer": 2,
          "why": "She is sitting on her sofa, and the sofa is on the stairs.",
          "whyVi": "Grace đang ngồi trên ghế sofa, mà ghế thì đang nằm ở cầu thang."
        },
        {
          "q": "What do we learn about the neighbours?",
          "options": [
            "They don't like the sofa.",
            "They are kind to her.",
            "They are coming to lunch."
          ],
          "answer": 1,
          "why": "They are lovely about the sofa, and one of them brought her tea.",
          "whyVi": "Họ không hề khó chịu, còn có người mang trà ra cho Grace."
        }
      ]
    },
    {
      "id": "listen-b1-conv-7",
      "cefrLevel": "B1",
      "title": "Where Shall We Eat?",
      "audioText": "Right, I'm starving. Where shall we eat? I don't mind. You choose. Okay. How about that new Indian place? Oh, I had curry last night, actually. Fine. Burgers? They're a bit heavy at this time of night, aren't they? The fish restaurant by the river, then? I love it, but you have to book. And it isn't cheap. Omar! You said you didn't mind! I don't! I just don't want curry, or burgers, or anything expensive. So you do mind. Well, a little bit. Sorry, Emma. What do you feel like? Honestly? Something hot, something quick, and a chair. I've been on my feet all day. Noodles on Green Street? Again? We were there on Monday. And on Wednesday. And was it good? It was really good. Both times. And it's two minutes away. Why do we have this conversation every time? I've no idea. Come on, they've probably kept our table.",
      "turns": [
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Right, I'm starving. Where shall we eat?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I don't mind. You choose."
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Okay. How about that new Indian place?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Oh, I had curry last night, actually."
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Fine. Burgers?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "They're a bit heavy at this time of night, aren't they?"
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "The fish restaurant by the river, then?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I love it, but you have to book. And it isn't cheap."
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Omar! You said you didn't mind!"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I don't! I just don't want curry, or burgers, or anything expensive."
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "So you do mind."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Well, a little bit. Sorry, Emma. What do you feel like?"
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Honestly? Something hot, something quick, and a chair. I've been on my feet all day."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Noodles on Green Street?"
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Again? We were there on Monday. And on Wednesday."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "And was it good?"
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "It was really good. Both times."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "And it's two minutes away."
        },
        {
          "speaker": "Emma",
          "voice": "f",
          "text": "Why do we have this conversation every time?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I've no idea. Come on, they've probably kept our table."
        }
      ],
      "ipa": "where shall we eat → /ˌweə ʃəl wi‿ˈiːt/ · I don't mind → /aɪ ˌdəʊn ˈmaɪnd/ · you have to book → /jə ˌhæf tə ˈbʊk/ · what do you feel like → /ˌwɒdʒə ˈfiːl laɪk/ · been on my feet all day → /bɪn‿ɒn maɪ ˌfiːt‿ɔːl ˈdeɪ/ · kept our table → /ˌkept‿ɑː ˈteɪ.bəl/",
      "traps": "'I don't mind' means any choice is okay. When Emma says 'So you do mind', 'do' is strong, because she means the opposite is true. ('I don't mind' nghĩa là sao cũng được. Khi Emma nhấn mạnh 'do' trong 'you do mind', ý cô ấy là: rõ ràng cậu có ý kiến mà!)",
      "clozeGaps": [
        "starving",
        "choose",
        "heavy",
        "river",
        "cheap",
        "expensive",
        "feet",
        "noodles",
        "conversation",
        "table"
      ],
      "questions": [
        {
          "q": "Why does Emma get a bit annoyed?",
          "options": [
            "Omar chooses an expensive place.",
            "Omar says no to all her ideas.",
            "Omar forgot to book a table."
          ],
          "answer": 1,
          "why": "He says he doesn't mind, but then he doesn't want any of the places she suggests.",
          "whyVi": "Omar bảo ăn gì cũng được, nhưng Emma gợi ý chỗ nào anh ấy cũng có lý do để từ chối."
        },
        {
          "q": "What kind of place does Emma want tonight?",
          "options": [
            "Somewhere quick where she can sit",
            "Somewhere new with good curry",
            "Somewhere quiet by the river"
          ],
          "answer": 0,
          "why": "She has been on her feet all day, so she wants hot, quick food and a chair.",
          "whyVi": "Emma đứng cả ngày rồi, nên chỉ cần món gì nóng, nhanh và một chỗ để ngồi."
        },
        {
          "q": "Where will they probably eat?",
          "options": [
            "At the new Indian restaurant",
            "At the fish restaurant",
            "At the noodle place"
          ],
          "answer": 2,
          "why": "They both like it, it is near, and Omar thinks their table is waiting.",
          "whyVi": "Cả hai đều thích quán mì, quán lại gần, và Omar còn đoán quán đã giữ bàn cho họ."
        },
        {
          "q": "What does Emma mean by her last question?",
          "options": [
            "She wants to go home and cook.",
            "They always end up talking like this.",
            "She doesn't want noodles again."
          ],
          "answer": 1,
          "why": "She says every time, so they often have the same long talk about food.",
          "whyVi": "Emma nói every time, nghĩa là lần nào hai người cũng bàn tới bàn lui y như vậy."
        }
      ]
    },
    {
      "id": "listen-b1-conv-8",
      "cefrLevel": "B1",
      "title": "A Problem with the Booking",
      "audioText": "Good evening. Checking in? Yes, please. I've got a room for two nights. It's under Carter, Nina Carter. Let me see. That's strange. I can't find a Carter for tonight. Really? I've got the email here, look. The twelfth to the fourteenth. Ah, yes. The twelfth of June. That's right. Oh. Oh no. It's still May, isn't it? I'm afraid so. You're a month early. I can't believe it. I've just spent six hours on a train! Have you got anything for tonight? Anything at all? Well, there's a big wedding this weekend, so we're almost full. Hang on. I do have one room left, but it's a family room. It's got five beds. Five? But it's only me! That's fine. I'll change the dates, and you can have it for the same price. Are you serious? Thank you! You've saved my weekend. No problem. Breakfast's from seven. And please, try all the beds.",
      "turns": [
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "Good evening. Checking in?"
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "Yes, please. I've got a room for two nights. It's under Carter, Nina Carter."
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "Let me see. That's strange. I can't find a Carter for tonight."
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "Really? I've got the email here, look. The twelfth to the fourteenth."
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "Ah, yes. The twelfth of June."
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "That's right. Oh. Oh no. It's still May, isn't it?"
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "I'm afraid so. You're a month early."
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "I can't believe it. I've just spent six hours on a train! Have you got anything for tonight? Anything at all?"
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "Well, there's a big wedding this weekend, so we're almost full. Hang on. I do have one room left, but it's a family room. It's got five beds."
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "Five? But it's only me!"
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "That's fine. I'll change the dates, and you can have it for the same price."
        },
        {
          "speaker": "Nina",
          "voice": "f",
          "text": "Are you serious? Thank you! You've saved my weekend."
        },
        {
          "speaker": "Adam",
          "voice": "m",
          "text": "No problem. Breakfast's from seven. And please, try all the beds."
        }
      ],
      "ipa": "let me see → /ˌlemi ˈsiː/ · the twelfth of June → /ðə ˌtwelfθ‿əv ˈdʒuːn/ · I'm afraid so → /aɪm‿əˈfreɪd səʊ/ · just spent six hours → /ˌdʒʌs ˌspent ˌsɪks‿ˈaʊəz/ · anything at all → /ˌen.i.θɪŋ‿ə ˈtɔːl/ · for the same price → /fə ðə ˌseɪm ˈpraɪs/",
      "traps": "A date has two parts, the day and the month, so listen for both. 'At all' sounds like one word, /əˈtɔːl/. (Ngày tháng có hai phần, bạn nhớ nghe cả ngày lẫn tháng. At all đọc liền thành /əˈtɔːl/, nghe như một từ.)",
      "clozeGaps": [
        "nights",
        "strange",
        "fourteenth",
        "early",
        "train",
        "wedding",
        "family",
        "price",
        "seven"
      ],
      "questions": [
        {
          "q": "Why can't the receptionist find the booking at first?",
          "options": [
            "It's for a different month.",
            "It's under a different name.",
            "It's for a different hotel."
          ],
          "answer": 0,
          "why": "Nina booked a room for June, but it is still May.",
          "whyVi": "Nina đặt phòng cho tháng Sáu, nhưng bây giờ mới là tháng Năm."
        },
        {
          "q": "Why is the hotel almost full?",
          "options": [
            "Five families are staying there.",
            "The trains have stopped.",
            "There is a wedding."
          ],
          "answer": 2,
          "why": "He says there is a big wedding this weekend.",
          "whyVi": "Anh lễ tân nói cuối tuần này có một đám cưới lớn."
        },
        {
          "q": "What does the receptionist offer Nina?",
          "options": [
            "A small room for less money",
            "A big room for the same price",
            "A free room next month"
          ],
          "answer": 1,
          "why": "It is a family room with five beds, but she doesn't pay any extra.",
          "whyVi": "Đó là phòng gia đình có năm giường, nhưng Nina không phải trả thêm tiền."
        },
        {
          "q": "How does Nina feel at the end?",
          "options": [
            "Angry about the mistake",
            "Worried about the price",
            "Relieved and thankful"
          ],
          "answer": 2,
          "why": "She thanks him and says he has saved her weekend.",
          "whyVi": "Nina cảm ơn và nói anh ấy đã cứu cả dịp cuối tuần của cô."
        }
      ]
    },
    {
      "id": "listen-b1-conv-9",
      "cefrLevel": "B1",
      "title": "Telling a Friend Bad News",
      "audioText": "Hello, I'm home! Thanks so much for looking after the flat. Hey, welcome back! Good trip? Lovely. Is everything all right? You look a bit worried. Well, there's something I have to tell you. You know the big plant in the living room? The one my grandmother gave me? Yes. I'm so sorry, Yuki. It died. I think I gave it too much water. Oh. That's really sad. I've had it for six years. I know. I feel terrible. I'll get you a new one, I promise. No, don't be silly. I should have left you a note. It's not your fault. Thank you. But it's not all bad news! The one in the bathroom looks amazing. The one by the mirror? Yes! I watered it every single day, and it's still so green. Sam. That one's plastic. It's what? Plastic. I got it at the supermarket. So I've spent two weeks watering a piece of plastic. And you did a wonderful job. Please don't tell anyone.",
      "turns": [
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Hello, I'm home! Thanks so much for looking after the flat."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Hey, welcome back! Good trip?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Lovely. Is everything all right? You look a bit worried."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Well, there's something I have to tell you. You know the big plant in the living room?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "The one my grandmother gave me?"
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Yes. I'm so sorry, Yuki. It died. I think I gave it too much water."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Oh. That's really sad. I've had it for six years."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "I know. I feel terrible. I'll get you a new one, I promise."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "No, don't be silly. I should have left you a note. It's not your fault."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Thank you. But it's not all bad news! The one in the bathroom looks amazing."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "The one by the mirror?"
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Yes! I watered it every single day, and it's still so green."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Sam. That one's plastic."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "It's what?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Plastic. I got it at the supermarket."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "So I've spent two weeks watering a piece of plastic."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "And you did a wonderful job."
        },
        {
          "speaker": "Sam",
          "voice": "m",
          "text": "Please don't tell anyone."
        }
      ],
      "ipa": "looking after the flat → /ˌlʊk.ɪŋ‿ˌɑːf.tə ðə ˈflæt/ · I have to tell you → /aɪ ˌhæf tə ˈtel jə/ · I've had it for six years → /aɪv ˌhæd‿ɪt fə ˌsɪks ˈjɪəz/ · should have left you a note → /ʃʊd‿əv ˌleftʃu‿ə ˈnəʊt/ · a piece of plastic → /ə ˌpiːs‿ə ˈplæs.tɪk/ · don't tell anyone → /ˌdəʊn ˌtel‿ˈen.i.wʌn/",
      "traps": "People often start bad news slowly: 'Well, there's something I have to tell you.' 'Should have' is short here, /ʃʊdəv/. (Người ta hay mở đầu tin xấu một cách nhẹ nhàng: Well, there's something I have to tell you. Should have đọc ngắn thành /ʃʊdəv/.)",
      "clozeGaps": [
        "worried",
        "grandmother",
        "water",
        "promise",
        "note",
        "mirror",
        "green",
        "supermarket",
        "wonderful"
      ],
      "questions": [
        {
          "q": "What is Sam's bad news?",
          "options": [
            "Yuki's big plant has died.",
            "Yuki's grandmother is ill.",
            "The bathroom mirror is broken."
          ],
          "answer": 0,
          "why": "The plant from her grandmother got too much water and died.",
          "whyVi": "Cái cây lớn bà tặng Yuki bị tưới quá nhiều nước nên chết rồi."
        },
        {
          "q": "How does Yuki react to the bad news?",
          "options": [
            "She is angry and wants a new plant.",
            "She is sad, but she doesn't blame Sam.",
            "She laughs and says it was an old plant."
          ],
          "answer": 1,
          "why": "She says it's really sad, but she tells him it's not his fault.",
          "whyVi": "Yuki nói buồn thật, nhưng vẫn bảo Sam đó không phải lỗi của anh ấy."
        },
        {
          "q": "What is different about the plant in the bathroom?",
          "options": [
            "It needs water every day.",
            "It was a present from Sam.",
            "It isn't a real plant."
          ],
          "answer": 2,
          "why": "It is made of plastic, so it never needed any water.",
          "whyVi": "Cây đó bằng nhựa, nên chẳng cần tưới bao giờ."
        },
        {
          "q": "Why does Sam ask Yuki not to tell anyone?",
          "options": [
            "He feels a bit silly.",
            "He wants it to be a surprise.",
            "He is still angry with her."
          ],
          "answer": 0,
          "why": "He watered a plastic plant every day for two weeks.",
          "whyVi": "Sam chăm chỉ tưới một cái cây nhựa suốt hai tuần, nên thấy hơi ngượng."
        }
      ]
    },
    {
      "id": "listen-b1-conv-10",
      "cefrLevel": "B1",
      "title": "First Day at Work",
      "audioText": "Excuse me, do you know how this coffee machine works? Sort of. You press the green button, and then you hope. Okay. Oh. That's just hot water. Yeah, I got that too. Are you new here? Is it that obvious? It's my first day. I've got lost twice, and I can't remember anyone's name. Don't worry. Nobody remembers names on the first day. That's nice of you to say. You look so relaxed. How long have you worked here? Let me think. What time is it? Nearly eleven. Then about two hours. What? It's your first day too? Yeah. I only came in here because I can't find my desk. And I thought you were the manager! Me? It must be the shirt. My mum chose it. Well, it works! I'm in the sales team, by the way. I'm Priya. Hi Priya, I'm Minh. I'm in sales too! Do you know where we sit? No idea. Come on, let's get lost together.",
      "turns": [
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Excuse me, do you know how this coffee machine works?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Sort of. You press the green button, and then you hope."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Okay. Oh. That's just hot water."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Yeah, I got that too. Are you new here?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Is it that obvious? It's my first day. I've got lost twice, and I can't remember anyone's name."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Don't worry. Nobody remembers names on the first day."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "That's nice of you to say. You look so relaxed. How long have you worked here?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Let me think. What time is it?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Nearly eleven."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Then about two hours."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "What? It's your first day too?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Yeah. I only came in here because I can't find my desk."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "And I thought you were the manager!"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Me? It must be the shirt. My mum chose it."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Well, it works! I'm in the sales team, by the way. I'm Priya."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Hi Priya, I'm Minh. I'm in sales too! Do you know where we sit?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "No idea. Come on, let's get lost together."
        }
      ],
      "ipa": "do you know how → /dʒə ˌnəʊ haʊ/ · first day → /ˌfɜːs ˈdeɪ/ · how long have you worked here → /haʊ ˌlɒŋ‿əv jə ˈwɜːkt hɪər/ · what time is it → /ˌwɒt ˌtaɪm‿ˈɪz‿ɪt/ · it must be the shirt → /ɪt ˌmʌs bi ðə ˈʃɜːt/ · let's get lost together → /lets ˌɡet ˌlɒs təˈɡeð.ər/",
      "traps": "'Have' almost disappears in 'how long have you'. And why does Minh ask for the time before he answers? (Have gần như biến mất trong how long have you, chỉ còn /əv/. Bạn thử nghĩ xem vì sao Minh lại hỏi giờ trước khi trả lời nhé.)",
      "clozeGaps": [
        "machine",
        "button",
        "obvious",
        "twice",
        "relaxed",
        "eleven",
        "desk",
        "shirt",
        "together"
      ],
      "questions": [
        {
          "q": "Why does Priya start talking to Minh?",
          "options": [
            "She can't find her desk.",
            "She has forgotten his name.",
            "She needs help with a machine."
          ],
          "answer": 2,
          "why": "She asks him how the coffee machine works.",
          "whyVi": "Priya hỏi Minh cách dùng máy pha cà phê."
        },
        {
          "q": "How long has Minh worked there?",
          "options": [
            "Only since this morning",
            "For about two years",
            "For nearly eleven months"
          ],
          "answer": 0,
          "why": "It's nearly eleven, and he started about two hours ago.",
          "whyVi": "Gần mười một giờ mà Minh mới làm được khoảng hai tiếng, tức là mới vào sáng nay."
        },
        {
          "q": "Why did Minh come into this room?",
          "options": [
            "He wanted some hot water.",
            "He couldn't find his desk.",
            "He was looking for the manager."
          ],
          "answer": 1,
          "why": "He says he only came in because he can't find his desk.",
          "whyVi": "Minh nói anh ấy vào đây chỉ vì không tìm thấy bàn làm việc của mình."
        },
        {
          "q": "How does Priya probably feel at the end?",
          "options": [
            "Embarrassed, because he is her boss",
            "Angry, because he told her a lie",
            "Happier, because they are both new"
          ],
          "answer": 2,
          "why": "She was having a hard first day, but now she isn't alone.",
          "whyVi": "Ngày đầu của Priya khá vất vả, nhưng giờ cô ấy có người cùng cảnh ngộ rồi."
        }
      ]
    },
    {
      "id": "listen-b1-talk-1",
      "cefrLevel": "B1",
      "title": "How I Learned to Cook",
      "audioText": "When I moved away to study, I couldn't cook. I mean, I couldn't even boil an egg. I lived on instant noodles for a month, and then I started dreaming about my mum's fish soup. So I called her. I said, Mum, how do you make it? And she said, oh, it's easy. You cook the fish, and you add some fish sauce. How much? Enough. Okay, and how long do I cook it? Until it's ready. And that was it. That was the recipe! My first soup was terrible. It was so salty that my flatmate drank a whole bottle of water. But I didn't give up. I made it every Sunday, and it slowly got better. Then Tet came, and I went home and cooked it for the whole family. Mum tasted it, and for a moment she didn't say anything. I was so nervous! Then she looked at me and said, this is good. How much fish sauce did you use? And I smiled and said, enough.",
      "turns": [
        {
          "speaker": "Huy",
          "voice": "m",
          "text": "When I moved away to study, I couldn't cook. I mean, I couldn't even boil an egg. I lived on instant noodles for a month, and then I started dreaming about my mum's fish soup."
        },
        {
          "speaker": "Huy",
          "voice": "m",
          "text": "So I called her. I said, Mum, how do you make it? And she said, oh, it's easy. You cook the fish, and you add some fish sauce. How much? Enough. Okay, and how long do I cook it? Until it's ready. And that was it. That was the recipe!"
        },
        {
          "speaker": "Huy",
          "voice": "m",
          "text": "My first soup was terrible. It was so salty that my flatmate drank a whole bottle of water. But I didn't give up. I made it every Sunday, and it slowly got better."
        },
        {
          "speaker": "Huy",
          "voice": "m",
          "text": "Then Tet came, and I went home and cooked it for the whole family. Mum tasted it, and for a moment she didn't say anything. I was so nervous! Then she looked at me and said, this is good. How much fish sauce did you use?"
        },
        {
          "speaker": "Huy",
          "voice": "m",
          "text": "And I smiled and said, enough."
        }
      ],
      "ipa": "boil an egg → /ˌbɔɪl‿ən‿ˈeɡ/ · lived on instant noodles → /ˌlɪvd‿ɒn‿ˌɪn.stən ˈnuː.dəlz/ · how long do I cook it → /haʊ ˌlɒŋ du‿aɪ ˈkʊk‿ɪt/ · didn't give up → /ˌdɪd.ən ˌɡɪv‿ˈʌp/ · for the whole family → /fə ðə ˌhəʊl ˈfæm.əl.i/ · did you use → /dɪdʒə ˈjuːz/",
      "traps": "In a story, speakers often leave out 'he said' and 'she said', so you have to work out who is talking. (Khi kể chuyện, người nói hay bỏ luôn he said, she said. Bạn phải tự đoán ai đang nói: How much? là con hỏi, Enough là mẹ trả lời.)",
      "clozeGaps": [
        "egg",
        "noodles",
        "easy",
        "until",
        "recipe",
        "salty",
        "Sunday",
        "tasted",
        "nervous"
      ],
      "questions": [
        {
          "q": "Why did he call his mum?",
          "options": [
            "He wanted the recipe for her soup.",
            "He needed some money for food.",
            "He was coming home for Tet."
          ],
          "answer": 0,
          "why": "He was dreaming about her fish soup, so he asked her how to make it.",
          "whyVi": "Ăn mì gói cả tháng, anh ấy thèm món canh cá của mẹ nên gọi hỏi cách nấu."
        },
        {
          "q": "What was the problem with his mum's recipe?",
          "options": [
            "It took too long to cook.",
            "It wasn't very exact.",
            "It needed too many things."
          ],
          "answer": 1,
          "why": "She only said enough and until it's ready. She gave no numbers.",
          "whyVi": "Mẹ chỉ nói cho vừa đủ và nấu đến khi chín, không có con số nào cả."
        },
        {
          "q": "What do we know about his first soup?",
          "options": [
            "His flatmate loved it.",
            "It had no fish sauce in it.",
            "It was much too salty."
          ],
          "answer": 2,
          "why": "His flatmate had to drink a whole bottle of water after it.",
          "whyVi": "Canh mặn đến mức bạn cùng nhà phải uống hết cả chai nước."
        },
        {
          "q": "Why does he say enough at the end?",
          "options": [
            "He doesn't want to cook any more.",
            "It's the answer she once gave him.",
            "He thinks the soup is still too salty."
          ],
          "answer": 1,
          "why": "On the phone, she said enough when he asked about the fish sauce. Now it's his turn.",
          "whyVi": "Hồi trước anh ấy hỏi cho bao nhiêu nước mắm, mẹ cũng chỉ đáp là vừa đủ. Giờ anh ấy trả lời lại y như vậy."
        }
      ]
    },
    {
      "id": "listen-b1-talk-2",
      "cefrLevel": "B1",
      "title": "Local Radio: Traffic and Weather",
      "audioText": "Good morning! It's ten to eight, and this is Lucy with your traffic and weather. The roads first. The traffic lights outside the hospital aren't working, so allow an extra fifteen minutes if you're going that way. And on Park Road, nothing is moving at all. The reason? Ducks. Yes, really. A mother duck and her nine babies are walking down the middle of the road, and they're not in a hurry. The police are with them, and they're asking drivers to use Bridge Street instead. Now, the weather. It's lovely and sunny at the moment, but take an umbrella. We're expecting heavy rain from about three this afternoon, and it'll be windy too. Tomorrow should be dry, but a bit cooler. Oh, hang on, I've just got a message. The ducks have reached the lake! All ten of them are safe, and Park Road is open again. Well, that's made my morning. Have a good day, and drive carefully!",
      "turns": [
        {
          "speaker": "Lucy",
          "voice": "f",
          "text": "Good morning! It's ten to eight, and this is Lucy with your traffic and weather."
        },
        {
          "speaker": "Lucy",
          "voice": "f",
          "text": "The roads first. The traffic lights outside the hospital aren't working, so allow an extra fifteen minutes if you're going that way."
        },
        {
          "speaker": "Lucy",
          "voice": "f",
          "text": "And on Park Road, nothing is moving at all. The reason? Ducks. Yes, really. A mother duck and her nine babies are walking down the middle of the road, and they're not in a hurry. The police are with them, and they're asking drivers to use Bridge Street instead."
        },
        {
          "speaker": "Lucy",
          "voice": "f",
          "text": "Now, the weather. It's lovely and sunny at the moment, but take an umbrella. We're expecting heavy rain from about three this afternoon, and it'll be windy too. Tomorrow should be dry, but a bit cooler."
        },
        {
          "speaker": "Lucy",
          "voice": "f",
          "text": "Oh, hang on, I've just got a message. The ducks have reached the lake! All ten of them are safe, and Park Road is open again. Well, that's made my morning. Have a good day, and drive carefully!"
        }
      ],
      "ipa": "ten to eight → /ˌten tu‿ˈeɪt/ · an extra fifteen minutes → /ən‿ˌek.strə ˌfɪf.tiːn ˈmɪn.ɪts/ · the middle of the road → /ðə ˌmɪd.əl‿əv ðə ˈrəʊd/ · it'll be windy → /ˌɪt.əl bi ˈwɪn.di/ · I've just got a message → /aɪv ˌdʒʌs ˌɡɒt‿ə ˈmes.ɪdʒ/ · all ten of them → /ˌɔːl ˈten‿əv ðəm/",
      "traps": "News can change while you listen. Words like 'but', 'instead' and 'again' tell you that something is different now. (Tin tức có thể thay đổi ngay khi bạn đang nghe. Những từ như but, instead, again báo hiệu có điều gì đó đã khác.)",
      "clozeGaps": [
        "eight",
        "hospital",
        "fifteen",
        "hurry",
        "instead",
        "heavy",
        "dry",
        "lake",
        "safe"
      ],
      "questions": [
        {
          "q": "Why was nothing moving on Park Road?",
          "options": [
            "The traffic lights were broken.",
            "There were birds on the road.",
            "The police stopped a driver."
          ],
          "answer": 1,
          "why": "A mother duck and her nine babies were walking down the road.",
          "whyVi": "Vịt mẹ và chín vịt con đang đi ngay giữa đường."
        },
        {
          "q": "What will the weather be like this afternoon?",
          "options": [
            "Sunny and dry",
            "Dry but cool",
            "Wet and windy"
          ],
          "answer": 2,
          "why": "Heavy rain is coming from about three, and it'll be windy too.",
          "whyVi": "Từ khoảng ba giờ chiều trời sẽ mưa to và có gió."
        },
        {
          "q": "What should drivers know about Park Road now?",
          "options": [
            "They can use it again.",
            "It's closed until three.",
            "They should use Bridge Street."
          ],
          "answer": 0,
          "why": "At the end, Lucy says that Park Road is open again.",
          "whyVi": "Cuối bản tin, Lucy báo đường Park Road đã thông trở lại."
        },
        {
          "q": "How does Lucy feel when she reads the message?",
          "options": [
            "Pleased that the ducks are safe",
            "Worried about the heavy rain",
            "Annoyed about the slow traffic"
          ],
          "answer": 0,
          "why": "She says it has made her morning, so it has made her happy.",
          "whyVi": "Lucy nói tin đó làm cô ấy vui cả buổi sáng."
        }
      ]
    },
    {
      "id": "listen-b2-conv-7",
      "cefrLevel": "B2",
      "title": "Whose Turn Is It?",
      "audioText": "You've gone very quiet. Is this about the bathroom? No, it's not about the bathroom. Well, all right, it is a bit. I said I'd clean it. I just haven't got round to it yet. I know. You said that on Sunday. So why didn't you remind me? I really don't mind helping. Just tell me what needs doing and I'll do it. But that's exactly what I'm tired of. I have to notice that the bin's full, and remember that we've run out of soap, and then find a nice way to ask you. Asking is a job too, you know. Oh. I'd never thought of it like that. I honestly believed I was easy to live with. You are, mostly. You cook far more than I do. I just feel like the manager of this flat, and I never applied for the job. Okay. So what if we stop taking turns? The bathroom's mine, completely. I notice when it's dirty, I buy the stuff, I clean it. You never have to think about it again. And what do I get? The kitchen floor and the rubbish. But there's one condition. You're not allowed to check up on me. Not even if there's hair all over the sink? Especially not then. If you keep checking, it's still your job, isn't it? That's annoyingly sensible. All right, let's try it for a month. Great. I'll make a start right now. Oh, Minh? Yes? Where do we keep the sponges?",
      "turns": [
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "You've gone very quiet. Is this about the bathroom?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "No, it's not about the bathroom. Well, all right, it is a bit."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "I said I'd clean it. I just haven't got round to it yet."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "I know. You said that on Sunday."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "So why didn't you remind me? I really don't mind helping. Just tell me what needs doing and I'll do it."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "But that's exactly what I'm tired of. I have to notice that the bin's full, and remember that we've run out of soap, and then find a nice way to ask you. Asking is a job too, you know."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Oh. I'd never thought of it like that. I honestly believed I was easy to live with."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "You are, mostly. You cook far more than I do. I just feel like the manager of this flat, and I never applied for the job."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Okay. So what if we stop taking turns? The bathroom's mine, completely. I notice when it's dirty, I buy the stuff, I clean it. You never have to think about it again."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "And what do I get?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "The kitchen floor and the rubbish. But there's one condition. You're not allowed to check up on me."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Not even if there's hair all over the sink?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Especially not then. If you keep checking, it's still your job, isn't it?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "That's annoyingly sensible. All right, let's try it for a month."
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Great. I'll make a start right now. Oh, Minh?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Yes?"
        },
        {
          "speaker": "Trang",
          "voice": "f",
          "text": "Where do we keep the sponges?"
        }
      ],
      "ipa": "got round to it → /ɡɒt ˈraʊn tu‿ɪt/ · what needs doing → /ˌwɒt niːdz ˈduː.ɪŋ/ · run out of soap → /ˌrʌn‿aʊt‿əv ˈsəʊp/ · check up on me → /ˌtʃek‿ˈʌp‿ɒn mi/ · all over the sink → /ˌɔːl‿ˌəʊ.və ðə ˈsɪŋk/",
      "traps": "Minh first says it is not about the bathroom, then slowly gives the real reason. Listen for what comes after 'well', 'but' and 'just'. (Người nói thường mở đầu nhẹ nhàng, còn ý thật nằm sau các từ 'well', 'but', 'just'.)",
      "clozeGaps": [
        "quiet",
        "remind",
        "soap",
        "honestly",
        "applied",
        "completely",
        "condition",
        "allowed",
        "sensible",
        "sponges"
      ],
      "questions": [
        {
          "q": "What is Minh most tired of?",
          "options": [
            "Cleaning the bathroom every Sunday",
            "Noticing jobs and having to ask",
            "Cooking dinner far more often than Trang"
          ],
          "answer": 1,
          "why": "He has to notice things, remember them and then ask. He says asking is a job too.",
          "whyVi": "Minh luôn phải để ý, phải nhớ rồi lại phải nhờ. Với anh, đi nhờ cũng là một việc."
        },
        {
          "q": "How does Trang react to Minh's explanation?",
          "options": [
            "She is surprised, but she sees his point.",
            "She is annoyed, because she cooks a lot.",
            "She is sorry, and promises to remind him."
          ],
          "answer": 0,
          "why": "She says she had never thought of it like that, and then she offers a new plan.",
          "whyVi": "Trang nói cô chưa bao giờ nghĩ như vậy, rồi đưa ra cách chia việc mới."
        },
        {
          "q": "What do they decide to do?",
          "options": [
            "Take turns with the bathroom for a month",
            "Tell each other what needs doing",
            "Each take full charge of certain jobs"
          ],
          "answer": 2,
          "why": "The bathroom is completely Trang's. Minh gets the kitchen floor and the rubbish.",
          "whyVi": "Trang lo hẳn phòng tắm, còn Minh lo sàn bếp và đổ rác."
        },
        {
          "q": "Why is Trang's last question funny?",
          "options": [
            "She has already forgotten which job is hers.",
            "She still needs Minh to know where things are.",
            "She wants Minh to go out and buy more soap."
          ],
          "answer": 1,
          "why": "She has just said he will never have to think about the bathroom again, and at once she asks him for help.",
          "whyVi": "Cô vừa hứa Minh sẽ không phải bận tâm về phòng tắm nữa, vậy mà lại hỏi anh ngay."
        }
      ]
    },
    {
      "id": "listen-b2-conv-8",
      "cefrLevel": "B2",
      "title": "Asking for More Money",
      "audioText": "Thanks for finding the time, Grace. I'm a bit nervous, so I'll just say it. I'd like to talk about my salary. I did wonder. When somebody asks for a quick chat, it's never about the weather. Go on. Well, when Anna left in March, I took over her clients. It was supposed to be for a few weeks. It was, and now it's October. Yes, I know. I've also trained both of the new people. I'm not complaining. I've actually enjoyed it. But it isn't the job I was hired to do, and my pay hasn't changed. No, that's fair. Did you have a figure in mind? I was thinking of something around ten per cent. Okay. I'll be straight with you. I can't say yes today, and it isn't because I disagree. The budget's fixed until January, and anything over five per cent has to go to the director. I see. So is that a no, or a not yet? It's a not yet. Could you do something for me? Write me half a page that I can show her. Don't tell her how hard you work, because everybody says that. Tell her what you've taken on, and what would happen to those clients if you stopped. I can do that. And if she does agree, could we have it in writing? You're better at this than you think. Yes, of course. Just get that page to me by Thursday, because I'm meeting her on Friday morning. You'll have it tomorrow.",
      "turns": [
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Thanks for finding the time, Grace. I'm a bit nervous, so I'll just say it. I'd like to talk about my salary."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "I did wonder. When somebody asks for a quick chat, it's never about the weather. Go on."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "Well, when Anna left in March, I took over her clients. It was supposed to be for a few weeks."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "It was, and now it's October. Yes, I know."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I've also trained both of the new people. I'm not complaining. I've actually enjoyed it. But it isn't the job I was hired to do, and my pay hasn't changed."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "No, that's fair. Did you have a figure in mind?"
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I was thinking of something around ten per cent."
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "Okay. I'll be straight with you. I can't say yes today, and it isn't because I disagree. The budget's fixed until January, and anything over five per cent has to go to the director."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I see. So is that a no, or a not yet?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "It's a not yet. Could you do something for me? Write me half a page that I can show her. Don't tell her how hard you work, because everybody says that. Tell her what you've taken on, and what would happen to those clients if you stopped."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "I can do that. And if she does agree, could we have it in writing?"
        },
        {
          "speaker": "Grace",
          "voice": "f",
          "text": "You're better at this than you think. Yes, of course. Just get that page to me by Thursday, because I'm meeting her on Friday morning."
        },
        {
          "speaker": "Nam",
          "voice": "m",
          "text": "You'll have it tomorrow."
        }
      ],
      "ipa": "took over her clients → /ˌtʊk‿ˌəʊ.vər‿ə ˈklaɪ.ənts/ · supposed to be → /səˈpəʊs tə bi/ · Did you have a figure in mind → /dɪdʒə ˌhæv‿ə ˌfɪɡ.ər‿ɪn ˈmaɪnd/ · has to go → /ˌhæs tə ˈɡəʊ/ · half a page → /ˌhɑːf‿ə ˈpeɪdʒ/",
      "traps": "Grace says 'I can't say yes today', but that is not a refusal. Listen for the reason she gives and for what she asks Nam to do. (Không đồng ý ngay chưa phải là từ chối: hãy nghe lý do và việc Grace nhờ Nam làm tiếp.)",
      "clozeGaps": [
        "nervous",
        "weather",
        "supposed",
        "trained",
        "figure",
        "straight",
        "disagree",
        "director",
        "half",
        "writing"
      ],
      "questions": [
        {
          "q": "Why does Nam think he should earn more?",
          "options": [
            "He is doing more than he was hired to do.",
            "He does not enjoy training the new people at all.",
            "He has fewer clients than Anna had."
          ],
          "answer": 0,
          "why": "He took over Anna's clients and trained two people, but his pay is the same.",
          "whyVi": "Nam nhận thêm khách hàng của Anna và đào tạo hai người mới, nhưng lương vẫn như cũ."
        },
        {
          "q": "Why can't Grace agree today?",
          "options": [
            "She thinks ten per cent is far too much for him to ask for.",
            "She promised the money to the new people.",
            "The budget is fixed and it isn't only her decision."
          ],
          "answer": 2,
          "why": "Nothing can change before January, and the director has to approve more than five per cent.",
          "whyVi": "Ngân sách đã chốt đến tháng Một, và mức tăng trên năm phần trăm phải do giám đốc duyệt."
        },
        {
          "q": "What should Nam write about?",
          "options": [
            "How hard he works from Monday to Friday",
            "The extra work he has taken on",
            "What he thinks of his clients"
          ],
          "answer": 1,
          "why": "Grace tells him not to say how hard he works, but to show what he has taken on.",
          "whyVi": "Grace dặn anh đừng kể mình chăm thế nào, mà hãy nêu những việc anh đã nhận thêm."
        },
        {
          "q": "How does Grace seem to feel about Nam's request?",
          "options": [
            "She thinks he has a good case.",
            "She wishes he had asked in March.",
            "She is nervous about helping him."
          ],
          "answer": 0,
          "why": "She says that's fair, that she does not disagree, and she offers to speak to the director.",
          "whyVi": "Grace nói yêu cầu đó hợp lý, cô không phản đối và sẽ nói chuyện với giám đốc."
        }
      ]
    },
    {
      "id": "listen-b2-conv-9",
      "cefrLevel": "B2",
      "title": "Was It Any Good?",
      "audioText": "So you finally saw it. Was it any good? Yes. I think so. I'm just not sure I enjoyed it. What does that mean? Well, it's about an old man who's closing his restaurant, and for the first hour basically nothing happens. He washes up. He counts plates. The woman next to me was looking at her phone. Wow, you're really selling it to me. No, wait. Then his daughter turns up, and you suddenly realise how much you've already been told. All those boring little scenes actually mean something. I wanted to go back and watch the beginning again. Okay, now I'm interested. What about the acting? He's wonderful, and he hardly says a word. She's good too, but she makes this long speech near the end and I just didn't believe it. It sounded written, if you know what I mean. So how does it end? I'm not telling you that! All I'll say is that I missed my bus home, because I just sat there until the lights came on. That's either the best review I've ever heard or the worst. Go and see it. Just don't go when you're tired, and don't take your brother. He'll want to know when the car chase starts. That's true, he will. Are you doing anything on Thursday? I mean, if you want to watch the beginning again. You know what? I do, actually. But you're buying the popcorn.",
      "turns": [
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "So you finally saw it. Was it any good?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Yes. I think so. I'm just not sure I enjoyed it."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "What does that mean?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Well, it's about an old man who's closing his restaurant, and for the first hour basically nothing happens. He washes up. He counts plates. The woman next to me was looking at her phone."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Wow, you're really selling it to me."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "No, wait. Then his daughter turns up, and you suddenly realise how much you've already been told. All those boring little scenes actually mean something. I wanted to go back and watch the beginning again."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Okay, now I'm interested. What about the acting?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "He's wonderful, and he hardly says a word. She's good too, but she makes this long speech near the end and I just didn't believe it. It sounded written, if you know what I mean."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "So how does it end?"
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "I'm not telling you that! All I'll say is that I missed my bus home, because I just sat there until the lights came on."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "That's either the best review I've ever heard or the worst."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "Go and see it. Just don't go when you're tired, and don't take your brother. He'll want to know when the car chase starts."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "That's true, he will. Are you doing anything on Thursday? I mean, if you want to watch the beginning again."
        },
        {
          "speaker": "Yuki",
          "voice": "f",
          "text": "You know what? I do, actually. But you're buying the popcorn."
        }
      ],
      "ipa": "Was it any good → /wəz‿ɪt‿ˌen.i ˈɡʊd/ · next to me → /ˈneks tə mi/ · hardly says a word → /ˌhɑːd.li ˌsez‿ə ˈwɜːd/ · if you know what I mean → /ɪf jə ˌnəʊ wɒt‿aɪ ˈmiːn/ · until the lights came on → /ənˌtɪl ðə ˌlaɪts keɪm‿ˈɒn/",
      "traps": "Tom says 'you're really selling it to me', but he means the opposite. Yuki shows how she felt through a small fact: she missed her bus. (Tom đang nói đùa ngược ý; còn cảm xúc của Yuki nằm ở chi tiết cô lỡ chuyến xe buýt.)",
      "clozeGaps": [
        "enjoyed",
        "basically",
        "plates",
        "suddenly",
        "scenes",
        "acting",
        "speech",
        "lights",
        "review",
        "popcorn"
      ],
      "questions": [
        {
          "q": "What is Yuki's opinion of the film?",
          "options": [
            "It is boring from the beginning until the lights come on.",
            "It is fun if you like a car chase.",
            "It starts slowly, but it is worth seeing."
          ],
          "answer": 2,
          "why": "Nothing seems to happen for an hour, but later those scenes mean something. She tells Tom to go.",
          "whyVi": "Giờ đầu gần như không có gì, nhưng về sau những cảnh đó đều có ý nghĩa. Yuki khuyên Tom nên đi xem."
        },
        {
          "q": "What does Tom mean by 'you're really selling it to me'?",
          "options": [
            "The film doesn't sound very good so far.",
            "He would like to buy a ticket from Yuki.",
            "He has already decided to go and see it."
          ],
          "answer": 0,
          "why": "He is joking. Yuki has just said that nothing happens and that a woman was looking at her phone.",
          "whyVi": "Tom nói đùa ngược ý, vì Yuki vừa kể phim chẳng có gì và có người ngồi xem điện thoại."
        },
        {
          "q": "What did Yuki think was weak?",
          "options": [
            "The way the old man acts",
            "The daughter's long speech",
            "The boring little scenes in the first hour"
          ],
          "answer": 1,
          "why": "She didn't believe the speech near the end. It sounded written, not natural.",
          "whyVi": "Cô thấy đoạn thoại dài của người con gái gần cuối phim không thật, nghe như đọc kịch bản."
        },
        {
          "q": "What will probably happen on Thursday?",
          "options": [
            "Tom will take his brother to see a car chase.",
            "Yuki will be too tired to go out.",
            "Tom and Yuki will see the film together."
          ],
          "answer": 2,
          "why": "Tom suggests it, and Yuki says yes as long as he buys the popcorn.",
          "whyVi": "Tom gợi ý, và Yuki đồng ý với điều kiện anh mua bỏng ngô."
        }
      ]
    },
    {
      "id": "listen-b2-talk-1",
      "cefrLevel": "B2",
      "title": "Why We Put Things Off",
      "audioText": "Let me guess. There's something you should be doing right now, and you've put me on instead. That's fine. I do it too. On Monday I had to write one awkward email. Ten minutes, maximum. So I cleaned the oven. I don't even like cleaning the oven. Now, the usual explanation is that we're lazy, or hopeless at planning. But think about it. Cleaning an oven isn't lazy. It's hard work! I wasn't running away from work. I was running away from a feeling. And that's how a lot of psychologists see it too. What we're really avoiding is the feeling that comes with the task. Perhaps it's boring, or you're scared of getting it wrong, or you've got no idea where to begin. So you do something else, and for a little while you feel better. And because that felt good, you do the same thing next time. So what can you do about it? A nicer diary won't help much, I'm afraid. What works for me is to make the first step so small that it's almost silly. Don't write the email. Just open it and type the person's name. That's it. Nine times out of ten you'll carry on, because starting was the hard bit. Oh, and when you do put something off, go easy on yourself. If you feel guilty as well as scared, you've got two bad feelings to run away from, not one. Right, that's enough from me. Go and open that email. You know the one I mean.",
      "turns": [
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Let me guess. There's something you should be doing right now, and you've put me on instead. That's fine. I do it too."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "On Monday I had to write one awkward email. Ten minutes, maximum. So I cleaned the oven. I don't even like cleaning the oven."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Now, the usual explanation is that we're lazy, or hopeless at planning. But think about it. Cleaning an oven isn't lazy. It's hard work! I wasn't running away from work. I was running away from a feeling."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "And that's how a lot of psychologists see it too. What we're really avoiding is the feeling that comes with the task. Perhaps it's boring, or you're scared of getting it wrong, or you've got no idea where to begin. So you do something else, and for a little while you feel better. And because that felt good, you do the same thing next time."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "So what can you do about it? A nicer diary won't help much, I'm afraid. What works for me is to make the first step so small that it's almost silly. Don't write the email. Just open it and type the person's name. That's it. Nine times out of ten you'll carry on, because starting was the hard bit."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Oh, and when you do put something off, go easy on yourself. If you feel guilty as well as scared, you've got two bad feelings to run away from, not one."
        },
        {
          "speaker": "Sofia",
          "voice": "f",
          "text": "Right, that's enough from me. Go and open that email. You know the one I mean."
        }
      ],
      "ipa": "should be doing → /ʃəd bi ˈduː.ɪŋ/ · running away from → /ˌrʌn.ɪŋ‿əˈweɪ frəm/ · for a little while → /fər‿ə ˌlɪt.əl ˈwaɪl/ · first step → /ˌfɜːs ˈstep/ · Nine times out of ten → /ˌnaɪn ˌtaɪmz‿aʊt‿əv ˈten/ · as well as → /əz ˈwel‿əz/",
      "traps": "The speaker gives the usual explanation first, then turns against it with 'But think about it'. Her own view comes after that. (Ý được nêu trước là cách giải thích quen thuộc; ý của người nói nằm sau câu 'But think about it'.)",
      "clozeGaps": [
        "guess",
        "awkward",
        "maximum",
        "hopeless",
        "psychologists",
        "boring",
        "diary",
        "silly",
        "guilty",
        "enough"
      ],
      "questions": [
        {
          "q": "According to the speaker, why do we usually put things off?",
          "options": [
            "We are lazy and bad at planning.",
            "We want to avoid a bad feeling.",
            "We never have ten minutes free."
          ],
          "answer": 1,
          "why": "She says she was running away from a feeling, not from work.",
          "whyVi": "Cô nói mình trốn tránh một cảm giác khó chịu, chứ không phải trốn việc."
        },
        {
          "q": "Why does she talk about cleaning the oven?",
          "options": [
            "To show that she wasn't being lazy",
            "To show that housework makes her happy",
            "To give an example of good planning"
          ],
          "answer": 0,
          "why": "Cleaning an oven is hard work, so laziness cannot be the reason.",
          "whyVi": "Cọ lò nướng rất mệt, nên không thể nói lý do là lười."
        },
        {
          "q": "What does she suggest doing with a difficult email?",
          "options": [
            "Writing it quickly in ten minutes, maximum",
            "Putting it in a nicer diary",
            "Opening it and typing only a name"
          ],
          "answer": 2,
          "why": "She makes the first step very small, because starting is the hard part.",
          "whyVi": "Cô làm bước đầu thật nhỏ, vì khó nhất là lúc bắt đầu."
        },
        {
          "q": "Why should we go easy on ourselves?",
          "options": [
            "Feeling guilty gives us one more thing to avoid.",
            "Being scared is never a good reason to put work off.",
            "We need to feel better before we begin."
          ],
          "answer": 0,
          "why": "Guilt is a second bad feeling, so we have even more to run away from.",
          "whyVi": "Cảm giác có lỗi là thêm một cảm giác khó chịu nữa, khiến ta càng muốn trốn tránh."
        }
      ]
    },
    {
      "id": "listen-b2-talk-2",
      "cefrLevel": "B2",
      "title": "A Walk Through the Old Town",
      "audioText": "Good morning, everyone, and welcome to Hoi An. I'm Hoa, and I grew up three streets away from here. We'll walk for about an hour, nice and slowly, because it's already hot. So, have a look down this street. Yellow walls, old wooden doors, hardly anything modern. Visitors often tell me how lucky we are that our grandparents looked after it all so carefully. Well, yes and no. A few hundred years ago, this was one of the busiest ports in the region. Ships came from China, from Japan, even from Europe. They sailed in with the wind, and then they had to wait months for it to change direction. So the traders rented houses here, and some of them never left. That's why you'll see Chinese meeting halls, and a covered bridge built by the Japanese. Then, little by little, the river filled up with sand. Big ships couldn't get in any more, so the business moved up the coast to Da Nang, and the money went with it. Nobody pulled these houses down to build something taller, because nobody could afford to. In other words, the street you're photographing was saved by bad luck. Now, we're about to go into one of the old houses, and I'd like you to look for two things. First, the little lines on the wall with dates next to them. They show how high the water came, because yes, we still get floods. And second, look up. There's a square hole in the ceiling, just big enough for a table. Have a think about why, and I'll tell you inside. Mind your step on the way in.",
      "turns": [
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Good morning, everyone, and welcome to Hoi An. I'm Hoa, and I grew up three streets away from here. We'll walk for about an hour, nice and slowly, because it's already hot."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "So, have a look down this street. Yellow walls, old wooden doors, hardly anything modern. Visitors often tell me how lucky we are that our grandparents looked after it all so carefully. Well, yes and no."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "A few hundred years ago, this was one of the busiest ports in the region. Ships came from China, from Japan, even from Europe. They sailed in with the wind, and then they had to wait months for it to change direction. So the traders rented houses here, and some of them never left. That's why you'll see Chinese meeting halls, and a covered bridge built by the Japanese."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Then, little by little, the river filled up with sand. Big ships couldn't get in any more, so the business moved up the coast to Da Nang, and the money went with it. Nobody pulled these houses down to build something taller, because nobody could afford to. In other words, the street you're photographing was saved by bad luck."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Now, we're about to go into one of the old houses, and I'd like you to look for two things. First, the little lines on the wall with dates next to them. They show how high the water came, because yes, we still get floods. And second, look up. There's a square hole in the ceiling, just big enough for a table. Have a think about why, and I'll tell you inside."
        },
        {
          "speaker": "Hoa",
          "voice": "f",
          "text": "Mind your step on the way in."
        }
      ],
      "ipa": "A few hundred years ago → /ə ˌfjuː ˌhʌn.drəd ˈjɪəz‿əˌɡəʊ/ · had to wait → /ˌhæd tə ˈweɪt/ · some of them never left → /ˌsʌm‿əv ðəm ˌnev.ə ˈleft/ · couldn't get in → /ˌkʊd.ənt ɡet‿ˈɪn/ · In other words → /ɪn‿ˈʌð.ə wɜːdz/ · Mind your step → /ˌmaɪn dʒə ˈstep/",
      "traps": "'Well, yes and no' means that the popular story is only half true. Follow the chain of causes: ships, sand, money. ('Yes and no' báo hiệu câu chuyện quen thuộc chỉ đúng một phần; hãy nghe chuỗi nguyên nhân: tàu, cát, tiền.)",
      "clozeGaps": [
        "slowly",
        "wooden",
        "ports",
        "direction",
        "rented",
        "bridge",
        "sand",
        "afford",
        "floods",
        "ceiling"
      ],
      "questions": [
        {
          "q": "According to Hoa, what mainly saved the old town?",
          "options": [
            "People's grandparents looked after it carefully.",
            "The money left, so nobody could rebuild.",
            "Floods stopped people from pulling houses down."
          ],
          "answer": 1,
          "why": "When the business moved to Da Nang, nobody could afford to build something new.",
          "whyVi": "Khi việc buôn bán chuyển ra Đà Nẵng, không ai còn đủ tiền để phá nhà cũ xây nhà mới."
        },
        {
          "q": "Why did traders rent houses in the town?",
          "options": [
            "They were busy building a covered bridge.",
            "They found the river full of sand.",
            "They had to wait for the wind to change."
          ],
          "answer": 2,
          "why": "Ships came in with the wind, and it was months before it changed direction.",
          "whyVi": "Tàu vào theo gió, và thương nhân phải đợi hàng tháng gió mới đổi chiều."
        },
        {
          "q": "What does Hoa mean by 'Well, yes and no'?",
          "options": [
            "What visitors say is only partly true.",
            "She is not sure who built the houses.",
            "Some visitors do not like the old street."
          ],
          "answer": 0,
          "why": "Visitors praise the grandparents' care, but she thinks bad luck was the bigger reason.",
          "whyVi": "Du khách khen ông bà giữ gìn cẩn thận, nhưng theo cô, lý do lớn hơn lại là sự không may."
        },
        {
          "q": "What is the hole in the ceiling most likely for?",
          "options": [
            "Watching for ships from the roof",
            "Moving furniture upstairs in a flood",
            "Writing dates high up on the wall"
          ],
          "answer": 1,
          "why": "She has just talked about floods, and says the hole is big enough for a table.",
          "whyVi": "Hoa vừa nói về lũ lụt và bảo cái lỗ vừa đủ cho một chiếc bàn, tức là để đưa đồ lên cao."
        }
      ]
    },
    {
      "id": "listen-b2-talk-3",
      "cefrLevel": "B2",
      "title": "How to Remember What You Read",
      "audioText": "Morning, everyone. I'd like to begin with a confession. Last summer I read a whole book about the history of maps. I loved it. I told all my friends to read it. Then in September somebody asked me what was in it, and all I could say was, it's really interesting. Does that sound familiar? The trouble is that reading feels like learning. The words are right there, they make sense, and you think, yes, I know this. But recognising something isn't the same as remembering it. It's like singing along to a song. You know every word while it's playing. Now try the second verse on your own. So what should you do? Well, most of us use a yellow pen, or we read the page again. Both of those feel useful, but on their own they usually don't do very much. Here's something better. When you finish a section, close the book. Say what it was about, out loud, in your own words, as if you were telling a friend. Then open it again and see what you missed. I warn you, it isn't comfortable. You'll find big holes in something you read five minutes ago. Please don't think that means it's not working. The effort is what makes it stick. And don't just do it once. Do it the next day, and again a week later. It only takes a couple of minutes. Right, let's try it. You've all got an article about bees. Read the first page, and then turn it over. No, don't write anything down. Just tell the person next to you what you can remember.",
      "turns": [
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Morning, everyone. I'd like to begin with a confession. Last summer I read a whole book about the history of maps. I loved it. I told all my friends to read it. Then in September somebody asked me what was in it, and all I could say was, it's really interesting."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Does that sound familiar? The trouble is that reading feels like learning. The words are right there, they make sense, and you think, yes, I know this. But recognising something isn't the same as remembering it. It's like singing along to a song. You know every word while it's playing. Now try the second verse on your own."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "So what should you do? Well, most of us use a yellow pen, or we read the page again. Both of those feel useful, but on their own they usually don't do very much. Here's something better. When you finish a section, close the book. Say what it was about, out loud, in your own words, as if you were telling a friend. Then open it again and see what you missed."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "I warn you, it isn't comfortable. You'll find big holes in something you read five minutes ago. Please don't think that means it's not working. The effort is what makes it stick."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "And don't just do it once. Do it the next day, and again a week later. It only takes a couple of minutes."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Right, let's try it. You've all got an article about bees. Read the first page, and then turn it over. No, don't write anything down. Just tell the person next to you what you can remember."
        }
      ],
      "ipa": "all I could say → /ˌɔːl‿aɪ kəd ˈseɪ/ · the same as → /ðə ˈseɪm‿əz/ · most of us → /ˈməʊst‿əv‿əs/ · as if you were telling → /əz‿ɪf jə wə ˈtel.ɪŋ/ · a couple of minutes → /ə ˌkʌp.əl‿əv ˈmɪn.ɪts/",
      "traps": "The speaker names two popular methods before he gives his own. Wait for 'Here's something better'. (Người nói nêu hai cách quen thuộc trước, rồi mới đưa ra cách của mình sau câu 'Here's something better'.)",
      "clozeGaps": [
        "confession",
        "maps",
        "familiar",
        "recognising",
        "verse",
        "yellow",
        "section",
        "holes",
        "effort",
        "bees"
      ],
      "questions": [
        {
          "q": "What is the speaker's main advice?",
          "options": [
            "Close the book and say what you remember.",
            "Read the same page again until it feels easy.",
            "Use a yellow pen to mark the useful parts."
          ],
          "answer": 0,
          "why": "He says to close the book after a section and explain it in your own words.",
          "whyVi": "Anh khuyên đọc xong một phần thì gấp sách lại và tự nói lại bằng lời của mình."
        },
        {
          "q": "Why does he talk about singing along to a song?",
          "options": [
            "To suggest that music helps you to read",
            "To show why people should say every word out loud",
            "To show that recognising is not remembering"
          ],
          "answer": 2,
          "why": "You know the words while the song is playing, but not when you are on your own.",
          "whyVi": "Khi nhạc đang bật thì ta thuộc lời, nhưng tắt nhạc là quên: nhận ra không có nghĩa là nhớ."
        },
        {
          "q": "What does he say about finding big holes in your memory?",
          "options": [
            "It means you should read the same page again at once.",
            "It is uncomfortable, but it is part of learning.",
            "It shows that the method is not working."
          ],
          "answer": 1,
          "why": "He says the effort is what makes it stick.",
          "whyVi": "Anh nói chính sự cố gắng đó mới giúp ta nhớ lâu."
        },
        {
          "q": "What will the students do next?",
          "options": [
            "Copy out part of an article",
            "Tell their friends about a book on the history of maps",
            "Read a page and tell a partner about it"
          ],
          "answer": 2,
          "why": "They read the first page, turn it over and tell the person next to them.",
          "whyVi": "Họ đọc trang đầu, úp lại rồi kể cho người bên cạnh những gì mình nhớ."
        }
      ]
    },
    {
      "id": "listen-c1-talk-1",
      "cefrLevel": "C1",
      "title": "Lecture: The Placebo Effect",
      "audioText": "Good morning. Last week we looked at how new medicines are tested. Today I'd like to look at something rather odd that keeps turning up in those tests, and that's the placebo effect. So, what is a placebo? It's a treatment with nothing in it that ought to work. A sugar pill, say, or an injection of salt water. And yet, when people are given one, a good number of them say they feel better. So, what's going on here? Well, there are really two questions, and it's very easy to mix them up. Did people get better? And did they get better because of the placebo? Let me give you an example. Suppose you've got a bad back. It comes and goes, and you put up with it, until one morning you can hardly get out of bed. That's the day you sign up for a trial. A week later, your back is less painful. Was it the pill? Perhaps. But you joined on your worst day, and after your worst day, things usually improve on their own. That's why some trials have a third group, who get no treatment at all. Without them, we'd give the placebo more credit than it deserves. Now, once you've taken all that away, is there anything left? For some things, yes. Pain is the clearest case. If you expect relief, your brain can actually turn the pain down. So please don't go away thinking that these patients imagined it. The relief is real. But notice what kind of thing we're talking about. Pain, tiredness, feeling sick. Things we feel. There's no good evidence that a placebo shrinks a tumour or kills an infection. I should mention something newer, too. In some trials, patients were told quite openly that their pill was a placebo, and some of them still said it helped. I find that fascinating, and I'd love it to be true. But most of those trials were small and short, so let's wait and see. The key point, then, is this. A placebo can change how an illness feels, and that's worth having. It isn't the same as changing the illness.",
      "turns": [
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "Good morning. Last week we looked at how new medicines are tested. Today I'd like to look at something rather odd that keeps turning up in those tests, and that's the placebo effect."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "So, what is a placebo? It's a treatment with nothing in it that ought to work. A sugar pill, say, or an injection of salt water. And yet, when people are given one, a good number of them say they feel better."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "So, what's going on here? Well, there are really two questions, and it's very easy to mix them up. Did people get better? And did they get better because of the placebo? Let me give you an example. Suppose you've got a bad back. It comes and goes, and you put up with it, until one morning you can hardly get out of bed. That's the day you sign up for a trial. A week later, your back is less painful. Was it the pill? Perhaps. But you joined on your worst day, and after your worst day, things usually improve on their own. That's why some trials have a third group, who get no treatment at all. Without them, we'd give the placebo more credit than it deserves."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "Now, once you've taken all that away, is there anything left? For some things, yes. Pain is the clearest case. If you expect relief, your brain can actually turn the pain down. So please don't go away thinking that these patients imagined it. The relief is real. But notice what kind of thing we're talking about. Pain, tiredness, feeling sick. Things we feel. There's no good evidence that a placebo shrinks a tumour or kills an infection."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "I should mention something newer, too. In some trials, patients were told quite openly that their pill was a placebo, and some of them still said it helped. I find that fascinating, and I'd love it to be true. But most of those trials were small and short, so let's wait and see."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "The key point, then, is this. A placebo can change how an illness feels, and that's worth having. It isn't the same as changing the illness."
        }
      ],
      "ipa": "Last week → /ˌlɑːs ˈwiːk/ · a good number of them → /ə ˌɡʊd ˈnʌm.bər‿əv ðəm/ · what's going on → /ˌwɒts ˌɡəʊ.ɪŋ‿ˈɒn/ · put up with it → /ˌpʊt‿ˈʌp wɪð‿ɪt/ · no treatment at all → /ˌnəʊ ˌtriːt.mənt‿əˈtɔːl/ · more credit than it deserves → /mɔː ˌkred.ɪt ðən‿ɪt dɪˈzɜːvz/",
      "traps": "The lecturer asks a question and then answers it himself, so each question tells you what is coming. Remember that feeling better is not the same as being cured. (Giảng viên tự hỏi rồi tự trả lời: câu hỏi báo trước ý sắp nói. Đừng nhầm cảm thấy đỡ hơn với khỏi bệnh.)",
      "clozeGaps": [
        "medicines",
        "sugar",
        "painful",
        "improve",
        "deserves",
        "clearest",
        "imagined",
        "tumour",
        "openly",
        "fascinating"
      ],
      "questions": [
        {
          "q": "What is the lecturer's main point?",
          "options": [
            "A placebo can ease what we feel, not cure an illness.",
            "A placebo proves that patients imagine their pain.",
            "A placebo works best in trials that are small and short."
          ],
          "answer": 0,
          "why": "He ends by saying that changing how an illness feels is not the same as changing the illness.",
          "whyVi": "Cuối bài ông nói: làm người bệnh thấy đỡ hơn không có nghĩa là chữa được bệnh."
        },
        {
          "q": "Why do some trials include a group with no treatment?",
          "options": [
            "To give patients in great pain a rest",
            "To see who would get better anyway",
            "To check that sugar pills are safe"
          ],
          "answer": 1,
          "why": "People often join on their worst day, so many of them would improve on their own.",
          "whyVi": "Nhiều người tham gia đúng lúc đau nhất, nên sau đó họ có thể tự đỡ mà không cần thuốc."
        },
        {
          "q": "How does he feel about the trials where patients knew the truth?",
          "options": [
            "Disappointed, because the pill hardly helped anybody",
            "Convinced, because the patients were told openly",
            "Interested, but waiting for stronger evidence"
          ],
          "answer": 2,
          "why": "He finds the idea fascinating, but the trials were mostly small and short.",
          "whyVi": "Ông thấy rất thú vị, nhưng các thử nghiệm phần lớn còn nhỏ và ngắn nên cần chờ thêm."
        },
        {
          "q": "Which statement would he probably agree with?",
          "options": [
            "If a placebo helps, the patient only imagined the pain.",
            "A placebo alone is not enough to treat an infection.",
            "Patients should join a trial on their worst day."
          ],
          "answer": 1,
          "why": "He says there is no good evidence that a placebo kills an infection.",
          "whyVi": "Ông nói chưa có bằng chứng đáng tin nào cho thấy giả dược chữa được nhiễm trùng."
        }
      ]
    },
    {
      "id": "listen-c1-talk-2",
      "cefrLevel": "C1",
      "title": "Lecture: Prices That End in Ninety-Nine",
      "audioText": "Right, let's make a start. I'd like you to picture two price tags. One says five pounds. The other says four pounds ninety-nine. Now, you're all intelligent people. You know perfectly well that the difference is a penny, and most of you wouldn't bend down to pick up a penny in the street. So why do shops bother? There are two main explanations, and they're not quite the same. The first is about how we read. We go from left to right, so the four gets there before the ninety-nine does. By the time you've reached the end, you've already formed a rough impression, and that impression is four and a bit, not nearly five. The second one is about what we've learned over the years. We've seen these prices on so many special offers that the nines themselves have started to say, this is a bargain. And you can see the other side of that in an expensive restaurant. The menu doesn't say twenty-nine ninety-nine. It just says thirty, because a round number suggests that nobody here is counting pennies. So does it work? Well, this is where I'd like you to be careful. People have tested it, by selling the same thing at different prices, and sometimes the price ending in nine does sell more. But not every time, and not for everything. You may also have heard that it all began as a way of keeping shop assistants honest. The customer was owed a penny, so the assistant had to open the cash register and record the sale. It's a lovely story, and it could be true. I've just never seen any solid proof of it. One last thought. Students often say to me, it must work, otherwise why would everybody do it? But look at that argument more closely. If every shop in the street ends its prices in nine, a new shop will probably do the same, simply because that's what prices look like. So the fact that it's common doesn't prove that it works. All it proves is that it's common.",
      "turns": [
        {
          "speaker": "Lecturer",
          "voice": "f",
          "text": "Right, let's make a start. I'd like you to picture two price tags. One says five pounds. The other says four pounds ninety-nine. Now, you're all intelligent people. You know perfectly well that the difference is a penny, and most of you wouldn't bend down to pick up a penny in the street. So why do shops bother?"
        },
        {
          "speaker": "Lecturer",
          "voice": "f",
          "text": "There are two main explanations, and they're not quite the same. The first is about how we read. We go from left to right, so the four gets there before the ninety-nine does. By the time you've reached the end, you've already formed a rough impression, and that impression is four and a bit, not nearly five."
        },
        {
          "speaker": "Lecturer",
          "voice": "f",
          "text": "The second one is about what we've learned over the years. We've seen these prices on so many special offers that the nines themselves have started to say, this is a bargain. And you can see the other side of that in an expensive restaurant. The menu doesn't say twenty-nine ninety-nine. It just says thirty, because a round number suggests that nobody here is counting pennies."
        },
        {
          "speaker": "Lecturer",
          "voice": "f",
          "text": "So does it work? Well, this is where I'd like you to be careful. People have tested it, by selling the same thing at different prices, and sometimes the price ending in nine does sell more. But not every time, and not for everything. You may also have heard that it all began as a way of keeping shop assistants honest. The customer was owed a penny, so the assistant had to open the cash register and record the sale. It's a lovely story, and it could be true. I've just never seen any solid proof of it."
        },
        {
          "speaker": "Lecturer",
          "voice": "f",
          "text": "One last thought. Students often say to me, it must work, otherwise why would everybody do it? But look at that argument more closely. If every shop in the street ends its prices in nine, a new shop will probably do the same, simply because that's what prices look like. So the fact that it's common doesn't prove that it works. All it proves is that it's common."
        }
      ],
      "ipa": "pick up a penny → /ˌpɪk‿ˌʌp‿ə ˈpen.i/ · By the time you've reached the end → /baɪ ðə ˌtaɪm juːv ˌriːtʃt ði‿ˈend/ · four and a bit → /ˌfɔːr‿ən‿ə ˈbɪt/ · not for everything → /ˌnɒt fər‿ˈev.ri.θɪŋ/ · had to open → /ˌhæd tu‿ˈəʊ.pən/",
      "traps": "She presents an idea fairly before she questions it. Words such as 'sometimes', 'could' and 'I've just never seen' show how sure she is. (Cô trình bày công bằng rồi mới đặt câu hỏi; các từ như sometimes, could cho biết cô chắc chắn đến mức nào.)",
      "clozeGaps": [
        "picture",
        "intelligent",
        "bend",
        "offers",
        "bargain",
        "menu",
        "careful",
        "honest",
        "solid",
        "argument"
      ],
      "questions": [
        {
          "q": "According to the first explanation, why does four ninety-nine seem cheap?",
          "options": [
            "We connect nines with special offers.",
            "We know that a penny isn't worth picking up in the street.",
            "We judge the price before we reach the end."
          ],
          "answer": 2,
          "why": "We read the four first, and the first impression is four and a bit.",
          "whyVi": "Ta đọc số bốn trước, nên ấn tượng đầu tiên là hơn bốn một chút."
        },
        {
          "q": "Why might an expensive restaurant simply write thirty?",
          "options": [
            "To seem unconcerned about small amounts",
            "To make the dish look like a bargain",
            "To help people read from left to right"
          ],
          "answer": 0,
          "why": "A round number suggests that nobody there is counting pennies.",
          "whyVi": "Con số tròn cho cảm giác ở đây không ai phải tính từng đồng lẻ."
        },
        {
          "q": "What does she think of the story about shop assistants?",
          "options": [
            "It is a better explanation than the other two.",
            "It may be true, but it hasn't been proved.",
            "It is unfair to people who work in shops."
          ],
          "answer": 1,
          "why": "She says it could be true, but she has never seen solid proof.",
          "whyVi": "Cô nói chuyện đó có thể đúng, nhưng cô chưa thấy bằng chứng chắc chắn nào."
        },
        {
          "q": "What is the main lesson of her last thought?",
          "options": [
            "A new shop should avoid prices that end in nine.",
            "If everybody does something, it must work.",
            "A common habit is not proof of success."
          ],
          "answer": 2,
          "why": "Shops may simply copy each other, so the habit does not show that the trick works.",
          "whyVi": "Các cửa hàng có thể chỉ bắt chước nhau, nên phổ biến không có nghĩa là hiệu quả."
        }
      ]
    },
    {
      "id": "listen-c1-talk-3",
      "cefrLevel": "C1",
      "title": "Presenting a Graph",
      "audioText": "Okay, can everyone see the screen? Great. So, this chart shows how our town library was used last year. Along the bottom you've got the months, January to December, and up the side you've got the numbers. The blue line is visits, so people actually walking in. The orange line is digital loans, so electronic books and audiobooks. Let's take the blue line first, because that's the one everybody worries about. We began the year at around three thousand visits a month. It climbs steadily through the spring and peaks at about four and a half thousand in May, when the students are getting ready for their exams. After that it falls, gently to begin with, and then in August it drops like a stone. Now, before anybody panics, we were closed for two weeks in August while the roof was repaired. So that isn't people leaving us. That's a locked door. By October we're back to about four thousand, and it stays there for the rest of the year. What I find more interesting is the orange line. For the first seven months it's almost flat, at about five hundred loans a month. Then, in August, it doubles. Which makes sense, doesn't it? If you can't get in, you borrow online. But look what happens next. We reopen, the visitors come back, and the orange line doesn't go down again. It stays up. So, what does that tell us? It looks as if people tried something new because they had no choice, and then carried on because they liked it. In other words, the digital side seems to be adding to our visits rather than replacing them. I do want to be careful, though. This is one library and one year, and the chart can't tell us whether these are the same people. So I'm not asking for more money today. All I'm asking is that we leave the digital budget alone until we've got a second year to compare it with.",
      "turns": [
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Okay, can everyone see the screen? Great. So, this chart shows how our town library was used last year. Along the bottom you've got the months, January to December, and up the side you've got the numbers. The blue line is visits, so people actually walking in. The orange line is digital loans, so electronic books and audiobooks."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Let's take the blue line first, because that's the one everybody worries about. We began the year at around three thousand visits a month. It climbs steadily through the spring and peaks at about four and a half thousand in May, when the students are getting ready for their exams. After that it falls, gently to begin with, and then in August it drops like a stone. Now, before anybody panics, we were closed for two weeks in August while the roof was repaired. So that isn't people leaving us. That's a locked door. By October we're back to about four thousand, and it stays there for the rest of the year."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "What I find more interesting is the orange line. For the first seven months it's almost flat, at about five hundred loans a month. Then, in August, it doubles. Which makes sense, doesn't it? If you can't get in, you borrow online. But look what happens next. We reopen, the visitors come back, and the orange line doesn't go down again. It stays up."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "So, what does that tell us? It looks as if people tried something new because they had no choice, and then carried on because they liked it. In other words, the digital side seems to be adding to our visits rather than replacing them."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "I do want to be careful, though. This is one library and one year, and the chart can't tell us whether these are the same people. So I'm not asking for more money today. All I'm asking is that we leave the digital budget alone until we've got a second year to compare it with."
        }
      ],
      "ipa": "up the side → /ˌʌp ðə ˈsaɪd/ · four and a half thousand → /ˌfɔːr‿ən‿ə ˌhɑːf ˈθaʊ.zənd/ · drops like a stone → /ˌdrɒps laɪk‿ə ˈstəʊn/ · It looks as if → /ɪt ˈlʊks‿əz‿ɪf/ · rather than replacing them → /ˌrɑː.ðə ðən rɪˈpleɪ.sɪŋ ðəm/",
      "traps": "First fix the two lines in your mind: blue is visits, orange is digital loans. Then separate what the chart shows from what she thinks it means, which she marks with 'it looks as if' and 'seems to'. (Phân biệt số liệu với nhận định: nghe 'it looks as if', 'seems to' là biết cô đang nêu ý kiến, không phải số liệu.)",
      "clozeGaps": [
        "screen",
        "steadily",
        "peaks",
        "gently",
        "stone",
        "roof",
        "flat",
        "doubles",
        "replacing",
        "compare"
      ],
      "questions": [
        {
          "q": "Why did visits fall so sharply in August?",
          "options": [
            "The students had finished their exams.",
            "The building was shut for repairs.",
            "People had begun to borrow online."
          ],
          "answer": 1,
          "why": "The library was closed for two weeks while the roof was repaired.",
          "whyVi": "Thư viện đóng cửa hai tuần để sửa mái nhà."
        },
        {
          "q": "What does Priya find most interesting?",
          "options": [
            "Digital loans stayed high after the library reopened.",
            "Digital loans climbed steadily and then peaked in May.",
            "Visits reached their highest point in May."
          ],
          "answer": 0,
          "why": "The visitors came back, but the orange line did not go down again.",
          "whyVi": "Khách đã quay lại thư viện mà lượt mượn bản điện tử vẫn không giảm."
        },
        {
          "q": "What does Priya think the chart suggests?",
          "options": [
            "Electronic books will soon replace visits to the library.",
            "The same people use both services.",
            "Electronic loans aren't taking visitors away."
          ],
          "answer": 2,
          "why": "The digital side seems to be adding to visits. She says the chart cannot show whether they are the same people.",
          "whyVi": "Mượn bản điện tử dường như là phần thêm vào. Còn có phải cùng một nhóm người hay không thì biểu đồ không cho biết."
        },
        {
          "q": "What does she want the meeting to do?",
          "options": [
            "Spend more money on digital loans this year",
            "Keep the digital budget as it is for now",
            "Repair the roof before next August"
          ],
          "answer": 1,
          "why": "She is not asking for more money, only for the budget to be left alone.",
          "whyVi": "Chị không xin thêm tiền, chỉ mong giữ nguyên ngân sách cho đến khi có số liệu năm thứ hai."
        }
      ]
    },
    {
      "id": "listen-c1-conv-1",
      "cefrLevel": "C1",
      "title": "Seminar: Are Exams Fair?",
      "audioText": "Right, let's get going. This week's question is, are exams fair? Omar, you look as if you've got an answer ready. I think they are, on the whole. Everyone gets the same questions, the same time, the same room. The person marking your paper doesn't know who you are. I can't think of anything fairer than that. Linh, you're shaking your head. Well, I agree that it's the same for everyone. I'm just not sure that's enough. My sister knows her subject inside out, but she panics. Put her in a silent hall for three hours and she forgets her own name. So what was the exam measuring that day? Okay, but you can't design a whole system around one person. And what's the alternative? If it's all coursework, some people will get help from their parents, or pay somebody to improve it. At least in an exam you know who wrote it. That's a good point, actually. I hadn't thought of it like that. But people pay for exam practice as well, don't they? So money gets in either way. Can I stop you both there for a second? Because I think something interesting is going on. Omar, when you say fair, what do you mean? That everyone's treated in exactly the same way. And Linh? I suppose I mean that everyone gets a real chance to show what they know. Exactly. So you're not really disagreeing about exams. You're using one word for two different ideas. That happens a lot in this subject, by the way, so watch out for it in your reading. So could you have both? I mean, keep the exam, but don't let everything depend on one morning in June. I'd be happy with that. Well, happier. Good. Then here's what I'd like for next week. Take one course you've done yourself, and describe how it was marked. Then tell me which kind of fair it was, and who might have lost out.",
      "turns": [
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "Right, let's get going. This week's question is, are exams fair? Omar, you look as if you've got an answer ready."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "I think they are, on the whole. Everyone gets the same questions, the same time, the same room. The person marking your paper doesn't know who you are. I can't think of anything fairer than that."
        },
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "Linh, you're shaking your head."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "Well, I agree that it's the same for everyone. I'm just not sure that's enough. My sister knows her subject inside out, but she panics. Put her in a silent hall for three hours and she forgets her own name. So what was the exam measuring that day?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "Okay, but you can't design a whole system around one person. And what's the alternative? If it's all coursework, some people will get help from their parents, or pay somebody to improve it. At least in an exam you know who wrote it."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "That's a good point, actually. I hadn't thought of it like that. But people pay for exam practice as well, don't they? So money gets in either way."
        },
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "Can I stop you both there for a second? Because I think something interesting is going on. Omar, when you say fair, what do you mean?"
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "That everyone's treated in exactly the same way."
        },
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "And Linh?"
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "I suppose I mean that everyone gets a real chance to show what they know."
        },
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "Exactly. So you're not really disagreeing about exams. You're using one word for two different ideas. That happens a lot in this subject, by the way, so watch out for it in your reading."
        },
        {
          "speaker": "Omar",
          "voice": "m",
          "text": "So could you have both? I mean, keep the exam, but don't let everything depend on one morning in June."
        },
        {
          "speaker": "Linh",
          "voice": "f",
          "text": "I'd be happy with that. Well, happier."
        },
        {
          "speaker": "Tutor",
          "voice": "f",
          "text": "Good. Then here's what I'd like for next week. Take one course you've done yourself, and describe how it was marked. Then tell me which kind of fair it was, and who might have lost out."
        }
      ],
      "ipa": "you look as if → /ju ˈlʊk‿əz‿ɪf/ · on the whole → /ˌɒn ðə ˈhəʊl/ · knows her subject inside out → /ˌnəʊz‿ə ˈsʌb.dʒekt‿ˌɪn.saɪd‿ˈaʊt/ · hadn't thought of it → /ˌhæd.ənt ˈθɔːt‿əv‿ɪt/ · what do you mean → /ˌwɒdʒə ˈmiːn/ · might have lost out → /ˌmaɪt‿əv ˌlɒst‿ˈaʊt/",
      "traps": "The tutor uses names, so you always know who speaks next. In a seminar people often agree with one part before they disagree with the rest: 'I agree that..., I'm just not sure...'. (Trong thảo luận, người nói thường đồng ý một phần trước rồi mới phản đối nhẹ.)",
      "clozeGaps": [
        "ready",
        "marking",
        "shaking",
        "silent",
        "measuring",
        "coursework",
        "treated",
        "chance",
        "depend",
        "describe"
      ],
      "questions": [
        {
          "q": "What does Omar like about exams?",
          "options": [
            "The conditions are the same for everyone.",
            "The person marking them knows each student.",
            "They show who can stay calm for three hours."
          ],
          "answer": 0,
          "why": "He says everyone gets the same questions, time and room.",
          "whyVi": "Omar nói ai cũng có cùng đề, cùng thời gian và cùng phòng thi."
        },
        {
          "q": "Why does Linh mention her sister?",
          "options": [
            "To explain why some people pay for help",
            "To complain that three hours is too long for an exam",
            "To show that exams can hide what people know"
          ],
          "answer": 2,
          "why": "Her sister knows the subject very well, but she panics in the exam hall.",
          "whyVi": "Chị gái Linh nắm rất chắc môn học nhưng cứ vào phòng thi là hoảng."
        },
        {
          "q": "What does the tutor point out to both students?",
          "options": [
            "They are forgetting about coursework.",
            "They mean different things by fair.",
            "They need to do more reading first."
          ],
          "answer": 1,
          "why": "For Omar it means the same treatment. For Linh it means a real chance.",
          "whyVi": "Với Omar, công bằng là đối xử như nhau; với Linh là ai cũng có cơ hội thật sự."
        },
        {
          "q": "Where do Omar and Linh stand at the end?",
          "options": [
            "Their views have moved closer together.",
            "They both want to get rid of exams.",
            "They still disagree as much as before."
          ],
          "answer": 0,
          "why": "Omar suggests that not everything should depend on one exam, and Linh is happier with that.",
          "whyVi": "Omar đề nghị đừng để mọi thứ phụ thuộc vào một kỳ thi, và Linh thấy như vậy ổn hơn."
        }
      ]
    },
    {
      "id": "listen-c1-conv-2",
      "cefrLevel": "C1",
      "title": "Asking for an Extension",
      "audioText": "Doctor Lewis? Have you got five minutes? I've got ten. Sit down, Minh. You look as though you haven't slept. Not much, no. It's about the essay for Friday. I was wondering if there was any chance of an extra week. Possibly. Tell me what's happened first. Well, I'm supposed to be comparing two neighbourhoods, and I'd arranged eight interviews. Four of them went really well. Then two people cancelled, and the other two just stopped answering my messages. So I've got plenty on one side of the river and almost nothing on the other. I see. And if I gave you another week, would those people suddenly start answering? Honestly? Probably not. Then I'm not sure that time is what you need. What if you stopped comparing? But that's the whole title. It's only a title. You're allowed to change it. You've got four good interviews about one place. Write about that place properly, and then say, quite openly, what you couldn't find out and why. Won't that look as if I've failed? Quite the opposite. What worries me is when somebody has a gap and hopes I won't notice. If you show me where the gap is, I trust the rest of it more. I hadn't looked at it that way. To be honest, I was going to hide it in a footnote. I'd have found it. Look, I can give you until Monday. Anything longer has to go through the office, and they'll want proof that you've been ill. But I'd like to see a new plan before then. One page, by five o'clock tomorrow. That's really kind of you. I'll do it tonight. Do it in the morning. Go home and get some sleep first.",
      "turns": [
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Doctor Lewis? Have you got five minutes?"
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "I've got ten. Sit down, Minh. You look as though you haven't slept."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Not much, no. It's about the essay for Friday. I was wondering if there was any chance of an extra week."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "Possibly. Tell me what's happened first."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Well, I'm supposed to be comparing two neighbourhoods, and I'd arranged eight interviews. Four of them went really well. Then two people cancelled, and the other two just stopped answering my messages. So I've got plenty on one side of the river and almost nothing on the other."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "I see. And if I gave you another week, would those people suddenly start answering?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Honestly? Probably not."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "Then I'm not sure that time is what you need. What if you stopped comparing?"
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "But that's the whole title."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "It's only a title. You're allowed to change it. You've got four good interviews about one place. Write about that place properly, and then say, quite openly, what you couldn't find out and why."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "Won't that look as if I've failed?"
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "Quite the opposite. What worries me is when somebody has a gap and hopes I won't notice. If you show me where the gap is, I trust the rest of it more."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "I hadn't looked at it that way. To be honest, I was going to hide it in a footnote."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "I'd have found it. Look, I can give you until Monday. Anything longer has to go through the office, and they'll want proof that you've been ill. But I'd like to see a new plan before then. One page, by five o'clock tomorrow."
        },
        {
          "speaker": "Minh",
          "voice": "m",
          "text": "That's really kind of you. I'll do it tonight."
        },
        {
          "speaker": "Doctor Lewis",
          "voice": "f",
          "text": "Do it in the morning. Go home and get some sleep first."
        }
      ],
      "ipa": "any chance of an extra week → /ˌen.i ˌtʃɑːns‿əv‿ən‿ˌek.strə ˈwiːk/ · just stopped answering → /ˌdʒʌs ˌstɒpt‿ˈɑːn.sər.ɪŋ/ · the whole title → /ðə ˌhəʊl ˈtaɪ.təl/ · what you couldn't find out → /ˌwɒtʃu ˌkʊd.ənt ˌfaɪnd‿ˈaʊt/ · I'd have found it → /ˌaɪd‿əv ˈfaʊnd‿ɪt/ · get some sleep → /ˌɡet səm ˈsliːp/",
      "traps": "Doctor Lewis doesn't say no. She asks questions that lead Minh to a different answer. Listen for 'What if...?' and 'I'm not sure that...'. (Cô không từ chối thẳng mà đặt câu hỏi để Minh tự thấy vấn đề: 'What if...?', 'I'm not sure that...'.)",
      "clozeGaps": [
        "essay",
        "neighbourhoods",
        "cancelled",
        "plenty",
        "properly",
        "failed",
        "notice",
        "footnote",
        "proof",
        "sleep"
      ],
      "questions": [
        {
          "q": "What is Minh's real problem?",
          "options": [
            "He has been too ill to write the essay.",
            "He can't get enough information on one area.",
            "He did eight interviews, which is more than he can use."
          ],
          "answer": 1,
          "why": "The interviews on one side of the river went well, but he has almost nothing on the other side.",
          "whyVi": "Bên này sông phỏng vấn tốt, nhưng bên kia Minh hầu như không có thông tin gì."
        },
        {
          "q": "Why does Doctor Lewis ask if those people would start answering?",
          "options": [
            "To find out whether he sent them enough messages",
            "To offer to contact them herself",
            "To show him that a week wouldn't help"
          ],
          "answer": 2,
          "why": "She thinks extra time would not solve the real problem.",
          "whyVi": "Cô muốn Minh thấy thêm thời gian cũng không giải quyết được vấn đề."
        },
        {
          "q": "What does she think of an essay with a gap in it?",
          "options": [
            "It is fine if the writer is open about it.",
            "It has failed, and needs a new title.",
            "It should explain the gap in a footnote."
          ],
          "answer": 0,
          "why": "If he shows her where the gap is, she trusts the rest of the essay more.",
          "whyVi": "Nếu Minh nói rõ chỗ còn thiếu, cô lại càng tin phần còn lại."
        },
        {
          "q": "What does she expect Minh to give her tomorrow?",
          "options": [
            "Proof that he has been ill",
            "A one-page plan for the essay",
            "The finished essay about one place"
          ],
          "answer": 1,
          "why": "She wants a new plan, one page, by five o'clock. The essay itself is for Monday.",
          "whyVi": "Cô cần bản kế hoạch mới dài một trang trước năm giờ, còn bài luận thì thứ Hai mới nộp."
        }
      ]
    },
    {
      "id": "listen-c1-conv-3",
      "cefrLevel": "C1",
      "title": "A Difference of Opinion",
      "audioText": "Have you got a minute? It's about the bell on the new children's bike. The loose one? I thought that was just a couple of complaints. It's six now, all from this month. I think we should write to everybody who's bought one. This morning, if we can. This morning? Hang on. I'm not saying we shouldn't tell people. I'm saying we don't know what we'd be telling them. It might be one bad box of screws. It might. But if it isn't, and a bell ends up in somebody's wheel, I don't want to explain that we were waiting for more information. No, of course not. I'd just point out that it's a bell, not the brakes. If we send two thousand parents an urgent email, some of them will read it as danger and never trust one of our bikes again. See, for me it's the other way round. I stop trusting a company when I find out that they knew and kept quiet. Okay, that's fair. I'd feel the same if it was my daughter's bike. But there's a difference between keeping quiet and checking first. There is, as long as the checking has an end. All right, how about this? I ring the factory now and find out which bikes were put together from that same box. We write to those families today, and we don't pretend to know more than we do. We say, this is what we've seen, this is what we're checking, and please tighten the bell until you hear from us. And everyone else? If the factory can't give me a clear answer by two o'clock, we write to everyone. You can hold me to that. I will. I'd still rather do it straight away, but I can live with two o'clock.",
      "turns": [
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "Have you got a minute? It's about the bell on the new children's bike."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "The loose one? I thought that was just a couple of complaints."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "It's six now, all from this month. I think we should write to everybody who's bought one. This morning, if we can."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "This morning? Hang on. I'm not saying we shouldn't tell people. I'm saying we don't know what we'd be telling them. It might be one bad box of screws."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "It might. But if it isn't, and a bell ends up in somebody's wheel, I don't want to explain that we were waiting for more information."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "No, of course not. I'd just point out that it's a bell, not the brakes. If we send two thousand parents an urgent email, some of them will read it as danger and never trust one of our bikes again."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "See, for me it's the other way round. I stop trusting a company when I find out that they knew and kept quiet."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "Okay, that's fair. I'd feel the same if it was my daughter's bike. But there's a difference between keeping quiet and checking first."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "There is, as long as the checking has an end."
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "All right, how about this? I ring the factory now and find out which bikes were put together from that same box. We write to those families today, and we don't pretend to know more than we do. We say, this is what we've seen, this is what we're checking, and please tighten the bell until you hear from us."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "And everyone else?"
        },
        {
          "speaker": "Tom",
          "voice": "m",
          "text": "If the factory can't give me a clear answer by two o'clock, we write to everyone. You can hold me to that."
        },
        {
          "speaker": "Anna",
          "voice": "f",
          "text": "I will. I'd still rather do it straight away, but I can live with two o'clock."
        }
      ],
      "ipa": "what we'd be telling them → /ˌwɒt wid bi ˈtel.ɪŋ ðəm/ · ends up in somebody's wheel → /ˌendz‿ˈʌp‿ɪn ˌsʌm.bə.diz ˈwiːl/ · the other way round → /ði‿ˌʌð.ə weɪ ˈraʊnd/ · as long as → /əz ˈlɒŋ‿əz/ · hold me to that → /ˌhəʊld mi tə ˈðæt/",
      "traps": "They agree on more than it seems. Tom corrects a possible misunderstanding with 'I'm not saying..., I'm saying...'. So listen for the exact point of disagreement: when, and to whom. (Hai người không bất đồng chuyện có báo hay không, mà là báo khi nào và báo cho ai.)",
      "clozeGaps": [
        "loose",
        "complaints",
        "screws",
        "information",
        "brakes",
        "urgent",
        "trusting",
        "difference",
        "pretend",
        "tighten"
      ],
      "questions": [
        {
          "q": "What exactly do Anna and Tom disagree about?",
          "options": [
            "Whether customers should be told at all",
            "How soon to write, and to how many people",
            "Whether the brakes are more dangerous than the bell"
          ],
          "answer": 1,
          "why": "Tom says he isn't against telling people. He wants to check the facts first.",
          "whyVi": "Tom không phản đối việc báo cho khách. Anh chỉ muốn kiểm tra trước."
        },
        {
          "q": "Why is Tom against emailing everybody this morning?",
          "options": [
            "He fears it will frighten people for nothing.",
            "He doesn't believe the six complaints.",
            "He wants the factory to write to them."
          ],
          "answer": 0,
          "why": "Some parents may read the email as danger, and it might only be one bad box of screws.",
          "whyVi": "Có phụ huynh sẽ tưởng là nguy hiểm, trong khi có thể chỉ là một hộp ốc vít bị lỗi."
        },
        {
          "q": "What does Anna mean by 'as long as the checking has an end'?",
          "options": [
            "The factory must stop making the bike.",
            "Parents should tighten the bell until it is safe.",
            "Checking must not become an excuse to wait."
          ],
          "answer": 2,
          "why": "She accepts checking first, but only for a limited time.",
          "whyVi": "Cô chấp nhận kiểm tra trước, nhưng phải có thời hạn, không được viện cớ để chờ mãi."
        },
        {
          "q": "How does Anna feel about the final plan?",
          "options": [
            "She accepts it, but would prefer to act sooner.",
            "She is delighted, because it was her idea.",
            "She doubts that Tom will get an answer by two o'clock."
          ],
          "answer": 0,
          "why": "She would still rather do it straight away, but she can live with two o'clock.",
          "whyVi": "Cô vẫn muốn làm ngay, nhưng chờ đến hai giờ thì cô chấp nhận được."
        }
      ]
    },
    {
      "id": "listen-c2-talk-1",
      "cefrLevel": "C2",
      "title": "Lecture: Who Looks After Shared Things?",
      "audioText": "I'd like to begin with a fridge. Nothing special, just the fridge in a shared office, with a yoghurt at the back that nobody will admit to. Everybody uses it. Everybody would like it to be clean. And yet it isn't. Why not? The traditional answer goes something like this. Imagine a field that's open to a whole village. If I put one more cow on it, I get all the milk, but the damage to the grass is shared between all of us. So it makes sense for me to add another cow. The trouble is, it makes exactly the same sense to my neighbours. Nobody's wicked, nobody's stupid, and in the end there's no grass. For a long time, people took that story to mean that there were only two ways out. Either you divide the field up, so that everyone has their own piece, or you put somebody in charge, usually the state. And sometimes those are perfectly good answers. But notice what the story leaves out. The villagers never talk to each other. Real villagers do. When researchers went and looked at actual fishing communities, and mountain fields, and farmers who share water, they found places where people had looked after something together for generations. Not everywhere. Plenty of places failed. But the ones that lasted tended to have a few things in common. It was clear who could use the thing and who couldn't. The people who had to follow the rules had a say in making them. Somebody kept an eye on what was going on. And if you broke a rule, the first punishment was small. A quiet word, not a day in court. So is that the solution to everything we share? I'd love to say yes. The honest answer is that we don't know how far it stretches. A village can watch a field. It's a great deal harder to watch an ocean, or the air, when you'll never meet most of the people you're sharing it with. Still, let's go back to that fridge. When we open it, we tend to ask, why are people so selfish? I think there's a more useful question. Who decided how this works, and did anyone check with the people who use it?",
      "turns": [
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "I'd like to begin with a fridge. Nothing special, just the fridge in a shared office, with a yoghurt at the back that nobody will admit to. Everybody uses it. Everybody would like it to be clean. And yet it isn't. Why not?"
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "The traditional answer goes something like this. Imagine a field that's open to a whole village. If I put one more cow on it, I get all the milk, but the damage to the grass is shared between all of us. So it makes sense for me to add another cow. The trouble is, it makes exactly the same sense to my neighbours. Nobody's wicked, nobody's stupid, and in the end there's no grass."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "For a long time, people took that story to mean that there were only two ways out. Either you divide the field up, so that everyone has their own piece, or you put somebody in charge, usually the state. And sometimes those are perfectly good answers. But notice what the story leaves out. The villagers never talk to each other."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "Real villagers do. When researchers went and looked at actual fishing communities, and mountain fields, and farmers who share water, they found places where people had looked after something together for generations. Not everywhere. Plenty of places failed. But the ones that lasted tended to have a few things in common. It was clear who could use the thing and who couldn't. The people who had to follow the rules had a say in making them. Somebody kept an eye on what was going on. And if you broke a rule, the first punishment was small. A quiet word, not a day in court."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "So is that the solution to everything we share? I'd love to say yes. The honest answer is that we don't know how far it stretches. A village can watch a field. It's a great deal harder to watch an ocean, or the air, when you'll never meet most of the people you're sharing it with."
        },
        {
          "speaker": "Lecturer",
          "voice": "m",
          "text": "Still, let's go back to that fridge. When we open it, we tend to ask, why are people so selfish? I think there's a more useful question. Who decided how this works, and did anyone check with the people who use it?"
        }
      ],
      "ipa": "a yoghurt at the back → /ə ˌjɒɡ.ət‿ət ðə ˈbæk/ · one more cow on it → /ˌwʌn mɔː ˈkaʊ‿ɒn‿ɪt/ · had a say in making them → /ˌhæd‿ə ˈseɪ‿ɪn ˌmeɪ.kɪŋ ðəm/ · kept an eye on → /ˌkept‿ən‿ˈaɪ‿ɒn/ · most of the people → /ˌməʊst‿əv ðə ˈpiː.pəl/",
      "traps": "The lecturer tells the old story at length, then turns against it with 'But notice what the story leaves out'. Don't take the first explanation for his own view. (Đừng nhầm lập luận cũ được kể lại với quan điểm của giảng viên; bước ngoặt nằm ở câu 'But notice...'.)",
      "clozeGaps": [
        "admit",
        "damage",
        "wicked",
        "divide",
        "fishing",
        "generations",
        "punishment",
        "stretches",
        "ocean",
        "selfish"
      ],
      "questions": [
        {
          "q": "What is the lecturer's main point?",
          "options": [
            "Shared things are always ruined by selfish people.",
            "People can manage shared things if they have a say.",
            "Only the state can protect the things that everybody uses."
          ],
          "answer": 1,
          "why": "The places that lasted had clear rules, made partly by the people who had to follow them.",
          "whyVi": "Những nơi giữ gìn được lâu đều có luật rõ ràng, do chính người trong cuộc góp phần đặt ra."
        },
        {
          "q": "What does he say is wrong with the story of the field?",
          "options": [
            "The villagers in it never discuss the problem.",
            "The villagers in it are wicked and stupid.",
            "The damage to the grass isn't really shared."
          ],
          "answer": 0,
          "why": "In real life, villagers talk to each other. The story leaves that out.",
          "whyVi": "Ngoài đời, dân làng có trao đổi với nhau, còn câu chuyện thì bỏ qua điều đó."
        },
        {
          "q": "Why does he mention the ocean and the air?",
          "options": [
            "To show that most fishing communities have failed",
            "To suggest dividing them into smaller pieces",
            "To admit that the village model may have limits"
          ],
          "answer": 2,
          "why": "You can't easily watch an ocean, or meet everyone who shares it.",
          "whyVi": "Rất khó trông chừng cả đại dương hay gặp hết những người cùng dùng chung nó."
        },
        {
          "q": "What would he probably suggest for the office fridge?",
          "options": [
            "Let the people who use it agree on the rules",
            "Give each person a small fridge of their own",
            "Punish the person who left the yoghurt there"
          ],
          "answer": 0,
          "why": "His last question is whether anyone checked with the people who use it.",
          "whyVi": "Câu hỏi cuối của ông là đã có ai hỏi ý kiến những người dùng tủ lạnh chưa."
        }
      ]
    },
    {
      "id": "listen-c2-talk-2",
      "cefrLevel": "C2",
      "title": "A Translator at Work",
      "audioText": "People imagine that I sit with a book on one side and a dictionary on the other, swapping words. If only. I can spend a whole morning on the word 'you'. Let me explain. I translate novels from English into Vietnamese. Now, 'you' in English is wonderfully lazy. A child says it to a teacher, a wife says it to her husband, a police officer says it to a thief. It tells you nothing about them. In Vietnamese I don't have one word for that. I have dozens, and many of them are borrowed from the family. Older brother, younger sister, aunt, grandfather. Which one I choose depends on your age, your job, how close we are, and sometimes how angry I am. And the same goes for the word 'I'. So picture a novel where two strangers meet on a train, and two hundred pages later they're in love. In English they say 'you' and 'I' from beginning to end. Somewhere along the line something has changed between them, but the author never has to tell you where. I do. There has to be one particular line, on one particular page, where she stops speaking to him as a stranger. And once I've put it there, every reader will hear it. I once wrote to an author and asked him when it happened. He said he had no idea, it was a very good question, and could I please let him know what I decided. I laughed, but it frightened me a little too. I'd always thought of my job as following somebody. It turns out that now and then I'm the one in front. People love to say that something is always lost in translation. Well, it is. There are jokes I've simply had to let go. But you can gain things as well. In my version there's a moment on a bridge when one small word changes, and you know. The English reader has to guess. Sometimes people tell me they completely forgot they were reading a translation. They mean it kindly, and for years it was the nicest thing anyone could say to me. These days I still say thank you. But part of me wants to ask, did you notice the bridge?",
      "turns": [
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "People imagine that I sit with a book on one side and a dictionary on the other, swapping words. If only. I can spend a whole morning on the word 'you'."
        },
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "Let me explain. I translate novels from English into Vietnamese. Now, 'you' in English is wonderfully lazy. A child says it to a teacher, a wife says it to her husband, a police officer says it to a thief. It tells you nothing about them. In Vietnamese I don't have one word for that. I have dozens, and many of them are borrowed from the family. Older brother, younger sister, aunt, grandfather. Which one I choose depends on your age, your job, how close we are, and sometimes how angry I am. And the same goes for the word 'I'."
        },
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "So picture a novel where two strangers meet on a train, and two hundred pages later they're in love. In English they say 'you' and 'I' from beginning to end. Somewhere along the line something has changed between them, but the author never has to tell you where. I do. There has to be one particular line, on one particular page, where she stops speaking to him as a stranger. And once I've put it there, every reader will hear it."
        },
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "I once wrote to an author and asked him when it happened. He said he had no idea, it was a very good question, and could I please let him know what I decided. I laughed, but it frightened me a little too. I'd always thought of my job as following somebody. It turns out that now and then I'm the one in front."
        },
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "People love to say that something is always lost in translation. Well, it is. There are jokes I've simply had to let go. But you can gain things as well. In my version there's a moment on a bridge when one small word changes, and you know. The English reader has to guess."
        },
        {
          "speaker": "Lan",
          "voice": "f",
          "text": "Sometimes people tell me they completely forgot they were reading a translation. They mean it kindly, and for years it was the nicest thing anyone could say to me. These days I still say thank you. But part of me wants to ask, did you notice the bridge?"
        }
      ],
      "ipa": "If only → /ɪf‿ˈəʊn.li/ · from beginning to end → /frəm bɪˌɡɪn.ɪŋ tu‿ˈend/ · asked him when it happened → /ˌɑːst‿ɪm ˌwen‿ɪt ˈhæp.ənd/ · had no idea → /hæd ˌnəʊ‿aɪˈdɪə/ · had to let go → /ˌhæd tə ˌlet ˈɡəʊ/ · part of me wants to ask → /ˌpɑːt‿əv mi ˌwɒnts tu‿ˈɑːsk/",
      "traps": "Very short sentences carry the turning points: 'If only', 'I do', 'Well, it is'. Ask yourself what each one answers. (Các câu cực ngắn lại mang ý chính: 'I do' nghĩa là tác giả không phải quyết định, còn người dịch thì phải.)",
      "clozeGaps": [
        "swapping",
        "lazy",
        "thief",
        "borrowed",
        "strangers",
        "page",
        "frightened",
        "jokes",
        "version",
        "kindly"
      ],
      "questions": [
        {
          "q": "Why does the word 'you' take Lan so much time?",
          "options": [
            "Vietnamese has no word for it at all.",
            "Her dictionary often gives her dozens of wrong words.",
            "She must decide how the speakers are related."
          ],
          "answer": 2,
          "why": "Vietnamese has many words for 'you', and the choice shows age, closeness and feeling.",
          "whyVi": "Tiếng Việt có rất nhiều cách xưng hô, mỗi cách cho thấy tuổi tác, độ thân sơ và tình cảm."
        },
        {
          "q": "What did the author's answer make her realise?",
          "options": [
            "She sometimes decides things the author left open.",
            "Most authors are frightened of questions from translators.",
            "She had been following the English too closely."
          ],
          "answer": 0,
          "why": "He had no idea when the change happened, so she had to choose the moment.",
          "whyVi": "Tác giả cũng không biết sự thay đổi xảy ra lúc nào, nên chính cô phải chọn."
        },
        {
          "q": "What does she think about loss in translation?",
          "options": [
            "Nothing important is lost if the jokes are good.",
            "Some things are lost, but others are gained.",
            "The English version is usually clearer."
          ],
          "answer": 1,
          "why": "She has had to let some jokes go, but her bridge scene says more than the English one.",
          "whyVi": "Có câu đùa cô đành phải bỏ, nhưng cảnh trên cây cầu trong bản dịch lại nói được nhiều hơn."
        },
        {
          "q": "How does she feel now when readers forget it is a translation?",
          "options": [
            "Proud, because that is all she has ever wanted",
            "Hurt, because she knows they don't mean it kindly",
            "Grateful, but wishing they had seen her choices"
          ],
          "answer": 2,
          "why": "She still says thank you, but part of her wants to ask if they noticed the bridge.",
          "whyVi": "Cô vẫn cảm ơn, nhưng trong lòng muốn hỏi họ có để ý chi tiết cây cầu không."
        }
      ]
    },
    {
      "id": "listen-c2-conv-1",
      "cefrLevel": "C2",
      "title": "Debate: Is Privacy Worth the Price?",
      "audioText": "Welcome back. Tonight's question is whether privacy is worth the price, and with me are Daniel and Priya. Daniel, I believe you've brought us a story about your car. I have. My insurance company offered to cut my bill if I let them put a small box in it. The box records how fast I drive, how hard I brake and what time I'm on the road. Well, I'm a careful driver, so I said yes. I pay less, they get a safer customer. I honestly don't see who loses. Today, nobody does. What bothers me is next year. Once all the careful drivers have a box, what does it say about the people who refuse one? That they value their privacy. Which is fine. They pay the normal price. But is it still the normal price, or has it become a fine for saying no? You see, your free choice changes mine. That's the part I find hard to accept. I take that point, I really do. But couldn't you say the same about any discount? Some insurers charge you less if you've got a good lock on your front door, and nobody calls that an attack on freedom. A lock doesn't tell anyone that I was parked outside a hospital three nights in a row. No. All right, that is different. So is it the box you object to, or what happens to the information afterwards? Mostly the second. If the data could only be used to work out your price, and then it was deleted, I'd be a lot less worried. Then we're closer than I expected, because I'd sign up to that tomorrow. Where we differ, I think, is that I'd trust the company until it lets me down. And I'd want the rules in place before it gets the chance. If somebody steals your password, you can change it. You can't change where you've been. I'm going to push you both for one sentence. Is privacy worth the price? Daniel? Usually, yes, but I'd like to be free to sell a little of mine. And Priya? Yes, and I'd like us to notice who can afford to keep it, and who can't.",
      "turns": [
        {
          "speaker": "Host",
          "voice": "f",
          "text": "Welcome back. Tonight's question is whether privacy is worth the price, and with me are Daniel and Priya. Daniel, I believe you've brought us a story about your car."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "I have. My insurance company offered to cut my bill if I let them put a small box in it. The box records how fast I drive, how hard I brake and what time I'm on the road. Well, I'm a careful driver, so I said yes. I pay less, they get a safer customer. I honestly don't see who loses."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Today, nobody does. What bothers me is next year. Once all the careful drivers have a box, what does it say about the people who refuse one?"
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "That they value their privacy. Which is fine. They pay the normal price."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "But is it still the normal price, or has it become a fine for saying no? You see, your free choice changes mine. That's the part I find hard to accept."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "I take that point, I really do. But couldn't you say the same about any discount? Some insurers charge you less if you've got a good lock on your front door, and nobody calls that an attack on freedom."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "A lock doesn't tell anyone that I was parked outside a hospital three nights in a row."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "No. All right, that is different. So is it the box you object to, or what happens to the information afterwards?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Mostly the second. If the data could only be used to work out your price, and then it was deleted, I'd be a lot less worried."
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Then we're closer than I expected, because I'd sign up to that tomorrow. Where we differ, I think, is that I'd trust the company until it lets me down."
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "And I'd want the rules in place before it gets the chance. If somebody steals your password, you can change it. You can't change where you've been."
        },
        {
          "speaker": "Host",
          "voice": "f",
          "text": "I'm going to push you both for one sentence. Is privacy worth the price? Daniel?"
        },
        {
          "speaker": "Daniel",
          "voice": "m",
          "text": "Usually, yes, but I'd like to be free to sell a little of mine."
        },
        {
          "speaker": "Host",
          "voice": "f",
          "text": "And Priya?"
        },
        {
          "speaker": "Priya",
          "voice": "f",
          "text": "Yes, and I'd like us to notice who can afford to keep it, and who can't."
        }
      ],
      "ipa": "don't see who loses → /ˌdəʊnt siː huː ˈluː.zɪz/ · what does it say about → /ˌwɒt dəz‿ɪt ˈseɪ‿əˌbaʊt/ · I take that point → /aɪ ˌteɪk ˌðæp ˈpɔɪnt/ · three nights in a row → /ˌθriː ˌnaɪts‿ɪn‿ə ˈrəʊ/ · until it lets me down → /ənˌtɪl‿ɪt ˌlets mi ˈdaʊn/",
      "traps": "'Fine' appears with two meanings: 'fine' as acceptable, and 'a fine' as money you pay as a punishment. Notice too how each speaker accepts a point before answering it. ('Fine' vừa là ổn vừa là tiền phạt; và mỗi người đều thừa nhận ý của đối phương trước khi đáp lại.)",
      "clozeGaps": [
        "insurance",
        "brake",
        "bothers",
        "refuse",
        "discount",
        "freedom",
        "hospital",
        "deleted",
        "password",
        "sentence"
      ],
      "questions": [
        {
          "q": "What is Daniel's argument at the start?",
          "options": [
            "He and the company both gain from the deal.",
            "The box has taught him to drive more slowly.",
            "Careful drivers should not pay for insurance."
          ],
          "answer": 0,
          "why": "He pays less, the company gets a safer customer, and he can't see who loses.",
          "whyVi": "Anh trả ít tiền hơn, công ty có khách hàng an toàn hơn, nên anh thấy chẳng ai thiệt."
        },
        {
          "q": "What does Priya mean by 'a fine for saying no'?",
          "options": [
            "Drivers who go too fast or brake too hard will be fined.",
            "People without a box may be punished by the price.",
            "It is perfectly fine to say no to the company."
          ],
          "answer": 1,
          "why": "If most people get the lower price, the normal price starts to feel like a punishment.",
          "whyVi": "Khi phần lớn mọi người được giảm giá, mức giá thường lại giống như một khoản phạt."
        },
        {
          "q": "What do they agree on?",
          "options": [
            "Insurance companies should be trusted at first.",
            "A box in a car is no different from a lock on a door.",
            "There should be limits on how the data is used."
          ],
          "answer": 2,
          "why": "Priya would worry less if the data were used only for the price, and Daniel would sign up to that.",
          "whyVi": "Priya bớt lo nếu dữ liệu chỉ dùng để tính giá, và Daniel cũng sẵn sàng đồng ý như vậy."
        },
        {
          "q": "What worry lies behind Priya's final sentence?",
          "options": [
            "People will sell their privacy without noticing.",
            "Privacy may become something only some people can afford.",
            "Companies can't afford to protect their customers."
          ],
          "answer": 1,
          "why": "If keeping your privacy costs more, people with less money may have to give it up.",
          "whyVi": "Nếu giữ sự riêng tư phải tốn thêm tiền, người ít tiền có thể đành phải từ bỏ nó."
        }
      ]
    }
  ]
}
```
