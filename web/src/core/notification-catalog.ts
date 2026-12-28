/**
 * Texts for push notifications and the Android widget, in Vietnamese and English.
 * Write them the way you would text a friend: say what is waiting and what to do.
 * No invented statistics, no threats, no exclamation marks.
 */

import { Locale } from './i18n';

export interface NotificationPayload {
  title: string;
  body: string;
  route: string;
  category: 'due_cards' | 'streak_reminder' | 'daily_reminder' | 'quests' | 'curiosity' | 'time_context' | 'mistakes';
  type: string;
  tag: string;
}

export interface NotificationContext {
  dueCount?: number;
  sampleWords?: string[];
  streak?: number;
  questsLeft?: number;
  completedQuests?: number;
  xpToNext?: number;
  level?: number;
  rank?: string;
  targetWord?: string;
  timeOfDay?: 'morning' | 'noon' | 'evening' | 'night' | 'weekend';
  mistakesCount?: number;
}

export class NotificationCatalog {
  /**
   * Spaced Repetition Due Reviews
   */
  public static getDueCardsNotification(
    dueCount: number,
    sampleWords: string[] = [],
    locale: Locale = 'en'
  ): NotificationPayload {
    const isVi = locale === 'vi';
    const namedEn = sampleWords.length > 0 ? sampleWords.map(w => `"${w}"`).join(', ') : '';
    const namedVi = sampleWords.length > 0 ? sampleWords.map(w => `"${w}"`).join(', ') : '';

    const templatesVi: Array<{ title: string; body: string }> = [
      {
        title: `${dueCount} thẻ cần ôn hôm nay`,
        body: namedVi ? `Trong đó có ${namedVi}. Ôn lại trước khi quên nhé.` : `Ôn lại trước khi quên nhé.`
      },
      {
        title: `Bạn còn nhớ những từ này không?`,
        body: namedVi ? `${namedVi}. Mở app để tự kiểm tra.` : `Có ${dueCount} từ đang chờ bạn ôn.`
      },
      {
        title: `Đến giờ ôn từ rồi`,
        body: `Hôm nay có ${dueCount} thẻ. Bạn làm trước vài thẻ cũng được.`
      },
      {
        title: `Ôn từ vựng: ${dueCount} thẻ`,
        body: `Nhớ lại một từ đúng lúc sắp quên thì sẽ nhớ được lâu hơn.`
      }
    ];

    const templatesEn: Array<{ title: string; body: string }> = [
      {
        title: `${dueCount} card${dueCount > 1 ? 's' : ''} to review today`,
        body: namedEn ? `Including ${namedEn}. Review before you forget.` : `Review before you forget.`
      },
      {
        title: `Do you still remember these words?`,
        body: namedEn ? `${namedEn}. Open the app to check yourself.` : `${dueCount} word${dueCount > 1 ? 's are' : ' is'} waiting for review.`
      },
      {
        title: `Time to review your words`,
        body: `${dueCount} card${dueCount > 1 ? 's' : ''} today. Doing just a few is fine too.`
      },
      {
        title: `Word review: ${dueCount} card${dueCount > 1 ? 's' : ''}`,
        body: `Recalling a word just before you forget it helps you remember it longer.`
      }
    ];

    const templates = isVi ? templatesVi : templatesEn;
    const selected = templates[Math.floor(Math.random() * templates.length)];

    return {
      title: selected.title,
      body: selected.body,
      route: '#collocations',
      category: 'due_cards',
      type: 'due_cards',
      tag: 'srs-review-due'
    };
  }

  /**
   * Streak Protection
   */
  public static getStreakReminderNotification(
    streak: number,
    questsLeft: number = 0,
    locale: Locale = 'en'
  ): NotificationPayload {
    const isVi = locale === 'vi';
    const questNoteVi = questsLeft > 0 ? `Còn ${questsLeft} nhiệm vụ hôm nay.` : 'Hôm nay bạn chưa học bài nào.';
    const questNoteEn = questsLeft > 0 ? `${questsLeft} quest${questsLeft === 1 ? '' : 's'} left today.` : 'You have not studied yet today.';

    const templatesVi: Array<{ title: string; body: string }> = [
      {
        title: `Giữ chuỗi ${streak} ngày nhé`,
        body: `${questNoteVi} Làm một bài trước nửa đêm là giữ được chuỗi.`
      },
      {
        title: `Bạn đã học ${streak} ngày liên tiếp`,
        body: `${questNoteVi} Làm một bài để sang ngày thứ ${streak + 1}.`
      },
      {
        title: `Chuỗi ${streak} ngày sẽ mất sau nửa đêm`,
        body: `${questNoteVi} Một bài ngắn là đủ.`
      },
      {
        title: `Hôm nay bận quá à?`,
        body: `Ôn vài thẻ thôi cũng giữ được chuỗi ${streak} ngày.`
      }
    ];

    const templatesEn: Array<{ title: string; body: string }> = [
      {
        title: `Keep your ${streak}-day streak`,
        body: `${questNoteEn} One exercise before midnight keeps it going.`
      },
      {
        title: `You have studied ${streak} day${streak === 1 ? '' : 's'} in a row`,
        body: `${questNoteEn} Do one exercise to reach day ${streak + 1}.`
      },
      {
        title: `Your ${streak}-day streak ends at midnight`,
        body: `${questNoteEn} One short exercise is enough.`
      },
      {
        title: `Busy day?`,
        body: `Reviewing a few cards is enough to keep your ${streak}-day streak.`
      }
    ];

    const templates = isVi ? templatesVi : templatesEn;
    const selected = templates[Math.floor(Math.random() * templates.length)];

    return {
      title: selected.title,
      body: selected.body,
      route: '#collocations',
      category: 'streak_reminder',
      type: 'streak_reminder',
      tag: 'srs-review-due'
    };
  }

  /**
   * Daily Personalized Reminders (Mistake Vault, Daily Quests, Micro-learning, Time of day)
   */
  public static getDailyReminderNotification(
    ctx: NotificationContext,
    locale: Locale = 'en'
  ): NotificationPayload {
    const isVi = locale === 'vi';
    const level = ctx.level || 1;
    const questsLeft = ctx.questsLeft ?? 0;
    const xpToNext = ctx.xpToNext || 50;
    const streak = ctx.streak || 0;
    const streakNoteVi = streak > 0 ? `, chuỗi ${streak} ngày` : '';
    const streakNoteEn = streak > 0 ? `, ${streak}-day streak` : '';
    const progressLineVi = `Bạn đang ở cấp ${level}${streakNoteVi}. Còn ${xpToNext} XP để lên cấp.`;
    const progressLineEn = `You are at level ${level}${streakNoteEn}. ${xpToNext} XP to the next level.`;

    // 2. Mistake Vault Redemption
    if (ctx.mistakesCount && ctx.mistakesCount > 0) {
      if (isVi) {
        const mistakeOptionsVi = [
          {
            title: `Kho lỗi sai có ${ctx.mistakesCount} lỗi cần ôn`,
            body: `Luyện lại để lần sau không nhầm nữa.`,
            route: '#mistakes'
          },
          {
            title: `Sửa lại ${ctx.mistakesCount} câu bạn từng làm sai`,
            body: `Mỗi lần ôn chỉ vài câu trong Kho lỗi sai.`,
            route: '#mistakes'
          },
          {
            title: `Lần này bạn có làm đúng không?`,
            body: `${ctx.mistakesCount} câu từng làm sai đang chờ bạn thử lại.`,
            route: '#mistakes'
          }
        ];
        const pickedMistake = mistakeOptionsVi[Math.floor(Math.random() * mistakeOptionsVi.length)];
        return {
          title: pickedMistake.title,
          body: pickedMistake.body,
          route: pickedMistake.route,
          category: 'mistakes',
          type: 'daily_reminder',
          tag: 'srs-review-due'
        };
      } else {
        const mistakeOptionsEn = [
          {
            title: `Mistake Vault: ${ctx.mistakesCount} mistake${ctx.mistakesCount > 1 ? 's' : ''} to review`,
            body: `Practice them so you get them right next time.`,
            route: '#mistakes'
          },
          {
            title: `Fix ${ctx.mistakesCount} answer${ctx.mistakesCount > 1 ? 's' : ''} you got wrong`,
            body: `Do a few at a time in your Mistake Vault.`,
            route: '#mistakes'
          },
          {
            title: `Can you get these right this time?`,
            body: `${ctx.mistakesCount} question${ctx.mistakesCount > 1 ? 's' : ''} you missed ${ctx.mistakesCount > 1 ? 'are' : 'is'} ready to try again.`,
            route: '#mistakes'
          }
        ];
        const pickedMistake = mistakeOptionsEn[Math.floor(Math.random() * mistakeOptionsEn.length)];
        return {
          title: pickedMistake.title,
          body: pickedMistake.body,
          route: pickedMistake.route,
          category: 'mistakes',
          type: 'daily_reminder',
          tag: 'srs-review-due'
        };
      }
    }

    // 3. Unfinished Quests & Level Promotion
    if (questsLeft > 0) {
      if (isVi) {
        const questOptionsVi = [
          {
            title: `Còn ${questsLeft} nhiệm vụ hôm nay`,
            body: `Bạn cần thêm ${xpToNext} XP để lên cấp ${level + 1}.`
          },
          {
            title: `Làm nốt nhiệm vụ hôm nay nhé`,
            body: `Còn ${questsLeft} mục. Bạn chọn mục nào dễ làm trước cũng được.`
          },
          {
            title: `Hôm nay học gì?`,
            body: `Bạn còn ${questsLeft} nhiệm vụ trong mục Hôm nay.`
          }
        ];
        const pickedQuest = questOptionsVi[Math.floor(Math.random() * questOptionsVi.length)];
        return {
          title: pickedQuest.title,
          body: pickedQuest.body,
          route: '#collocations',
          category: 'quests',
          type: 'daily_reminder',
          tag: 'srs-review-due'
        };
      } else {
        const questOptionsEn = [
          {
            title: `${questsLeft} quest${questsLeft === 1 ? '' : 's'} left today`,
            body: `You need ${xpToNext} more XP to reach level ${level + 1}.`
          },
          {
            title: `Finish today's quests`,
            body: `${questsLeft} left. Start with the easiest one if you like.`
          },
          {
            title: `What to study today?`,
            body: `You have ${questsLeft} quest${questsLeft === 1 ? '' : 's'} left in Today.`
          }
        ];
        const pickedQuest = questOptionsEn[Math.floor(Math.random() * questOptionsEn.length)];
        return {
          title: pickedQuest.title,
          body: pickedQuest.body,
          route: '#collocations',
          category: 'quests',
          type: 'daily_reminder',
          tag: 'srs-review-due'
        };
      }
    }

    // 4. Time Context & Linguistic Curiosity Catalog
    const currentHour = new Date().getHours();
    const dayOfWeek = new Date().getDay(); // 0 is Sunday, 6 is Saturday
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const generalVi: Array<{ title: string; body: string; route: string }> = [
      {
        title: 'Đến giờ học tiếng Anh rồi',
        body: progressLineVi,
        route: '#collocations'
      },
      {
        title: 'Học một cụm từ mới nhé?',
        body: 'Mở app, chọn một thẻ và đặt một câu với cụm từ đó.',
        route: '#collocations'
      },
      {
        title: 'Chép lại một câu hay',
        body: 'Đọc câu mẫu, ẩn đi rồi viết lại theo trí nhớ.',
        route: '#writing'
      },
      {
        title: 'Luyện nói 4-3-2',
        body: 'Nói về một chủ đề ba lần, mỗi lần ngắn hơn, để bớt ngập ngừng.',
        route: '#speaking'
      },
      {
        title: 'Ôn vài thẻ trước khi ngủ',
        body: 'Bạn thử nhớ nghĩa trước rồi mới lật thẻ nhé.',
        route: '#collocations'
      },
      {
        title: '"Make damage" hay "cause damage"?',
        body: 'Tiếng Anh nói "cause damage". "Damage" không đi với "make".',
        route: '#collocations'
      },
      {
        title: '"Agree with" hay "agree to"?',
        body: 'Đồng ý với ai đó là "agree with". Chấp nhận một đề nghị là "agree to".',
        route: '#collocations'
      },
      {
        title: 'Một cách nói khác cho "big problem"',
        body: 'Nếu là trở ngại không thể vượt qua, bạn có thể viết "an insurmountable obstacle".',
        route: '#collocations'
      },
      {
        title: '"Actually" không phải là "hiện tại"',
        body: '"Actually" nghĩa là "thực ra". Muốn nói "hiện tại", bạn dùng "currently".',
        route: '#collocations'
      },
      {
        title: 'Mở bài luận thế nào cho trang trọng?',
        body: 'Thay cho "Nowadays many people think", bạn thử "It is widely argued that...".',
        route: '#writing'
      },
      {
        title: '"She suggested me to go" sai ở đâu?',
        body: 'Câu đúng là "She suggested that I go". Sau "suggest" không dùng "me to".',
        route: '#writing'
      },
      {
        title: 'Vì sao "first time" nghe như "firs time"?',
        body: 'Khi nói nhanh, âm /t/ ở cuối "first" thường bị lướt mất.',
        route: '#listening'
      },
      {
        title: 'Nghe tiếng Anh trên đường đi',
        body: 'Bật Nghe rảnh tay khi đi bộ hoặc ngồi xe buýt.',
        route: '#collocations'
      },
      {
        title: isWeekend
          ? 'Tuần này bạn học thế nào?'
          : (currentHour < 12
            ? 'Sáng nay học vài từ nhé'
            : (currentHour < 18 ? 'Nghỉ một chút, ôn vài thẻ nhé' : 'Tối nay học một bài ngắn nhé')),
        body: isWeekend
          ? 'Mở phần Tiến độ kỹ năng để xem lại.'
          : 'Vài phút cũng được.',
        route: isWeekend ? '#analytics' : '#collocations'
      }
    ];

    const generalEn: Array<{ title: string; body: string; route: string }> = [
      {
        title: 'Time for some English',
        body: progressLineEn,
        route: '#collocations'
      },
      {
        title: 'Learn one new phrase?',
        body: 'Open the app, pick a card and make a sentence with it.',
        route: '#collocations'
      },
      {
        title: 'Copy a good sentence',
        body: 'Read the model, hide it, then write it again from memory.',
        route: '#writing'
      },
      {
        title: '4-3-2 speaking',
        body: 'Talk about one topic three times, with less time each round, to pause less.',
        route: '#speaking'
      },
      {
        title: 'Review a few cards before bed',
        body: 'Try to remember the meaning before you turn the card over.',
        route: '#collocations'
      },
      {
        title: '"Make damage" or "cause damage"?',
        body: 'English says "cause damage". "Damage" does not go with "make".',
        route: '#collocations'
      },
      {
        title: '"Agree with" or "agree to"?',
        body: 'You agree with a person. You agree to a proposal.',
        route: '#collocations'
      },
      {
        title: 'Another way to say "big problem"',
        body: 'If nobody can get past it, you can write "an insurmountable obstacle".',
        route: '#collocations'
      },
      {
        title: '"Actually" does not mean "now"',
        body: '"Actually" means "in fact". For "now", use "currently".',
        route: '#collocations'
      },
      {
        title: 'How to open a formal essay',
        body: 'Instead of "Nowadays many people think", try "It is widely argued that...".',
        route: '#writing'
      },
      {
        title: 'What is wrong with "She suggested me to go"?',
        body: 'The correct sentence is "She suggested that I go". Do not use "me to" after "suggest".',
        route: '#writing'
      },
      {
        title: 'Why does "first time" sound like "firs time"?',
        body: 'In fast speech, the /t/ at the end of "first" often disappears.',
        route: '#listening'
      },
      {
        title: 'Listen to English on the way',
        body: 'Turn on Hands-free listening while you walk or take the bus.',
        route: '#collocations'
      },
      {
        title: isWeekend
          ? 'How did you do this week?'
          : (currentHour < 12
            ? 'Learn a few words this morning'
            : (currentHour < 18 ? 'Take a break and review a few cards' : 'Do one short lesson tonight')),
        body: isWeekend
          ? 'Open Skill Progress to take a look.'
          : 'A few minutes is enough.',
        route: isWeekend ? '#analytics' : '#collocations'
      }
    ];

    const list = isVi ? generalVi : generalEn;
    const picked = list[Math.floor(Math.random() * list.length)];

    return {
      title: picked.title,
      body: picked.body,
      route: picked.route,
      category: 'daily_reminder',
      type: 'daily_reminder',
      tag: 'srs-review-due'
    };
  }

  /**
   * Common mistakes that come from Vietnamese
   * Instant lock-screen insights that expose direct translation pitfalls.
   */
  public static getL1CuriosityNotification(locale: Locale = 'en'): NotificationPayload {
    const isVi = locale === 'vi';
    const templatesVi = [
      {
        title: 'Ngoài "I\'m fine, thank you" còn cách nào khác?',
        body: 'Khi nói chuyện thân mật, bạn có thể đáp "Not bad, you?" hoặc "Pretty good, thanks".'
      },
      {
        title: 'Vì sao không nói "discuss about"?',
        body: 'Tiếng Việt nói "thảo luận về", nhưng "discuss" đi thẳng với danh từ: "discuss the plan".'
      },
      {
        title: '"In my city have many parks" sai ở đâu?',
        body: 'Để nói ở đâu có cái gì, tiếng Anh dùng "there are": "There are many parks in my city".'
      },
      {
        title: '"Although" có đi với "but" không?',
        body: 'Không. Tiếng Việt nói "mặc dù... nhưng...", còn tiếng Anh chỉ dùng một trong hai từ.'
      },
      {
        title: '"Informations" hay "information"?',
        body: '"Information" không đếm được nên không thêm "s".'
      }
    ];

    const templatesEn = [
      {
        title: 'What else can you say besides "I\'m fine, thank you"?',
        body: 'In casual talk, try "Not bad, you?" or "Pretty good, thanks".'
      },
      {
        title: 'Why not "discuss about"?',
        body: '"Discuss" goes straight to the noun: "discuss the plan".'
      },
      {
        title: 'What is wrong with "In my city have many parks"?',
        body: 'Use "there are" to say what a place has: "There are many parks in my city".'
      },
      {
        title: 'Can "although" go with "but"?',
        body: 'No. English uses only one of them in a sentence.'
      },
      {
        title: '"Informations" or "information"?',
        body: '"Information" is uncountable, so it never takes "s".'
      }
    ];

    const templates = isVi ? templatesVi : templatesEn;
    const selected = templates[Math.floor(Math.random() * templates.length)];

    return {
      title: selected.title,
      body: selected.body,
      route: '#mistakes',
      category: 'curiosity',
      type: 'l1_curiosity',
      tag: 'srs-review-due'
    };
  }

  /**
   * Personal Error Redemption & Revenge Drill Hook
   * Pulls the learner\'s actual recent mistakes into an empowering 15-second challenge.
   */
  public static getRevengeDrillNotification(
    sampleFault: string,
    mistakeCount: number,
    locale: Locale = 'en'
  ): NotificationPayload {
    const isVi = locale === 'vi';
    const cleanWord = sampleFault.length > 25 ? sampleFault.slice(0, 25) + '…' : sampleFault;

    const templatesVi = [
      {
        title: `Thử lại câu này: "${cleanWord}"`,
        body: `Lần trước bạn làm sai. Bạn sửa lại xem sao nhé.`
      },
      {
        title: `${mistakeCount} lỗi đang chờ bạn sửa`,
        body: `Mở Kho lỗi sai để luyện lại vài câu.`
      },
      {
        title: `Bạn sửa được câu này không?`,
        body: `"${cleanWord}"`
      }
    ];

    const templatesEn = [
      {
        title: `Try this one again: "${cleanWord}"`,
        body: `You got it wrong last time. See if you can fix it.`
      },
      {
        title: `${mistakeCount} mistake${mistakeCount > 1 ? 's' : ''} to fix`,
        body: `Open your Mistake Vault and practice a few.`
      },
      {
        title: `Can you fix this sentence?`,
        body: `"${cleanWord}"`
      }
    ];

    const templates = isVi ? templatesVi : templatesEn;
    const selected = templates[Math.floor(Math.random() * templates.length)];

    return {
      title: selected.title,
      body: selected.body,
      route: '#mistakes',
      category: 'mistakes',
      type: 'revenge_drill',
      tag: 'srs-review-due'
    };
  }

  /**
   * Fast curiosity / dynamic hook generator for Android Home Screen Widget.
   */
  public static getWidgetAlertHook(
    ctx: { dueCount: number; streak: number; questsLeft: number; completedQuests?: number; level: number },
    locale: Locale = 'en'
  ): string {
    const isVi = locale === 'vi';

    if (ctx.dueCount > 0) {
      const dueHooksVi = [
        `${ctx.dueCount} thẻ cần ôn • Cấp ${ctx.level}`,
        `${ctx.dueCount} thẻ cần ôn hôm nay`
      ];
      const dueHooksEn = [
        `${ctx.dueCount} to review • Lv.${ctx.level}`,
        `${ctx.dueCount} to review today`
      ];
      const list = isVi ? dueHooksVi : dueHooksEn;
      return list[Math.floor(Math.random() * list.length)];
    }

    if (ctx.streak > 0 && ctx.questsLeft > 0) {
      const done = ctx.completedQuests ?? 0;
      const total = done + ctx.questsLeft;
      const streakHooksVi = [
        `Chuỗi ${ctx.streak} ngày • ${done}/${total}`,
        `Chuỗi ${ctx.streak} ngày • Còn ${ctx.questsLeft} mục`
      ];
      const streakHooksEn = [
        `${ctx.streak}-day streak • ${done}/${total}`,
        `${ctx.streak}-day streak • ${ctx.questsLeft} left`
      ];
      const list = isVi ? streakHooksVi : streakHooksEn;
      return list[Math.floor(Math.random() * list.length)];
    }

    if (ctx.questsLeft > 0) {
      return isVi
        ? `Còn ${ctx.questsLeft} nhiệm vụ • Cấp ${ctx.level}`
        : `${ctx.questsLeft} quests left • Lv.${ctx.level}`;
    }

    const completedHooksVi = [
      `✓ Xong hết bài hôm nay`,
      `Chuỗi ${ctx.streak || 1} ngày • Xong hôm nay`
    ];
    const completedHooksEn = [
      `✓ All tasks done`,
      `${ctx.streak || 1}-day streak • Done today`
    ];
    const list = isVi ? completedHooksVi : completedHooksEn;
    return list[Math.floor(Math.random() * list.length)];
  }

  /**
   * Generates a 1-line curiosity or collocation tip specifically tailored for the widget header or ticker.
   */
  public static getWidgetCuriosityTip(locale: Locale = 'en'): { text: string; kicker: string } {
    const isVi = locale === 'vi';
    const tipsVi = [
      { kicker: 'LỖI HAY GẶP', text: 'Nói "discuss the plan", không nói "discuss about"' },
      { kicker: 'PHÁT ÂM', text: '"Receipt" không đọc /p/, "debt" không đọc /b/' },
      { kicker: 'CHÀO HỎI', text: '"How are you?" có thể đáp "Not bad, you?"' },
      { kicker: 'NGỮ PHÁP', text: 'Đã có "although" thì không dùng "but"' },
      { kicker: 'DANH TỪ', text: '"Information" không thêm "s"' },
      { kicker: 'THÀNH NGỮ', text: '"Break a leg" là lời chúc may mắn' },
      { kicker: 'CỤM TỪ', text: 'Nói "cause damage", không nói "make damage"' },
      { kicker: 'TỪ C2', text: '"Insurmountable obstacle": trở ngại không thể vượt qua' },
      { kicker: 'VIẾT LUẬN', text: 'Mở ý bằng "It is widely argued that..."' },
      { kicker: 'LUYỆN NÓI', text: 'Nói một chủ đề ba lần để bớt "uhm", "ah"' },
      { kicker: 'GIỚI TỪ', text: '"agree with someone" nhưng "agree to a proposal"' },
      { kicker: 'DỄ NHẦM', text: '"Actually" là "thực ra", không phải "hiện tại"' }
    ];
    const tipsEn = [
      { kicker: 'COMMON MISTAKE', text: 'Say "discuss the plan", not "discuss about"' },
      { kicker: 'PRONUNCIATION', text: 'No /p/ in "receipt", no /b/ in "debt"' },
      { kicker: 'GREETINGS', text: '"How are you?" You can say "Not bad, you?"' },
      { kicker: 'GRAMMAR', text: 'With "although", leave out "but"' },
      { kicker: 'NOUNS', text: '"Information" never takes "s"' },
      { kicker: 'IDIOM', text: '"Break a leg" means good luck' },
      { kicker: 'PHRASE', text: 'Say "cause damage", not "make damage"' },
      { kicker: 'C2 WORD', text: '"Insurmountable obstacle": one you cannot get past' },
      { kicker: 'ESSAY', text: 'Try opening with "It is widely argued that..."' },
      { kicker: 'SPEAKING', text: 'Say one topic three times to use fewer "uhm"s' },
      { kicker: 'PREPOSITIONS', text: '"agree with someone" but "agree to a proposal"' },
      { kicker: 'EASY TO MIX UP', text: '"Actually" means "in fact", not "now"' }
    ];
    const list = isVi ? tipsVi : tipsEn;
    return list[Math.floor(Math.random() * list.length)];
  }

  /**
   * The Duolingo-style "Break-Up" circuit breaker.
   * Triggered when reminders are unengaged for 5+ days to subvert psychological reactance.
   */
  public static getDuolingoBreakUpNotification(locale: Locale = 'en'): NotificationPayload {
    const isVi = locale === 'vi';
    return {
      title: isVi ? 'App sẽ tạm ngừng nhắc bạn' : 'We will stop reminding you for now',
      body: isVi
        ? 'Mấy hôm nay bạn chưa mở app. Khi nào muốn học lại, bạn cứ mở lên nhé.'
        : 'You have not opened the app for a few days. Come back whenever you like.',
      route: '#vocab',
      category: 'daily_reminder',
      type: 'break_up',
      tag: 'app-breakup'
    };
  }

  /**
   * Day 0 Onboarding Re-engagement hooks (+2h activation triage, +6h leisure reset).
   */
  public static getDayZeroOnboardingNotification(windowSlot: '2h' | '6h', locale: Locale = 'en'): NotificationPayload {
    const isVi = locale === 'vi';
    if (windowSlot === '2h') {
      return {
        title: isVi ? 'Bạn có một phút không?' : 'Got a minute?',
        body: isVi
          ? 'Học thử một cụm từ tiếng Anh nhé.'
          : 'Try learning one English phrase.',
        route: '#collocations',
        category: 'daily_reminder',
        type: 'day0_triage',
        tag: 'onboarding-d0'
      };
    } else {
      return {
        title: isVi ? 'Tối nay học vài phút nhé' : 'A few minutes tonight?',
        body: isVi
          ? 'Thử một cụm từ dễ nhầm xem bạn có đoán đúng không.'
          : 'Try one tricky phrase and see if you guess right.',
        route: '#collocations',
        category: 'daily_reminder',
        type: 'day0_evening',
        tag: 'onboarding-d0'
      };
    }
  }

  /**
   * Circadian habit-anchored prompts: morning espresso, lunch reset, evening streak save, midnight emergency.
   */
  public static getCircadianPromptNotification(
    slot: 'morning' | 'lunch' | 'evening' | 'midnight',
    streak: number = 1,
    locale: Locale = 'en'
  ): NotificationPayload {
    const isVi = locale === 'vi';
    switch (slot) {
      case 'morning':
        return {
          title: isVi ? 'Sáng nay học 5 từ nhé' : '5 words this morning',
          body: isVi
            ? 'Mất vài phút, trước khi bạn bắt đầu bận.'
            : 'It takes a few minutes, before your day gets busy.',
          route: '#collocations',
          category: 'time_context',
          type: 'circadian_morning',
          tag: 'circadian-habit'
        };
      case 'lunch':
        return {
          title: isVi ? 'Giờ nghỉ trưa, học 3 cụm từ nhé' : '3 phrases at lunch?',
          body: isVi
            ? 'Lướt vài thẻ rồi nghỉ tiếp.'
            : 'Go through a few cards, then get back to your break.',
          route: '#collocations',
          category: 'time_context',
          type: 'circadian_lunch',
          tag: 'circadian-habit'
        };
      case 'evening':
        return {
          title: isVi ? `Giữ chuỗi ${streak} ngày nhé` : `Keep your ${streak}-day streak`,
          body: isVi
            ? 'Ôn vài thẻ tối nay là giữ được chuỗi.'
            : 'Review a few cards tonight to keep it going.',
          route: '#habits',
          category: 'streak_reminder',
          type: 'circadian_evening',
          tag: 'streak-defense'
        };
      case 'midnight':
      default:
        return {
          title: isVi ? `Còn 90 phút để giữ chuỗi ${streak} ngày` : `90 minutes left to keep your streak`,
          body: isVi
            ? 'Qua nửa đêm chuỗi sẽ về 0. Một bài ngắn là đủ.'
            : `Your ${streak}-day streak ends at midnight. One short exercise is enough.`,
          route: '#habits',
          category: 'streak_reminder',
          type: 'circadian_midnight',
          tag: 'streak-emergency'
        };
    }
  }

  /**
   * Micro-commitment hook for lowest friction re-entry (BJ Fogg Tiny Habits).
   */
  public static getMicroCommitmentNotification(targetWord: string = 'ubiquitous', locale: Locale = 'en'): NotificationPayload {
    const isVi = locale === 'vi';
    const safeWord = targetWord.length > 12 ? targetWord.slice(0, 12) + '...' : targetWord;
    return {
      title: isVi ? `Bạn có biết từ "${safeWord}"?` : `Do you know "${safeWord}"?`,
      body: isVi
        ? 'Xem nghĩa và cách dùng trong câu.'
        : 'See what it means and how to use it.',
      route: '#collocations',
      category: 'curiosity',
      type: 'micro_commitment',
      tag: 'micro-drill'
    };
  }

  /**
   * A phrase that is easy to misuse.
   */
  public static getCuriosityTrapNotification(locale: Locale = 'en'): NotificationPayload {
    const isVi = locale === 'vi';
    return {
      title: isVi ? '"On the contrary" hay bị dùng nhầm' : '"On the contrary" is easy to misuse',
      body: isVi
        ? 'Cụm này dùng để bác lại một ý. Muốn so sánh hai điều, bạn dùng "in contrast".'
        : 'Use it to disagree with an idea. To compare two things, use "in contrast".',
      route: '#writing',
      category: 'curiosity',
      type: 'curiosity_trap',
      tag: 'curiosity-trap'
    };
  }
}
