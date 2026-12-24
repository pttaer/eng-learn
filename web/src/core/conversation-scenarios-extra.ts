import type { RoleplayScenario } from './conversation-partner-engine';

/** Everyday, workplace and academic conversations added to the first eighteen. */
export const EXTRA_ROLEPLAY_SCENARIOS: RoleplayScenario[] = [
  {
    "id": "a1-taxi",
    "cefrLevel": "A1",
    "title": "Taking a Taxi",
    "setting": "Outside the airport in a new city. You have a big bag, and you want to go to the Park Hotel.",
    "partnerRole": "Taxi Driver",
    "learnerRole": "Passenger",
    "learnerGoal": "Say where you are going, ask about the price, and say what you want when there is a problem.",
    "phraseBox": [
      "I'd like to go to the Park Hotel.",
      "How much is it?",
      "It's my first time here.",
      "My bag is very heavy.",
      "Can we go another way?"
    ],
    "maxTurns": 4,
    "openingPartnerLine": "Hello! It's so hot today! Where are you going?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "hotel",
          "park",
          "go",
          "going",
          "please",
          "hello",
          "street",
          "centre",
          "city",
          "want",
          "like",
          "take",
          "how much"
        ],
        "partnerReply": "No problem! Let me help you first. Is this your bag?",
        "coachTip": "A short answer is fine: Yes, it is. Thank you!",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost"
            ],
            "reply": "About fifteen dollars. Let me help you. Is this your bag?",
            "coachTip": "A short answer is fine: Yes, it is. Thank you!"
          },
          {
            "condition": [
              "hotel"
            ],
            "reply": "Ah, that's a nice hotel! Let me help you. Is this your bag?",
            "coachTip": "A short answer is fine: Yes, it is. Thank you!"
          }
        ],
        "recasts": {
          "i want go": "I'd like to go to the Park Hotel"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "yes",
          "no",
          "bag",
          "mine",
          "thank",
          "thanks",
          "heavy",
          "big",
          "black",
          "please",
          "ok",
          "okay",
          "it is",
          "how much"
        ],
        "partnerReply": "OK, good. It's about twenty minutes, all right?",
        "coachTip": "Say OK, or ask a question: How much is it?",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost"
            ],
            "reply": "About fifteen dollars. And it's twenty minutes, all right?",
            "coachTip": "Say: That's OK. Or: That's fine, thank you."
          },
          {
            "condition": [
              "heavy",
              "careful"
            ],
            "reply": "That's OK, I'm strong! It's about twenty minutes, all right?",
            "coachTip": "Say OK, or ask a question: How much is it?"
          },
          {
            "condition": "negative",
            "reply": "Oh, sorry, my mistake! It's about twenty minutes, all right?",
            "coachTip": "Say OK, or ask a question: How much is it?"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "no",
          "first",
          "time",
          "holiday",
          "work",
          "live",
          "visit",
          "friend",
          "ok",
          "okay",
          "thank",
          "nice",
          "how much"
        ],
        "partnerReply": "Ah, OK. Oh no, this road is closed! Can you walk from here?",
        "coachTip": "Say yes or no, then say why: No, sorry. My bag is heavy.",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost"
            ],
            "reply": "About fifteen dollars. Oh no, this road is closed! Can you walk from here?",
            "coachTip": "Say yes or no, then say why: No, sorry. My bag is heavy."
          },
          {
            "condition": [
              "second time",
              "third time",
              "live here",
              "every year",
              "last year",
              "before",
              "many times",
              "often",
              "not my first",
              "isn't my first",
              "not the first"
            ],
            "reply": "Welcome back! Oh no, this road is closed! Can you walk from here?",
            "coachTip": "Say yes or no, then say why: No, sorry. My bag is heavy."
          },
          {
            "condition": [
              "first",
              "holiday",
              "visit",
              "friend",
              "family",
              "work",
              "study"
            ],
            "reply": "Nice, welcome! Oh no, this road is closed! Can you walk from here?",
            "coachTip": "Say yes or no, then say why: No, sorry. My bag is heavy."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "no",
          "ok",
          "okay",
          "walk",
          "far",
          "heavy",
          "bag",
          "another",
          "wait",
          "how much",
          "card",
          "thank",
          "problem"
        ],
        "partnerReply": "OK, thank you! It's fifteen dollars, cash or card. Enjoy your stay!",
        "coachTip": "Say goodbye with a smile: Thank you! Have a nice day!",
        "branches": [
          {
            "condition": [
              "another",
              "other way",
              "other road",
              "heavy",
              "tired",
              "hot",
              "wait",
              "drive",
              "too far",
              "very far",
              "so far",
              "big bag",
              "is big"
            ],
            "reply": "No problem, I know a small street! Here we are. Fifteen dollars, please. Goodbye!",
            "coachTip": "Say goodbye with a smile: Thank you! Have a nice day!"
          },
          {
            "condition": [
              "far",
              "where",
              "how long",
              "minutes",
              "which"
            ],
            "reply": "It's very near! Go left at the bank. Fifteen dollars, please. Enjoy your stay!",
            "coachTip": "Say the way back to check it: Left at the bank. Thank you!"
          },
          {
            "condition": "negative",
            "reply": "That's OK, we can go another way. Here we are! Fifteen dollars, please. Goodbye!",
            "coachTip": "Say goodbye with a smile: Thank you! Have a nice day!"
          }
        ],
        "recasts": {
          "my bag very heavy": "My bag is very heavy"
        }
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "a1-taxi-surprise-1",
        "question": "Is this your first time here?",
        "coachTip": "Say a little more than yes or no: Yes, it is. I'm on holiday.",
        "contextHint": "The driver wants to chat"
      }
    ]
  },
  {
    "id": "a1-lost-phone",
    "cefrLevel": "A1",
    "title": "Where Is My Phone?",
    "setting": "Early morning in the flat you share with a friend. You are late for work, and you can't find your phone.",
    "partnerRole": "Flatmate",
    "learnerRole": "Flatmate",
    "learnerGoal": "Say what you can't find, say where you usually put it, and thank your friend.",
    "phraseBox": [
      "I can't find my phone.",
      "It's usually on the table.",
      "Can you call my number?",
      "I'm not sure.",
      "That's my phone!",
      "Thank you so much!"
    ],
    "maxTurns": 4,
    "openingPartnerLine": "Hey, you're still here! What are you looking for?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "phone",
          "mobile",
          "find",
          "looking",
          "lost",
          "where",
          "help",
          "call",
          "see",
          "seen",
          "late",
          "know"
        ],
        "partnerReply": "Oh no! OK, let's look together. Where do you usually put it?",
        "coachTip": "Use in, on or under: On the table. In my bag.",
        "branches": [
          {
            "condition": [
              "call",
              "ring"
            ],
            "reply": "Sure, I can call it. But where do you usually put it?",
            "coachTip": "Use in, on or under: On the table. In my bag."
          },
          {
            "condition": [
              "phone",
              "mobile"
            ],
            "reply": "Your phone! Oh no, not again! Where do you usually put it?",
            "coachTip": "Use in, on or under: On the table. In my bag."
          },
          {
            "condition": [
              "late",
              "help",
              "hurry"
            ],
            "reply": "Don't worry, I can help you! Where do you usually put it?",
            "coachTip": "Use in, on or under: On the table. In my bag."
          }
        ],
        "recasts": {
          "i'm finding my phone": "I'm looking for my phone",
          "i am finding my phone": "I'm looking for my phone"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "table",
          "bag",
          "bed",
          "desk",
          "room",
          "kitchen",
          "sofa",
          "pocket",
          "under",
          "next to",
          "know",
          "call",
          "usually",
          "here"
        ],
        "partnerReply": "Hmm, I can't see it. Let me call it, OK?",
        "coachTip": "Say: Good idea! Or: Yes, please.",
        "branches": [
          {
            "condition": [
              "call",
              "ring",
              "number"
            ],
            "reply": "Good idea! I'm calling it now, OK?",
            "coachTip": "Say: Thank you! Or: Great, thanks."
          },
          {
            "condition": [
              "bag",
              "pocket",
              "jacket",
              "coat",
              "backpack"
            ],
            "reply": "Hmm, look in there again. Let me call it, OK?",
            "coachTip": "Say: Good idea! Or: Yes, please."
          },
          {
            "condition": [
              "table",
              "desk",
              "bed",
              "bedroom",
              "room",
              "sofa",
              "kitchen",
              "chair"
            ],
            "reply": "I can see your keys there, but no phone. Let me call it, OK?",
            "coachTip": "Say: Good idea! Or: Yes, please."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "no",
          "sound",
          "off",
          "it's on",
          "it is",
          "silent",
          "know",
          "sure",
          "think",
          "ok",
          "okay",
          "please",
          "thank"
        ],
        "partnerReply": "I can't hear it. Wait, there's a phone in the fridge! Is it yours?",
        "coachTip": "Say: Yes, it's mine! Thank you so much!",
        "branches": [
          {
            "condition": [
              "off",
              "silent",
              "no sound",
              "battery",
              "it isn't",
              "it's not"
            ],
            "reply": "Oh no! Wait, look! There's a phone in the fridge! Is it yours?",
            "coachTip": "Say: Yes, it's mine! Thank you so much!"
          },
          {
            "condition": "affirmative",
            "reply": "Listen! I can hear something in the fridge! Is that your phone?",
            "coachTip": "Say: Yes, it's mine! Thank you so much!"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "mine",
          "my phone",
          "thank",
          "fridge",
          "no",
          "great",
          "wow",
          "sorry",
          "why",
          "how",
          "oh",
          "late",
          "bye"
        ],
        "partnerReply": "Ha ha, you're so funny! Now go, you're late. Have a nice day!",
        "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?",
        "branches": [
          {
            "condition": [
              "not mine",
              "isn't mine",
              "not my",
              "isn't my",
              "it isn't",
              "it's not"
            ],
            "reply": "Oh, then it's mine! And yours is here, next to the milk. Bye!",
            "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?"
          },
          {
            "condition": [
              "why",
              "how",
              "what"
            ],
            "reply": "I don't know! Maybe you were very hungry. Now go, you're late. Bye!",
            "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?"
          },
          {
            "condition": [
              "thank"
            ],
            "reply": "You're welcome! Now go, you're very late. Have a nice day!",
            "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?"
          },
          {
            "condition": [
              "yes",
              "yeah",
              "it's mine",
              "it is mine",
              "that's mine",
              "is my phone"
            ],
            "reply": "Ha ha, you're so funny! Now go, you're late. Have a nice day!",
            "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?"
          },
          {
            "condition": "negative",
            "reply": "Oh, then it's mine! And yours is here, next to the milk. Bye!",
            "coachTip": "Mine and yours are small but useful words: It's mine. Is it yours?"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "a1-lost-phone-surprise-1",
        "question": "Is the sound on?",
        "coachTip": "You can say: Yes, it is. Or: No, it's off. Or: I'm not sure.",
        "contextHint": "A quick question about the phone"
      }
    ]
  },
  {
    "id": "a2-clothes",
    "cefrLevel": "A2",
    "title": "Trying On a Jacket",
    "setting": "A small clothes shop on Saturday afternoon. You are looking at a black jacket.",
    "partnerRole": "Shop Assistant",
    "learnerRole": "Customer",
    "learnerGoal": "Try on a jacket, say how it fits, and decide what to do when the shop does not have what you want.",
    "phraseBox": [
      "Can I try this on?",
      "How much is it?",
      "It's a bit too small.",
      "Do you have a bigger one?",
      "Green isn't really my colour.",
      "I'll think about it."
    ],
    "maxTurns": 4,
    "openingPartnerLine": "Hi there! Oh, I love that jacket. Would you like to try it on?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "yes",
          "try",
          "please",
          "size",
          "small",
          "medium",
          "large",
          "how much",
          "like",
          "looking",
          "no",
          "thank",
          "sure",
          "okay"
        ],
        "partnerReply": "No problem. Here, put it on. There's a mirror just there. How does it feel?",
        "coachTip": "Use a bit or too: It's a bit long. It's too small.",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost",
              "expensive",
              "cheap"
            ],
            "reply": "It's forty-five pounds. Here, put it on first. The mirror's just there. How does it feel?",
            "coachTip": "Use a bit or too: It's a bit long. It's too small."
          },
          {
            "condition": [
              "size",
              "small",
              "medium",
              "large",
              "bigger"
            ],
            "reply": "I think this one's about right for you. Here, put it on. How does it feel?",
            "coachTip": "Use a bit or too: It's a bit long. It's too small."
          },
          {
            "condition": "negative",
            "reply": "That's fine, no pressure! But put it on, just for fun. How does it feel?",
            "coachTip": "Use a bit or too: It's a bit long. It's too small."
          }
        ]
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "small",
          "big",
          "tight",
          "long",
          "short",
          "good",
          "great",
          "nice",
          "perfect",
          "comfortable",
          "warm",
          "size",
          "bigger",
          "smaller"
        ],
        "partnerReply": "OK, let me see. Shall I look for another one in the back?",
        "coachTip": "Say: Yes, please. Or say your size: A medium, please.",
        "branches": [
          {
            "condition": [
              "too small",
              "bit small",
              "little small",
              "very small",
              "so small",
              "it's small",
              "is small",
              "tight",
              "too short",
              "bigger",
              "not big enough"
            ],
            "reply": "Yes, it does look a bit tight. Shall I look for a bigger one?",
            "coachTip": "Say: Yes, please. Or say your size: A medium, please."
          },
          {
            "condition": [
              "too big",
              "bit big",
              "little big",
              "very big",
              "so big",
              "it's big",
              "is big",
              "too large",
              "too long",
              "bit long",
              "loose",
              "smaller"
            ],
            "reply": "Ha, yes, there's room for two in there! Shall I look for a smaller one?",
            "coachTip": "Say: Yes, please. Or say your size: A medium, please."
          },
          {
            "condition": "negative",
            "reply": "Hmm, maybe it's not the right one. Shall I look for something else?",
            "coachTip": "Say: Yes, please. Or say your size: A medium, please."
          },
          {
            "condition": [
              "perfect",
              "great",
              "good",
              "nice",
              "love",
              "like it",
              "comfortable",
              "fits",
              "fine",
              "warm",
              "beautiful"
            ],
            "reply": "It looks great on you! Oh, but it's missing a button. Shall I find you another one?",
            "coachTip": "Say: Yes, please. Or say your size: A medium, please."
          }
        ],
        "recasts": {
          "jacket too small": "The jacket is too small",
          "i very like it": "I really like it"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "please",
          "black",
          "blue",
          "colour",
          "color",
          "bigger",
          "smaller",
          "size",
          "medium",
          "different",
          "same",
          "no",
          "thank"
        ],
        "partnerReply": "Right, good news and bad news! I've found one, but it's green. Do you want to try it?",
        "coachTip": "Not sure? Try: Can I see it first? Or: Green isn't really my colour.",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost"
            ],
            "reply": "They're all forty-five pounds. I've found one, but it's green! Do you want to try it?",
            "coachTip": "Not sure? Try: Can I see it first? Or: Green isn't really my colour."
          },
          {
            "condition": [
              "green"
            ],
            "reply": "Funny you say green! It's the only one we've got. Do you want to try it?",
            "coachTip": "Not sure? Try: Can I see it first? Or: Green isn't really my colour."
          },
          {
            "condition": [
              "black",
              "dark",
              "same"
            ],
            "reply": "Sorry, we've sold all the other black ones! But I've found a green one. Do you want to try it?",
            "coachTip": "Not sure? Try: Can I see it first? Or: Green isn't really my colour."
          },
          {
            "condition": "negative",
            "reply": "No problem! But look, I've found one in green. Do you want to try it?",
            "coachTip": "Not sure? Try: Can I see it first? Or: Green isn't really my colour."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "no",
          "try",
          "green",
          "please",
          "thank",
          "think",
          "take",
          "like",
          "how much",
          "black",
          "sure",
          "ok",
          "colour"
        ],
        "partnerReply": "Great, here you are! I'll be at the desk if you need anything. Have a lovely weekend!",
        "coachTip": "To leave a shop politely, say: Thanks for your help. I'll think about it.",
        "branches": [
          {
            "condition": [
              "how much",
              "price",
              "cost",
              "cheaper",
              "discount"
            ],
            "reply": "It's forty-five pounds, but I can do forty for the green one. Have a think, and enjoy your weekend!",
            "coachTip": "To leave a shop politely, say: Thanks for your help. I'll think about it."
          },
          {
            "condition": [
              "think about",
              "maybe",
              "later",
              "come back",
              "not sure"
            ],
            "reply": "Of course, have a think! We're open until six, and I'll keep it at the desk for you.",
            "coachTip": "To leave a shop politely, say: Thanks for your help. I'll think about it."
          },
          {
            "condition": [
              "black",
              "when",
              "blue",
              "other colour",
              "another colour"
            ],
            "reply": "We'll have black ones and other colours on Tuesday. Come and see us then. Have a lovely weekend!",
            "coachTip": "To leave a shop politely, say: Thanks for your help. I'll think about it."
          },
          {
            "condition": "negative",
            "reply": "That's OK, green isn't for everyone! We get new jackets on Tuesday, so come back and see us.",
            "coachTip": "To leave a shop politely, say: Thanks for your help. I'll think about it."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "a2-clothes-surprise-1",
        "question": "Or would you like a different colour?",
        "coachTip": "Choose one and say please: A bigger one in black, please.",
        "contextHint": "The shop assistant gives you another choice"
      }
    ]
  },
  {
    "id": "a2-train",
    "cefrLevel": "A2",
    "title": "Buying a Train Ticket",
    "setting": "The ticket desk at a station in England. It is half past nine, and you want the ten o'clock train to London.",
    "partnerRole": "Ticket Clerk",
    "learnerRole": "Traveller",
    "learnerGoal": "Buy a ticket, answer the questions, and decide what to do when your train is cancelled.",
    "phraseBox": [
      "I'd like a ticket to London.",
      "A return ticket please.",
      "Is there another train?",
      "Is there a bus?",
      "How long does it take?",
      "Which platform is it?"
    ],
    "maxTurns": 4,
    "openingPartnerLine": "Good morning! Sorry about the queue. Where would you like to go?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "london",
          "ticket",
          "train",
          "go",
          "please",
          "return",
          "single",
          "one",
          "two",
          "like",
          "want",
          "ten",
          "next",
          "how much"
        ],
        "partnerReply": "No problem. Would you like a single or a return?",
        "coachTip": "A single is one way. A return is there and back.",
        "branches": [
          {
            "condition": [
              "return",
              "round trip",
              "come back",
              "coming back"
            ],
            "reply": "A return, no problem. Would you like a seat by the window?",
            "coachTip": "Say: Yes, please. Or: No, thanks. Any seat is fine."
          },
          {
            "condition": [
              "single",
              "one way",
              "one-way"
            ],
            "reply": "A single, no problem. Would you like to sit by the window?",
            "coachTip": "Say: Yes, please. Or: No, thanks. Any seat is fine."
          },
          {
            "condition": [
              "how much",
              "price",
              "cost"
            ],
            "reply": "That depends. Would you like a single or a return?",
            "coachTip": "A single is one way. A return is there and back."
          }
        ],
        "recasts": {
          "i want buy": "I'd like to buy a ticket to London",
          "two ticket to": "Two tickets to London"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "return",
          "single",
          "one way",
          "please",
          "yes",
          "no",
          "window",
          "back",
          "today",
          "tomorrow",
          "sunday",
          "difference",
          "fine",
          "ticket"
        ],
        "partnerReply": "OK, one moment. Let me check the trains for you, all right?",
        "coachTip": "A short, friendly answer is fine: That's great, thank you.",
        "branches": [
          {
            "condition": [
              "difference",
              "mean",
              "what is",
              "what's",
              "understand"
            ],
            "reply": "A return is there and back, so you can come home too! Let me check the trains, all right?",
            "coachTip": "A short, friendly answer is fine: That's great, thank you."
          },
          {
            "condition": [
              "return",
              "back",
              "both ways",
              "round trip"
            ],
            "reply": "A return, lovely. Let me check the trains for you, all right?",
            "coachTip": "A short, friendly answer is fine: That's great, thank you."
          },
          {
            "condition": [
              "single",
              "one way",
              "one-way"
            ],
            "reply": "Just a single, OK. Let me check the trains for you, all right?",
            "coachTip": "A short, friendly answer is fine: That's great, thank you."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "no",
          "student",
          "card",
          "here",
          "have",
          "haven't",
          "ok",
          "okay",
          "thank",
          "train",
          "wait",
          "sure",
          "cheap"
        ],
        "partnerReply": "OK, thanks. Oh dear, I'm sorry. The ten o'clock train is cancelled. Can you wait until eleven?",
        "coachTip": "Say if it's OK or not: That's fine. Or: Is there a bus?",
        "branches": [
          {
            "condition": [
              "cheap",
              "how much",
              "price",
              "cost",
              "discount"
            ],
            "reply": "Later trains are a bit cheaper. Oh, I'm sorry, the ten o'clock's cancelled! Can you wait until eleven?",
            "coachTip": "Say if it's OK or not: That's fine. Or: Is there a bus?"
          },
          {
            "condition": "negative",
            "reply": "No problem. Oh dear, I'm sorry. The ten o'clock train is cancelled. Can you wait until eleven?",
            "coachTip": "Say if it's OK or not: That's fine. Or: Is there a bus?"
          },
          {
            "condition": [
              "student",
              "here it is",
              "here you are",
              "here's",
              "i have one"
            ],
            "reply": "Lovely, that makes it cheaper. Oh, I'm sorry, the ten o'clock's cancelled! Can you wait until eleven?",
            "coachTip": "Say if it's OK or not: That's fine. Or: Is there a bus?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "no",
          "wait",
          "eleven",
          "bus",
          "another",
          "train",
          "fine",
          "ok",
          "late",
          "meeting",
          "platform",
          "how much",
          "how long"
        ],
        "partnerReply": "OK, that's eighteen pounds, please, and it's platform two. Have a good trip, and sorry again!",
        "coachTip": "Good questions at any station: Which platform is it? How long does it take?",
        "branches": [
          {
            "condition": [
              "bus",
              "another",
              "earlier",
              "faster",
              "other train",
              "meeting",
              "too late",
              "i'm late",
              "be late",
              "hurry"
            ],
            "reply": "There are no trains before eleven, but there's a bus at quarter past ten, just outside. Good luck!",
            "coachTip": "Good questions at any station: Which platform is it? How long does it take?"
          },
          {
            "condition": [
              "platform",
              "where",
              "how long",
              "how much",
              "price",
              "arrive"
            ],
            "reply": "It's platform two, it takes an hour, and it's eighteen pounds, please. Have a good trip!",
            "coachTip": "Good questions at any station: Which platform is it? How long does it take?"
          },
          {
            "condition": [
              "don't mind",
              "can wait",
              "i'll wait",
              "not in a hurry"
            ],
            "reply": "Thank you for being so nice about it! It's eighteen pounds, and it's platform two. Have a good trip!",
            "coachTip": "Good questions at any station: Which platform is it? How long does it take?"
          },
          {
            "condition": "negative",
            "reply": "I understand. Then try the bus. It leaves at quarter past ten, just outside. Sorry again, and good luck!",
            "coachTip": "Good questions at any station: Which platform is it? How long does it take?"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "a2-train-surprise-1",
        "question": "Oh, have you got a student card?",
        "coachTip": "Say a little more than no: No, I haven't. Are there any cheap tickets?",
        "contextHint": "Students often pay less"
      }
    ]
  },
  {
    "id": "a2-noise",
    "cefrLevel": "A2",
    "title": "The Noisy Neighbour",
    "setting": "Ten o'clock at night. There is loud music next door, and you have to get up early tomorrow. You knock on the door.",
    "partnerRole": "Neighbour",
    "learnerRole": "Tired Neighbour",
    "learnerGoal": "Say politely that the music is too loud, explain why it is a problem, and agree on what to do.",
    "phraseBox": [
      "Sorry to bother you.",
      "The music is a bit loud.",
      "Could you turn it down?",
      "I have to get up early tomorrow.",
      "One more song is fine.",
      "I really need to sleep."
    ],
    "maxTurns": 4,
    "openingPartnerLine": "Oh, hi! It's late! Is everything OK next door?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "music",
          "loud",
          "noise",
          "noisy",
          "sleep",
          "sorry",
          "turn",
          "quiet",
          "hear",
          "late",
          "tomorrow",
          "please",
          "early",
          "bother"
        ],
        "partnerReply": "Oh dear, is our music too loud?",
        "coachTip": "Say why it's a problem: Yes, I can hear it in my bedroom.",
        "branches": [
          {
            "condition": [
              "sleep",
              "wake",
              "tired",
              "baby",
              "exam"
            ],
            "reply": "Oh no, I'm so sorry! I didn't think about that. Is it really that loud?",
            "coachTip": "Say why it's a problem: Yes, I can hear it in my bedroom."
          },
          {
            "condition": [
              "music",
              "loud",
              "noise",
              "noisy",
              "turn",
              "quiet",
              "hear"
            ],
            "reply": "Oh, I'm so sorry! I didn't know. Is it really that loud?",
            "coachTip": "Say why it's a problem: Yes, I can hear it in my bedroom."
          }
        ],
        "recasts": {
          "the music very loud": "The music is very loud"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "yes",
          "loud",
          "hear",
          "bedroom",
          "sleep",
          "little",
          "bit",
          "turn",
          "work",
          "early",
          "tomorrow",
          "please",
          "can't",
          "very"
        ],
        "partnerReply": "Oh dear, sorry! It's my daughter. She's got a school concert tomorrow. I'll talk to her, OK?",
        "coachTip": "Say thank you, or ask for a time: Can she stop at half past ten?",
        "branches": [
          {
            "condition": [
              "turn",
              "stop",
              "quiet",
              "lower"
            ],
            "reply": "Of course! It's my daughter. She's got a school concert tomorrow. I'll talk to her, OK?",
            "coachTip": "Say thank you, or ask for a time: Can she stop at half past ten?"
          },
          {
            "condition": [
              "sleep",
              "early",
              "work",
              "tomorrow",
              "tired",
              "exam",
              "baby",
              "bedroom"
            ],
            "reply": "Oh, poor you! It's my daughter. She's got a school concert tomorrow. I'll talk to her, OK?",
            "coachTip": "Say thank you, or ask for a time: Can she stop at half past ten?"
          },
          {
            "condition": [
              "a little",
              "a bit",
              "not very",
              "not too",
              "not so",
              "no",
              "it's ok",
              "it's okay",
              "it's fine"
            ],
            "reply": "You're very polite! It's my daughter. She's got a school concert tomorrow. I'll talk to her, OK?",
            "coachTip": "Say thank you, or ask for a time: Can she stop at half past ten?"
          }
        ],
        "recasts": {
          "i can't to sleep": "I can't sleep"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "no",
          "song",
          "nice",
          "beautiful",
          "like",
          "late",
          "thank",
          "good",
          "ok",
          "okay",
          "music",
          "concert",
          "stop"
        ],
        "partnerReply": "Thanks for telling me. Can she just finish this song, very quietly?",
        "coachTip": "You can say no kindly: I'm sorry, but I really need to sleep.",
        "branches": [
          {
            "condition": [
              "stop at",
              "stop in",
              "half past",
              "o'clock",
              "minutes"
            ],
            "reply": "That sounds fair. Can she just finish this song, very quietly?",
            "coachTip": "You can say no kindly: I'm sorry, but I really need to sleep."
          },
          {
            "condition": "negative",
            "reply": "Ha, that's honest! Can she just finish this song, very quietly?",
            "coachTip": "You can say no kindly: I'm sorry, but I really need to sleep."
          },
          {
            "condition": [
              "nice",
              "beautiful",
              "love",
              "good",
              "great",
              "luck",
              "like it"
            ],
            "reply": "Ah, thank you, I'll tell her! Can she just finish this song, very quietly?",
            "coachTip": "You can say no kindly: I'm sorry, but I really need to sleep."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "no",
          "ok",
          "okay",
          "fine",
          "one",
          "song",
          "sorry",
          "sleep",
          "tomorrow",
          "please",
          "thank",
          "sure",
          "quiet"
        ],
        "partnerReply": "Just this song, and then bed, I promise. Sorry again, and good night!",
        "coachTip": "To sound polite, use a bit: It's a bit loud. It's a bit late.",
        "branches": [
          {
            "condition": [
              "yes",
              "yeah",
              "of course",
              "no problem",
              "one song",
              "one more",
              "ok but",
              "ok, but",
              "okay but",
              "okay, but"
            ],
            "reply": "Thank you, you're very kind! One song, and then bed. Good night!",
            "coachTip": "To sound polite, use a bit: It's a bit loud. It's a bit late."
          },
          {
            "condition": [
              "it tomorrow",
              "practise tomorrow",
              "play tomorrow"
            ],
            "reply": "Good idea. She can finish it at breakfast! Good night, and sorry again!",
            "coachTip": "To sound polite, use a bit: It's a bit loud. It's a bit late."
          },
          {
            "condition": [
              "window",
              "door",
              "headphones"
            ],
            "reply": "Good idea, I'll do that now. Thanks for being so nice about it. Good night!",
            "coachTip": "To sound polite, use a bit: It's a bit loud. It's a bit late."
          },
          {
            "condition": [
              "no",
              "not",
              "can't",
              "don't",
              "sorry",
              "sleep",
              "early",
              "get up",
              "late",
              "tired",
              "stop"
            ],
            "reply": "You're right, it's too late. She can finish it in the morning. Good night, and sorry again!",
            "coachTip": "To sound polite, use a bit: It's a bit loud. It's a bit late."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "a2-noise-surprise-1",
        "question": "Do you like the song?",
        "coachTip": "Be kind but honest: It's a nice song, but it's very late.",
        "contextHint": "The neighbour is a proud parent"
      }
    ]
  },
  {
    "id": "b1-lost-card",
    "cefrLevel": "B1",
    "title": "Losing Your Bank Card",
    "setting": "On the phone with your bank on a Saturday afternoon. You can't find your card anywhere.",
    "partnerRole": "Bank Assistant",
    "learnerRole": "Customer",
    "learnerGoal": "Report a lost card, answer security questions, and arrange a new one.",
    "phraseBox": [
      "I think I've lost my card.",
      "The last time I used it was ...",
      "That payment wasn't me.",
      "How long will the new one take?",
      "Is there a quicker way?"
    ],
    "maxTurns": 5,
    "openingPartnerLine": "Good afternoon, Riverside Bank, Grace speaking. How can I help you?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "lost",
          "card",
          "missing",
          "stolen",
          "find",
          "bank",
          "wallet",
          "left",
          "block",
          "help",
          "think",
          "stop",
          "new"
        ],
        "partnerReply": "OK, I can help you with that. First, can I take your full name, please?",
        "coachTip": "Say your name slowly and spell it: Nguyen, that's N-G-U-Y-E-N.",
        "branches": [
          {
            "condition": [
              "my name"
            ],
            "reply": "Hello, and don't worry, I can help. Could you spell your surname for me, please?",
            "coachTip": "Say your name slowly and spell it: Nguyen, that's N-G-U-Y-E-N."
          },
          {
            "condition": [
              "stolen",
              "stole",
              "thief",
              "took my",
              "robbed"
            ],
            "reply": "Oh, I'm so sorry, that's horrible. Let's keep your money safe. Can I take your full name, please?",
            "coachTip": "Say your name slowly and spell it: Nguyen, that's N-G-U-Y-E-N."
          },
          {
            "condition": [
              "lost",
              "lose",
              "can't find",
              "cannot find",
              "missing",
              "disappeared",
              "left my",
              "dropped"
            ],
            "reply": "Oh no, I'm sorry to hear that. Don't worry, we'll sort it out. Can I take your full name, please?",
            "coachTip": "Say your name slowly and spell it: Nguyen, that's N-G-U-Y-E-N."
          },
          {
            "condition": [
              "machine",
              "broken",
              "not working",
              "doesn't work"
            ],
            "reply": "Oh dear, that happens quite a lot. We'll sort it out. Can I take your full name, please?",
            "coachTip": "Say your name slowly and spell it: Nguyen, that's N-G-U-Y-E-N."
          }
        ],
        "recasts": {
          "lost my card already": "I've lost my card"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "name",
          "nguyen",
          "tran",
          "pham",
          "hoang",
          "le",
          "thi",
          "van",
          "spell",
          "surname",
          "it's",
          "sure",
          "yes",
          "course"
        ],
        "partnerReply": "Thanks. I can see your account here, so I'll block the card now, OK?",
        "coachTip": "Say yes clearly: Yes, please. Block it right away.",
        "branches": [
          {
            "condition": [
              "block",
              "stop",
              "cancel"
            ],
            "reply": "Of course, I'm doing it right now, so nobody can use it, OK?",
            "coachTip": "Say yes clearly: Yes, please. Block it right away."
          },
          {
            "condition": [
              "how long",
              "new card",
              "new one",
              "why",
              "when can"
            ],
            "reply": "I'll come to that in a minute. First, I'm going to block the card, OK?",
            "coachTip": "Say yes clearly: Yes, please. Block it right away."
          },
          {
            "condition": "negative",
            "reply": "That's all right, I can find you by your phone number. I'll block the card now, OK?",
            "coachTip": "Say yes clearly: Yes, please. Block it right away."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "bought",
          "supermarket",
          "food",
          "coffee",
          "shop",
          "yesterday",
          "remember",
          "think",
          "paid",
          "lunch",
          "used",
          "yes",
          "please",
          "last"
        ],
        "partnerReply": "OK, that's done. Hmm, there's a payment here, sixty pounds for online games, at three this morning. Was that you?",
        "coachTip": "Be very clear here: No, that wasn't me. I was asleep.",
        "branches": [
          {
            "condition": [
              "don't block",
              "not block",
              "wait"
            ],
            "reply": "All right, I'll wait a moment. But look, there's sixty pounds for online games at three this morning. Was that you?",
            "coachTip": "Be very clear here: No, that wasn't me. I was asleep."
          },
          {
            "condition": [
              "don't remember",
              "can't remember",
              "not sure",
              "don't know",
              "forgot",
              "no idea"
            ],
            "reply": "That's all right, I never remember either. Hmm, there's sixty pounds for online games at three this morning. Was that you?",
            "coachTip": "Be very clear here: No, that wasn't me. I was asleep."
          },
          {
            "condition": [
              "bought",
              "paid",
              "food",
              "coffee",
              "lunch",
              "dinner",
              "breakfast",
              "supermarket",
              "shop",
              "ticket",
              "clothes"
            ],
            "reply": "Yes, I can see that one. But there's also sixty pounds for online games at three this morning. Was that you?",
            "coachTip": "Be very clear here: No, that wasn't me. I was asleep."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "no",
          "wasn't",
          "not me",
          "yes",
          "never",
          "asleep",
          "brother",
          "son",
          "money",
          "back",
          "sure",
          "know",
          "games",
          "didn't"
        ],
        "partnerReply": "OK, I've made a note of that. A new card takes about five days. Shall we send it to your home address?",
        "coachTip": "Say yes, or ask for more: Is there a quicker way?",
        "branches": [
          {
            "condition": [
              "brother",
              "sister",
              "son",
              "daughter",
              "kids",
              "children",
              "friend"
            ],
            "reply": "Ah, that happens! Ask at home, and we'll check it too. A new card takes about five days. Shall we send it to your home address?",
            "coachTip": "Say yes, or ask for more: Is there a quicker way?"
          },
          {
            "condition": [
              "not sure",
              "don't know",
              "maybe",
              "no idea",
              "don't remember",
              "don't think"
            ],
            "reply": "No problem, we'll check it for you. A new card takes about five days. Shall we send it to your home address?",
            "coachTip": "Say yes, or ask for more: Is there a quicker way?"
          },
          {
            "condition": [
              "wasn't",
              "not me",
              "no",
              "never",
              "didn't",
              "don't",
              "asleep",
              "sleeping",
              "money back",
              "refund"
            ],
            "reply": "I thought so. We'll look into it and help you get that money back. A new card takes about five days. Shall we send it to your home address?",
            "coachTip": "Say yes, or ask for more: Is there a quicker way?"
          },
          {
            "condition": [
              "yes",
              "yeah"
            ],
            "reply": "Great, one less thing to worry about. A new card takes about five days. Shall we send it to your home address?",
            "coachTip": "Say yes, or ask for more: Is there a quicker way?"
          }
        ],
        "recasts": {
          "i don't buy it": "I didn't buy it"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "yes",
          "please",
          "address",
          "no",
          "moved",
          "new",
          "office",
          "long",
          "sooner",
          "cash",
          "money",
          "need",
          "thank",
          "quicker"
        ],
        "partnerReply": "Lovely, that's all done. Until it arrives, you can pay with your phone. Thanks for calling, and have a good weekend!",
        "coachTip": "Useful on any phone call: Sorry, could you say that again, please?",
        "branches": [
          {
            "condition": [
              "too long",
              "sooner",
              "faster",
              "quick",
              "urgent",
              "need it",
              "need money",
              "need some",
              "cash",
              "travel",
              "trip",
              "until then"
            ],
            "reply": "I understand. You can pay with your phone today, or pick up a card at a branch on Monday. Have a good weekend!",
            "coachTip": "Useful on any phone call: Sorry, could you say that again, please?"
          },
          {
            "condition": [
              "pay for",
              "how much",
              "cost",
              "free"
            ],
            "reply": "No, don't worry, the new card's free. Until it arrives, you can pay with your phone. Thanks for calling, and have a good weekend!",
            "coachTip": "Useful on any phone call: Sorry, could you say that again, please?"
          },
          {
            "condition": [
              "moved",
              "office",
              "new address",
              "different address",
              "another address"
            ],
            "reply": "Of course. I'll text you a link so you can add the right address. Thanks for calling, and have a good weekend!",
            "coachTip": "Useful on any phone call: Sorry, could you say that again, please?"
          },
          {
            "condition": "negative",
            "reply": "That's fine. You can pick it up at your local branch instead. Just bring your ID, and have a good weekend!",
            "coachTip": "Useful on any phone call: Sorry, could you say that again, please?"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "b1-lost-card-surprise-1",
        "question": "One security question: what was the last thing you bought with it?",
        "coachTip": "A thing and a place are enough: Some food, at the supermarket last night.",
        "contextHint": "A quick security check"
      }
    ]
  },
  {
    "id": "b1-flat-viewing",
    "cefrLevel": "B1",
    "title": "Looking at a Flat",
    "setting": "You are looking at a small flat near the city centre. The advert said the rent was seven hundred pounds a month.",
    "partnerRole": "Letting Agent",
    "learnerRole": "Visitor",
    "learnerGoal": "Say what you think of the flat, answer questions about yourself, and react when the rent is higher than the advert said.",
    "phraseBox": [
      "It's smaller than I expected.",
      "Yes, I'd be on my own.",
      "That's not what the advert said.",
      "Does that include the bills?",
      "Can I think about it?"
    ],
    "maxTurns": 5,
    "openingPartnerLine": "Hi, come in! Sorry about all those stairs, the lift's being repaired. So, what do you think of the living room?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "nice",
          "small",
          "big",
          "bright",
          "light",
          "dark",
          "like",
          "love",
          "lovely",
          "window",
          "bigger",
          "expected",
          "quiet",
          "good"
        ],
        "partnerReply": "Sure, have a good look around. Would you be living here on your own?",
        "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here.",
        "branches": [
          {
            "condition": [
              "how much",
              "rent",
              "price",
              "cost",
              "bills"
            ],
            "reply": "We'll talk about money in a minute, I promise! First, would you be living here on your own?",
            "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here."
          },
          {
            "condition": [
              "how big",
              "how many"
            ],
            "reply": "It's forty square metres, with one bedroom. Small, but easy to clean! Would you be living here on your own?",
            "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here."
          },
          {
            "condition": [
              "lift",
              "stairs"
            ],
            "reply": "They say it'll work again by Friday. Good exercise, though! Would you be living here on your own?",
            "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here."
          },
          {
            "condition": [
              "small",
              "tiny",
              "dark",
              "old",
              "cold",
              "noisy",
              "not very",
              "not big",
              "isn't",
              "don't like"
            ],
            "reply": "I know, but wait until you see the kitchen, it's lovely. Would you be living here on your own?",
            "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here."
          },
          {
            "condition": [
              "nice",
              "bright",
              "light",
              "sunny",
              "love",
              "like",
              "big",
              "bigger",
              "great",
              "beautiful",
              "good"
            ],
            "reply": "Yes, it gets the sun all afternoon. Would you be living here on your own?",
            "coachTip": "Say yes or no, then add one fact: Yes, just me. I work near here."
          }
        ],
        "recasts": {
          "smaller than i think": "It's smaller than I thought"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "yes",
          "no",
          "alone",
          "own",
          "just me",
          "friend",
          "sister",
          "brother",
          "share",
          "flatmate",
          "wife",
          "husband",
          "family",
          "together"
        ],
        "partnerReply": "All right. The bedroom's just here, and it's very quiet. Have a look, OK?",
        "coachTip": "Say one good thing and one bad thing: It's quiet, but it's a bit dark.",
        "branches": [
          {
            "condition": [
              "friend",
              "sister",
              "brother",
              "flatmate",
              "roommate",
              "share",
              "wife",
              "husband",
              "family",
              "two of us",
              "girlfriend",
              "boyfriend",
              "partner",
              "parents",
              "children"
            ],
            "reply": "That's fine, I'll tell the owner. The bedroom's just here. Have a look, OK?",
            "coachTip": "Say one good thing and one bad thing: It's quiet, but it's a bit dark."
          },
          {
            "condition": [
              "yes",
              "alone",
              "my own",
              "just me",
              "only me",
              "myself"
            ],
            "reply": "Perfect, it's just right for one person. The bedroom's just here. Have a look, OK?",
            "coachTip": "Say one good thing and one bad thing: It's quiet, but it's a bit dark."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "yes",
          "pets",
          "cat",
          "dog",
          "animals",
          "haven't",
          "don't",
          "ok",
          "nice",
          "bedroom",
          "allowed",
          "like",
          "fish"
        ],
        "partnerReply": "OK, great. Now, the advert was wrong, I'm afraid. The rent's seven hundred and eighty, not seven hundred. Is that all right for you?",
        "coachTip": "Be polite but clear: Sorry, that's not what the advert said.",
        "branches": [
          {
            "condition": [
              "how much",
              "rent",
              "price"
            ],
            "reply": "Ah, yes, the rent. The advert was wrong, I'm afraid. It's seven hundred and eighty, not seven hundred. Is that all right for you?",
            "coachTip": "Be polite but clear: Sorry, that's not what the advert said."
          },
          {
            "condition": "negative",
            "reply": "OK, no problem. Now, the advert was wrong, I'm afraid. The rent's seven hundred and eighty, not seven hundred. Is that all right for you?",
            "coachTip": "Be polite but clear: Sorry, that's not what the advert said."
          },
          {
            "condition": [
              "cat",
              "cats",
              "dog",
              "dogs",
              "fish",
              "bird",
              "rabbit",
              "hamster"
            ],
            "reply": "Oh, how sweet! I'll ask the owner. Now, the advert was wrong, I'm afraid. The rent's seven hundred and eighty, not seven hundred. Is that all right for you?",
            "coachTip": "Be polite but clear: Sorry, that's not what the advert said."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "expensive",
          "advert",
          "said",
          "much",
          "why",
          "bills",
          "include",
          "fine",
          "yes",
          "no",
          "afford",
          "lower",
          "seven hundred",
          "700"
        ],
        "partnerReply": "I understand. Look, let me talk to the owner. If she says seven fifty, would you take it?",
        "coachTip": "You don't have to decide now: Can I think about it and call you tomorrow?",
        "branches": [
          {
            "condition": [
              "bills",
              "include",
              "electricity",
              "water",
              "internet",
              "wifi",
              "wi-fi"
            ],
            "reply": "Water and internet are included, but not electricity. If the owner says seven fifty, would you take it?",
            "coachTip": "You don't have to decide now: Can I think about it and call you tomorrow?"
          },
          {
            "condition": [
              "why",
              "reason",
              "mistake",
              "explain"
            ],
            "reply": "The owner put in a new kitchen, and nobody changed the advert. Sorry! If she says seven fifty, would you take it?",
            "coachTip": "You don't have to decide now: Can I think about it and call you tomorrow?"
          },
          {
            "condition": [
              "expensive",
              "too much",
              "too high",
              "advert",
              "said",
              "700",
              "seven hundred",
              "lower",
              "cheaper",
              "less",
              "discount",
              "afford",
              "budget"
            ],
            "reply": "I know, and I'm sorry. Let me ring the owner. If she says seven fifty, would you take it?",
            "coachTip": "You don't have to decide now: Can I think about it and call you tomorrow?"
          },
          {
            "condition": "affirmative",
            "reply": "Oh, great, thank you! And I'll still ask her for a better price. If she says seven fifty, would you take it?",
            "coachTip": "You don't have to decide now: Can I think about it and call you tomorrow?"
          }
        ],
        "recasts": {
          "the price too high": "The price is too high"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "yes",
          "no",
          "think",
          "take",
          "maybe",
          "tomorrow",
          "call",
          "move",
          "when",
          "sorry",
          "still",
          "expensive",
          "time",
          "decide"
        ],
        "partnerReply": "All right. I'll speak to the owner and ring you tomorrow. Careful on the stairs, and thanks for coming!",
        "coachTip": "When a price changes, it's always fine to ask why, or to ask for time.",
        "branches": [
          {
            "condition": [
              "when can",
              "when could",
              "when is",
              "when would",
              "move in"
            ],
            "reply": "It's free from the first of next month. I'll ring you tomorrow with the owner's answer. Careful on the stairs!",
            "coachTip": "When a price changes, it's always fine to ask why, or to ask for time."
          },
          {
            "condition": [
              "think about",
              "need to think",
              "time",
              "let you know",
              "decide",
              "not sure",
              "maybe",
              "call you",
              "talk to",
              "ask my",
              "come back"
            ],
            "reply": "Of course, take your time. But two more people are coming this afternoon, so don't wait too long! Thanks for coming.",
            "coachTip": "When a price changes, it's always fine to ask why, or to ask for time."
          },
          {
            "condition": "negative",
            "reply": "That's fair enough. There's a smaller place near the station, so I'll send you the details. Thanks for coming!",
            "coachTip": "When a price changes, it's always fine to ask why, or to ask for time."
          },
          {
            "condition": "affirmative",
            "reply": "Brilliant! I'll ring the owner now and call you back tonight. Careful on the stairs, and thanks for coming!",
            "coachTip": "When a price changes, it's always fine to ask why, or to ask for time."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "b1-flat-viewing-surprise-1",
        "question": "Oh, the owner always asks this: have you got any pets?",
        "coachTip": "Add a little detail: No, I haven't. Or: Just one old cat. She's very quiet.",
        "contextHint": "A typical question from an owner"
      }
    ]
  },
  {
    "id": "b1-old-friend",
    "cefrLevel": "B1",
    "title": "Running into an Old Friend",
    "setting": "At a bus stop after work. You see a friend from school. You last met five years ago.",
    "partnerRole": "Old Friend",
    "learnerRole": "Old Friend",
    "learnerGoal": "Swap news with an old friend, and find a way to stay in touch before the bus comes.",
    "phraseBox": [
      "It's been ages!",
      "I'm working in ...",
      "I've lost touch with most people.",
      "How about Sunday?",
      "Let me give you my number."
    ],
    "maxTurns": 5,
    "openingPartnerLine": "No way, it's you! I haven't seen you since school! How have you been?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "good",
          "great",
          "fine",
          "well",
          "busy",
          "long time",
          "ages",
          "hi",
          "hello",
          "wow",
          "tired",
          "work",
          "see",
          "about you"
        ],
        "partnerReply": "You haven't changed at all, you know! So what are you doing these days?",
        "coachTip": "Two short facts are enough: I'm a nurse now. I work near here.",
        "branches": [
          {
            "condition": [
              "work in",
              "work at",
              "work for",
              "work as",
              "working in",
              "working at",
              "working for",
              "working as",
              "new job",
              "got a job",
              "studying",
              "university",
              "married",
              "baby",
              "moved"
            ],
            "reply": "Oh wow, good for you! I'm really well too. And how's that going?",
            "coachTip": "Say how it is and why: It's hard work, but I love it."
          },
          {
            "condition": [
              "about you",
              "and you",
              "are you"
            ],
            "reply": "I'm really well, thanks! You haven't changed at all. So what are you doing these days?",
            "coachTip": "Two short facts are enough: I'm a nurse now. I work near here."
          },
          {
            "condition": [
              "busy",
              "tired",
              "stressed",
              "not great",
              "not good",
              "not so good",
              "not very",
              "hard",
              "so-so"
            ],
            "reply": "Oh, I know that feeling! You haven't changed, though. So what are you doing these days?",
            "coachTip": "Two short facts are enough: I'm a nurse now. I work near here."
          }
        ],
        "recasts": {
          "long time no meet": "It's been a long time"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "work",
          "job",
          "study",
          "student",
          "hotel",
          "company",
          "office",
          "teach",
          "looking",
          "well",
          "love",
          "busy",
          "good",
          "hard"
        ],
        "partnerReply": "Wow, we've got so much to talk about! I've just moved back from Canada, can you believe it?",
        "coachTip": "React first, then ask: Wow, really? When did you get back?",
        "branches": [
          {
            "condition": [
              "looking for",
              "lost my job",
              "unemployed",
              "no job",
              "don't have a job",
              "not working",
              "don't work"
            ],
            "reply": "Oh, that's hard, but you'll find something. And I've just moved back from Canada, can you believe it?",
            "coachTip": "React first, then ask: Wow, really? When did you get back?"
          },
          {
            "condition": [
              "master",
              "i study",
              "still study",
              "studying",
              "a student",
              "i'm student",
              "i am student",
              "a course"
            ],
            "reply": "Still studying! You were always the clever one. And I've just moved back from Canada, can you believe it?",
            "coachTip": "React first, then ask: Wow, really? When did you get back?"
          },
          {
            "condition": [
              "hard",
              "difficult",
              "stressful",
              "not good",
              "not well",
              "tiring",
              "boring"
            ],
            "reply": "Hang in there, it gets easier! And I've just moved back from Canada, can you believe it?",
            "coachTip": "React first, then ask: Wow, really? When did you get back?"
          },
          {
            "condition": [
              "work",
              "job",
              "nurse",
              "teach",
              "engineer",
              "company",
              "hotel",
              "office",
              "bank",
              "shop",
              "love",
              "good",
              "going well",
              "great"
            ],
            "reply": "That's brilliant, it really suits you! And I've just moved back from Canada, can you believe it?",
            "coachTip": "React first, then ask: Wow, really? When did you get back?"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "yes",
          "no",
          "still",
          "sometimes",
          "really",
          "touch",
          "see",
          "anyone",
          "canada",
          "why",
          "when",
          "welcome",
          "back",
          "wow"
        ],
        "partnerReply": "We really need a proper chat. Are you free for dinner on Saturday?",
        "coachTip": "If you can't, offer another day: Saturday's difficult. How about Sunday?",
        "branches": [
          {
            "condition": [
              "why did",
              "when did",
              "no way",
              "how long",
              "canada",
              "welcome back",
              "come back",
              "get back",
              "moved back"
            ],
            "reply": "Last month. I missed my family, and the food! Listen, are you free for dinner on Saturday?",
            "coachTip": "If you can't, offer another day: Saturday's difficult. How about Sunday?"
          },
          {
            "condition": [
              "sometimes",
              "still see",
              "still talk",
              "still meet",
              "still friends",
              "every week",
              "every month"
            ],
            "reply": "Oh, that's lovely. Say hi from me! Listen, are you free for dinner on Saturday?",
            "coachTip": "If you can't, offer another day: Saturday's difficult. How about Sunday?"
          },
          {
            "condition": "negative",
            "reply": "Same here! Well, let's start with you and me. Are you free for dinner on Saturday?",
            "coachTip": "If you can't, offer another day: Saturday's difficult. How about Sunday?"
          }
        ],
        "recasts": {
          "i don't contact with": "I'm not in touch with them"
        }
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "no",
          "saturday",
          "free",
          "sorry",
          "busy",
          "sunday",
          "evening",
          "time",
          "where",
          "love",
          "sounds",
          "great",
          "friday"
        ],
        "partnerReply": "OK, we'll find a time. Oh no, that's my bus, and my phone's dead! How can I reach you?",
        "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook.",
        "branches": [
          {
            "condition": [
              "not busy",
              "no plans",
              "don't have any plans",
              "don't have plans"
            ],
            "reply": "Brilliant! Oh no, that's my bus, and my phone's dead! How can I reach you?",
            "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook."
          },
          {
            "condition": [
              "sorry",
              "busy",
              "working",
              "sunday",
              "another day",
              "friday",
              "next week",
              "can't",
              "afraid",
              "not free",
              "difficult"
            ],
            "reply": "No problem, we'll find another day. Oh no, that's my bus, and my phone's dead! How can I reach you?",
            "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook."
          },
          {
            "condition": [
              "what time",
              "where",
              "which place",
              "when"
            ],
            "reply": "Seven, at the noodle place by our school! Oh no, that's my bus, and my phone's dead! How can I reach you?",
            "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook."
          },
          {
            "condition": "negative",
            "reply": "That's OK, another day, then. Oh no, that's my bus, and my phone's dead! How can I reach you?",
            "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook."
          },
          {
            "condition": [
              "yes",
              "yeah",
              "love to",
              "sounds",
              "i'm free",
              "i am free",
              "great",
              "fine",
              "perfect",
              "sure",
              "of course",
              "why not"
            ],
            "reply": "Brilliant! Oh no, that's my bus, and my phone's dead! How can I reach you?",
            "coachTip": "Be quick! Say: Let me give you my number. Or: Find me on Facebook."
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "number",
          "facebook",
          "call",
          "text",
          "message",
          "instagram",
          "zalo",
          "email",
          "write",
          "pen",
          "give",
          "phone",
          "online",
          "same"
        ],
        "partnerReply": "I really have to run! Don't worry, I'll find you. It was so good to see you!",
        "coachTip": "A warm way to say goodbye: It was so good to see you!",
        "branches": [
          {
            "condition": [
              "your number",
              "call you",
              "text you",
              "message you",
              "find you"
            ],
            "reply": "Good thinking, it's still the same old number! Text me tonight. It was so good to see you!",
            "coachTip": "A warm way to say goodbye: It was so good to see you!"
          },
          {
            "condition": [
              "facebook",
              "instagram",
              "zalo",
              "online",
              "email",
              "messenger",
              "whatsapp"
            ],
            "reply": "Perfect, I'll add you tonight, when my phone's alive again. It was so good to see you!",
            "coachTip": "A warm way to say goodbye: It was so good to see you!"
          },
          {
            "condition": [
              "number",
              "pen",
              "write",
              "paper",
              "phone"
            ],
            "reply": "Quick, write it on my hand, like at school! I'll text you tonight. So good to see you!",
            "coachTip": "A warm way to say goodbye: It was so good to see you!"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "b1-old-friend-surprise-1",
        "question": "Do you still see anyone from our class?",
        "coachTip": "If it's no, say a little more: Not really. I've lost touch with most people.",
        "contextHint": "Old friends often ask about other friends"
      }
    ]
  },
  {
    "id": "b1-wrong-order",
    "cefrLevel": "B1",
    "title": "The Wrong Order",
    "setting": "At home on a Friday night. Your dinner has just arrived, but it is somebody else's food. You ring the restaurant.",
    "partnerRole": "Restaurant Manager",
    "learnerRole": "Customer",
    "learnerGoal": "Explain that you have the wrong food, say what you want to happen, and stay polite.",
    "phraseBox": [
      "I think you've sent me the wrong order.",
      "I ordered ..., but I got ...",
      "I haven't touched it.",
      "That's too long for me.",
      "I'd rather have my money back."
    ],
    "maxTurns": 5,
    "openingPartnerLine": "Golden Bowl, good evening! Sorry, it's crazy here tonight. What can I do for you?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "order",
          "wrong",
          "food",
          "delivery",
          "mistake",
          "bag",
          "got",
          "sent",
          "different",
          "not mine",
          "dinner",
          "problem",
          "chicken",
          "help"
        ],
        "partnerReply": "OK, let me find your order first. What name is it under, please?",
        "coachTip": "On the phone, say the name and spell it: It's under Linh, L-I-N-H.",
        "branches": [
          {
            "condition": [
              "my name"
            ],
            "reply": "Thanks, and sorry about this! Can you read me the order number as well, please?",
            "coachTip": "Look at the bag, then read it slowly: It's number five, two, one."
          },
          {
            "condition": [
              "wrong",
              "mistake",
              "someone else",
              "somebody else",
              "different",
              "not mine",
              "not my",
              "didn't order",
              "don't order",
              "instead",
              "but i got",
              "but it's",
              "but this is"
            ],
            "reply": "Oh no, not again! I'm really sorry. Let me find your order. What name is it under?",
            "coachTip": "On the phone, say the name and spell it: It's under Linh, L-I-N-H."
          },
          {
            "condition": [
              "missing",
              "forgot",
              "cold",
              "late",
              "waiting",
              "problem"
            ],
            "reply": "Oh dear, that's not good, I'm sorry. Let me find your order. What name is it under?",
            "coachTip": "On the phone, say the name and spell it: It's under Linh, L-I-N-H."
          }
        ],
        "recasts": {
          "you send me wrong": "You've sent me the wrong food",
          "i don't order this": "I didn't order this"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "name",
          "under",
          "it's",
          "number",
          "linh",
          "nam",
          "nguyen",
          "tran",
          "order",
          "sure",
          "yes",
          "minh",
          "spell",
          "this is"
        ],
        "partnerReply": "Thanks. I think I can see it here. Give me one second, OK?",
        "coachTip": "Short is fine here: Sure, no problem.",
        "branches": [
          {
            "condition": [
              "ordered",
              "instead",
              "chicken",
              "noodles",
              "pizza",
              "rice",
              "beef",
              "soup",
              "wrong"
            ],
            "reply": "Thanks, that really helps. I can see what you ordered. Give me one second, OK?",
            "coachTip": "Short is fine here: Sure, no problem."
          },
          {
            "condition": [
              "hungry",
              "kids",
              "children",
              "waiting",
              "hurry"
            ],
            "reply": "I know, I'm so sorry. I'm looking for it right now, OK?",
            "coachTip": "Short is fine here: Sure, no problem."
          },
          {
            "condition": "negative",
            "reply": "That's all right, I can find it by your phone number. Give me one second, OK?",
            "coachTip": "Short is fine here: Sure, no problem."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "yes",
          "haven't",
          "touched",
          "eaten",
          "ate",
          "opened",
          "little",
          "bite",
          "still",
          "bag",
          "ok",
          "sure",
          "hungry"
        ],
        "partnerReply": "Right, the driver mixed up two bags. We can cook yours again, but it'll take forty minutes. Would you like that, or your money back?",
        "coachTip": "Choose politely with I'd rather: I'd rather have my money back, please.",
        "branches": [
          {
            "condition": [
              "a little",
              "a bit",
              "a bite",
              "one bite",
              "ate some",
              "ate it",
              "tasted",
              "tried it",
              "already ate",
              "i ate"
            ],
            "reply": "Ha, don't worry, it's yours now! The driver mixed up two bags. We can cook your order, but it'll take forty minutes. Would you like that, or your money back?",
            "coachTip": "Choose politely with I'd rather: I'd rather have my money back, please."
          },
          {
            "condition": "negative",
            "reply": "OK, thanks. The driver mixed up two bags. We can cook yours again, but it'll take forty minutes. Would you like that, or your money back?",
            "coachTip": "Choose politely with I'd rather: I'd rather have my money back, please."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "money",
          "back",
          "refund",
          "again",
          "wait",
          "minutes",
          "long",
          "cook",
          "new",
          "please",
          "rather",
          "fine",
          "hungry",
          "food"
        ],
        "partnerReply": "Of course. And whatever you choose, please keep the food you've got. Is there anything else I can do?",
        "coachTip": "You can ask for a bit more: Could I have a discount next time?",
        "branches": [
          {
            "condition": [
              "don't want my money",
              "don't want the money",
              "don't want money",
              "don't want a refund",
              "don't need a refund"
            ],
            "reply": "Great, I'll tell the kitchen now. And please keep the food you've got. Is there anything else I can do?",
            "coachTip": "You can ask for a bit more: Could I have a discount next time?"
          },
          {
            "condition": [
              "money",
              "refund"
            ],
            "reply": "Of course. You'll get it back tonight, and please keep the food you've got. Is there anything else I can do?",
            "coachTip": "You can ask for a bit more: Could I have a discount next time?"
          },
          {
            "condition": [
              "too long",
              "long time",
              "faster",
              "quicker",
              "hungry",
              "hurry",
              "sooner",
              "want to wait",
              "can't wait"
            ],
            "reply": "I know, I'm sorry. I'll put yours first and add a free dessert. Is there anything else I can do?",
            "coachTip": "You can ask for a bit more: Could I have a discount next time?"
          },
          {
            "condition": [
              "again",
              "wait",
              "cook",
              "make",
              "send",
              "new one",
              "fine",
              "forty"
            ],
            "reply": "Great, I'll tell the kitchen now. And please keep the food you've got. Is there anything else I can do?",
            "coachTip": "You can ask for a bit more: Could I have a discount next time?"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "no",
          "thank",
          "all",
          "discount",
          "next time",
          "careful",
          "great",
          "fine",
          "bye",
          "free",
          "okay",
          "good",
          "help",
          "everything"
        ],
        "partnerReply": "Thanks for being so nice about it. Enjoy your evening, and sorry again!",
        "coachTip": "Polite but clear works best: I think there's been a mistake.",
        "branches": [
          {
            "condition": [
              "careful",
              "check",
              "disappointed",
              "angry",
              "bad"
            ],
            "reply": "You're right, and I'll talk to the team tonight. Thanks for telling us, and sorry again!",
            "coachTip": "Polite but clear works best: I think there's been a mistake."
          },
          {
            "condition": [
              "discount",
              "voucher",
              "free",
              "next time",
              "cheaper"
            ],
            "reply": "That's fair. I'll take ten per cent off your next order. Thanks for being so patient, and sorry again!",
            "coachTip": "Polite but clear works best: I think there's been a mistake."
          },
          {
            "condition": [
              "how long",
              "when",
              "what time"
            ],
            "reply": "I'll text you in two minutes with all the details. Thanks for being so patient, and sorry again!",
            "coachTip": "Polite but clear works best: I think there's been a mistake."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "b1-wrong-order-surprise-1",
        "question": "Oh, have you eaten any of it?",
        "coachTip": "Be honest and short: No, I haven't touched it. Or: Just a little. I was starving!",
        "contextHint": "The restaurant needs to know about the food"
      }
    ]
  },
  {
    "id": "b2-flatmate",
    "cefrLevel": "B2",
    "title": "Talking to a Flatmate About the Mess",
    "setting": "Your shared kitchen, late on Sunday night. Daniel has just come home from his new job in a restaurant. You've been washing up after him for weeks, and today the sink is full again.",
    "partnerRole": "Daniel, Your Flatmate",
    "learnerRole": "Flatmate",
    "learnerGoal": "Say what's bothering you without starting a fight, listen to his side, and agree on something you can both keep to.",
    "phraseBox": [
      "I know you've had a long day.",
      "It bothers me a bit when ...",
      "I didn't want to make a big thing of it.",
      "I had no idea ...",
      "Would you be open to ...?",
      "That works for me."
    ],
    "openingPartnerLine": "Hey. Sorry, I'm half asleep, I've only just got in. You said there was something you wanted to talk about?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "kitchen",
          "sink",
          "dishes",
          "plates",
          "wash",
          "mess",
          "dirty",
          "clean",
          "tired",
          "minute",
          "day",
          "talk"
        ],
        "partnerReply": "Let me guess. The kitchen. I know, I saw the sink. It's just, I'm in a kitchen twelve hours a day now, and the last thing I want at home is another one. Is it really that bad?",
        "coachTip": "He sounds defensive. Don't attack back. Say what it's like for you: It bothers me a bit when I want to cook and the sink is full.",
        "branches": [
          {
            "condition": [
              "kitchen",
              "dish",
              "plate",
              "sink",
              "wash",
              "mess",
              "dirty",
              "clean",
              "tidy",
              "untidy",
              "rubbish",
              "pans"
            ],
            "reply": "Ah, the kitchen. Yeah, I saw the sink. It's just, I'm in one twelve hours a day now, and the last thing I want at home is another one. Is it really that bad?"
          },
          {
            "condition": [
              "tomorrow",
              "another time",
              "another day",
              "good time",
              "look tired",
              "too tired",
              "long day",
              "exhausted"
            ],
            "reply": "It's okay, let's do it now, or I'll lie awake guessing. It's the kitchen, I bet. I'm in one twelve hours a day, and at home I just can't face another. Is it really that bad?"
          }
        ]
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "bad",
          "yes",
          "cook",
          "space",
          "weeks",
          "always",
          "every",
          "bothers",
          "month",
          "smell",
          "annoying",
          "feel",
          "full"
        ],
        "partnerReply": "Okay. You know what, though? I'd get up in the morning and it was all done, and you never said a word. I honestly thought you didn't mind.",
        "coachTip": "He didn't know. Admit that part, then give your reason: I should have said something sooner. I didn't want to make a big thing of it.",
        "branches": [
          {
            "condition": [
              "you always",
              "you never",
              "lazy",
              "selfish",
              "fed up",
              "sick of",
              "disgusting",
              "not fair",
              "unfair",
              "every day",
              "every time",
              "every night"
            ],
            "reply": "Ouch. Okay, I probably deserve that. But I'd get up in the morning and it was all done. You never said a word, so I honestly thought you didn't mind."
          },
          {
            "condition": [
              "cook",
              "space",
              "smell",
              "breakfast",
              "use the sink",
              "use the kitchen"
            ],
            "reply": "No, that's fair, nobody could cook in that. But I'd get up in the morning and it was all done. You never said a word, so I honestly thought you didn't mind."
          },
          {
            "condition": [
              "your job",
              "new job",
              "you started"
            ],
            "reply": "Yeah, that job's taken over my whole life. But I'd get up in the morning and it was all done. You never said a word, so I honestly thought you didn't mind."
          }
        ],
        "recasts": {
          "it bother me": "It bothers me",
          "since two weeks": "For two weeks"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "course",
          "tired",
          "busy",
          "want",
          "big",
          "thing",
          "fight",
          "sorry",
          "worried",
          "stress",
          "said",
          "should",
          "earlier"
        ],
        "partnerReply": "Fair enough. Well, I've got a complaint too, then. Your alarm. Five times, every morning, right through my wall. And I only get to sleep at two. Did you know I could hear it?",
        "coachTip": "Now the complaint is about you. Don't defend yourself straight away. Show surprise and accept it: Sorry, I had no idea you could hear that.",
        "branches": [
          {
            "condition": [
              "fight",
              "argue",
              "argument",
              "big thing",
              "big deal",
              "trouble",
              "awkward"
            ],
            "reply": "I'd rather have one argument than a month of silent washing-up. And I've got a complaint for you too. Your alarm. Five times, every morning, right through my wall. Did you know I could hear it?"
          },
          {
            "condition": [
              "sometimes",
              "grumpy",
              "moody",
              "scary",
              "bad mood",
              "angry"
            ],
            "reply": "Oh. That's not great to hear, but I'd rather know. And I've got a complaint for you too, then. Your alarm. Five times, every morning, right through my wall. Did you know I could hear it?"
          },
          {
            "condition": [
              "tired",
              "busy",
              "stress",
              "working",
              "exhausted",
              "long day"
            ],
            "reply": "Yeah, I've been walking around half dead, I know. But I've got a complaint too, then. Your alarm. Five times, every morning, right through my wall. Did you know I could hear it?"
          }
        ],
        "recasts": {
          "i afraid": "I was afraid"
        }
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "sorry",
          "idea",
          "alarm",
          "hear",
          "know",
          "wake",
          "noise",
          "morning",
          "phone",
          "change",
          "loud",
          "turn",
          "need"
        ],
        "partnerReply": "Look, I'm not saying it's the same as the kitchen. We've both just been annoying, and too polite to say so. So, the washing-up. What would actually make it better for you?",
        "coachTip": "This is your chance. Ask for one small, clear thing, and ask softly: Would you be open to washing up before you go to bed?",
        "branches": [
          {
            "condition": [
              "i'll",
              "i will",
              "i promise",
              "from now on",
              "won't happen"
            ],
            "reply": "That'd be a huge help, thank you. Right, the washing-up. What would actually make it better for you?"
          },
          {
            "condition": [
              "sorry",
              "apolog",
              "no idea",
              "didn't know",
              "didn't realise",
              "didn't realize"
            ],
            "reply": "It's all right, I never said anything either. So we're as bad as each other. Right, the washing-up. What would actually make it better for you?"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "wash",
          "rota",
          "turns",
          "every",
          "day",
          "night",
          "after",
          "share",
          "clean",
          "before",
          "bed",
          "open",
          "could",
          "maybe"
        ],
        "partnerReply": "Okay. I can't promise every night, because some nights I can hardly stand. But what if my plates never stay in the sink longer than a day, and I do the whole kitchen on Mondays, my day off?",
        "coachTip": "He's offering something real. Say yes, or change one detail politely: That works for me, as long as you do the pans too.",
        "branches": [
          {
            "condition": [
              "rota",
              "schedule",
              "timetable",
              "turns",
              "calendar"
            ],
            "reply": "My last flat had a rota. It lasted nine days. What if we keep it simple? My plates never stay in the sink longer than a day, and I do the whole kitchen on Mondays, my day off."
          },
          {
            "condition": [
              "day off",
              "days off",
              "weekend",
              "once a week",
              "monday",
              "sunday"
            ],
            "reply": "I'm off on Mondays. Yeah, I could do the whole kitchen then, and make sure my plates never stay in the sink longer than a day. Would that be enough for you?"
          },
          {
            "condition": [
              "i could",
              "i'll",
              "i don't mind",
              "i can do",
              "i can help",
              "i can wash",
              "i can clean"
            ],
            "reply": "That's good of you, but you've washed enough of my plates. What if they never stay in the sink longer than a day, and I do the whole kitchen on Mondays, my day off?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "deal",
          "works",
          "good",
          "great",
          "fair",
          "fine",
          "thanks",
          "alarm",
          "try",
          "okay",
          "happy",
          "sounds",
          "enough"
        ],
        "partnerReply": "All right. Let's try it for two weeks, and if it isn't working, tell me. Properly, I mean, don't just wash up loudly at me. Now go to bed. I'm doing that sink before I sit down.",
        "coachTip": "For next time: say it early, say how it affects you, and ask for one small change. It's easier than a month of silence.",
        "branches": [
          {
            "condition": [
              "not enough",
              "too long",
              "rather you",
              "every day",
              "every night",
              "the same day",
              "don't think",
              "doesn't work",
              "not really"
            ],
            "reply": "I hear you. Let's just try it for two weeks, and if it's still driving you mad, we'll think again. Now go to bed. I'm doing that sink before I sit down."
          },
          {
            "condition": [
              "alarm",
              "be quiet",
              "be quieter",
              "noise"
            ],
            "reply": "Get that alarm down to one and I'll cook for you on Monday. Let's try it for two weeks, and if it isn't working, just tell me. Now go to bed. I'm doing that sink."
          },
          {
            "condition": "negative",
            "reply": "I hear you. Let's just try it for two weeks, and if it's still driving you mad, we'll think again. Now go to bed. I'm doing that sink before I sit down."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "flatmate-surprise-1",
        "question": "Am I that difficult to talk to?",
        "coachTip": "He sounds a little hurt. Reassure him first, then explain: Not at all. I just didn't want to make a big thing of it.",
        "contextHint": "Daniel wonders why you kept quiet for so long"
      }
    ]
  },
  {
    "id": "b2-pay-rise",
    "cefrLevel": "B2",
    "title": "Asking for a Pay Rise",
    "setting": "A small meeting room on a Thursday afternoon. You've been with the company for two years. Since Omar left in June, you've been doing half of his job as well as your own.",
    "partnerRole": "Grace, Your Manager",
    "learnerRole": "Employee",
    "learnerGoal": "Ask for more money, back it up with real examples, and if the answer is not yet, come away with something definite.",
    "phraseBox": [
      "I was hoping we could talk about my salary.",
      "I've taken on a lot more since ...",
      "I'm happy here and I'd like to stay.",
      "Is there any chance of ...?",
      "Could we put a date on it?"
    ],
    "openingPartnerLine": "Come in, sit down. I've got twenty minutes before my next call. Your message just said 'a quick chat', which always makes me nervous. What's on your mind?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "salary",
          "pay",
          "raise",
          "rise",
          "money",
          "talk",
          "hoping",
          "years",
          "omar",
          "work",
          "job",
          "since"
        ],
        "partnerReply": "It's all right, just say it. If it's about your pay, you're not the first person to ask. So tell me, what does your week look like now, compared with a year ago?",
        "coachTip": "Give facts, not feelings. Compare then and now: A year ago I had one project. Now I look after Omar's clients as well.",
        "branches": [
          {
            "condition": [
              "omar",
              "extra work",
              "more work",
              "two jobs",
              "responsib",
              "workload",
              "his job",
              "his work",
              "taken on"
            ],
            "reply": "Right, so you're doing more, and you'd like to be paid for it. I can't promise anything today, but I'm listening. What does your week look like now, compared with a year ago?"
          },
          {
            "condition": [
              "salary",
              "pay",
              "paid",
              "raise",
              "rise",
              "money",
              "wage",
              "increase",
              "earn",
              "promotion"
            ],
            "reply": "Okay. Thanks for just saying it. Most people talk about the weather for ten minutes first. I can't promise anything today, but I'm listening. What does your week look like now, compared with a year ago?"
          }
        ],
        "recasts": {
          "i want to raise my salary": "I'd like to ask for a pay rise",
          "i work here two years": "I've worked here for two years"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "omar",
          "clients",
          "projects",
          "more",
          "busy",
          "late",
          "used",
          "now",
          "hours",
          "work",
          "responsible",
          "both",
          "before"
        ],
        "partnerReply": "Mm. Can I be honest with you? There's no money for pay rises until April. Not for you, not for me, not for anyone. I asked in September, and the answer was no.",
        "coachTip": "It's a no for now, not forever. Show that you understand, then say what you still want: I see the problem. I'd still like to know what happens in April.",
        "branches": [
          {
            "condition": [
              "omar",
              "clients",
              "late",
              "hours",
              "everything",
              "harder",
              "extra",
              "more work",
              "more projects",
              "busy",
              "busier",
              "overtime",
              "weekend",
              "twice",
              "double",
              "two jobs",
              "used to"
            ],
            "reply": "I know. I've noticed, even if I haven't said so, and I should have. But there's no money for pay rises until April. Not for you, not for me, not for anyone."
          },
          {
            "condition": [
              "expensive",
              "rent",
              "prices",
              "cost",
              "bills",
              "family",
              "afford"
            ],
            "reply": "I know, everything's gone up. But there's no money for pay rises until April. Not for you, not for me, not for anyone. I asked in September, and the answer was no."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "happy",
          "stay",
          "like",
          "leave",
          "leaving",
          "here",
          "looking",
          "offer",
          "maybe",
          "honest",
          "future",
          "april"
        ],
        "partnerReply": "Well, I'd hate to lose you, and I mean that. So help me make the case. When I see my boss, I'll get about one minute. What's the one thing I should tell her about your work?",
        "coachTip": "One clear result is stronger than five nice words. Say what you did and what changed: I trained two new people, and complaints went down.",
        "branches": [
          {
            "condition": [
              "not looking",
              "not thinking",
              "not planning",
              "not saying",
              "don't want to leave",
              "happy here",
              "like it here",
              "like working",
              "love working",
              "enjoy working",
              "want to stay",
              "like to stay",
              "prefer to stay",
              "of course not",
              "not at the moment",
              "not right now",
              "not leaving",
              "won't leave",
              "not going to leave",
              "don't plan to leave",
              "no plans to leave",
              "not going anywhere"
            ],
            "reply": "Good, because I'd hate to lose you. So help me make the case. When I see my boss, I'll get about one minute. What's the one thing I should tell her about your work?"
          },
          {
            "condition": [
              "maybe",
              "might",
              "looking",
              "another job",
              "an offer",
              "leave",
              "leaving",
              "another company",
              "other companies",
              "somewhere else",
              "elsewhere"
            ],
            "reply": "Okay. I'd rather hear that now than find a letter on my desk. So help me make the case. When I see my boss, I'll get one minute. What's the one thing I should tell her about your work?"
          },
          {
            "condition": [
              "april",
              "too long",
              "long time",
              "wait",
              "months"
            ],
            "reply": "I know, it's a long wait, and I'd be annoyed too. But help me make the case. When I see my boss, I'll get one minute. What's the one thing I should tell her about your work?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "clients",
          "customers",
          "trained",
          "saved",
          "sales",
          "work",
          "hard",
          "new",
          "projects",
          "time",
          "team",
          "finished",
          "percent",
          "number"
        ],
        "partnerReply": "Okay. Send me two or three lines about it tonight, with a number in there if you can. My boss loves numbers. Now, the money has to wait until April. What else would help until then?",
        "coachTip": "If one door is closed, try another. Ask for something she can decide herself: Is there any chance of working from home two days a week?",
        "branches": [
          {
            "condition": [
              "percent",
              "clients",
              "customers",
              "sales",
              "saved",
              "trained",
              "number",
              "complaint",
              "projects",
              "hours",
              "deadline",
              "on time"
            ],
            "reply": "Now that I can use. Send it to me tonight, exactly like that, so I don't forget a word. The money still has to wait until April, though. What else would help until then?"
          },
          {
            "condition": [
              "hard",
              "reliable",
              "loyal",
              "good job",
              "careful",
              "professional",
              "responsible"
            ],
            "reply": "That's true, but she hears it about everybody. Send me something tonight that she can count. Now, the money has to wait until April. What else would help until then?"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "home",
          "days",
          "training",
          "course",
          "holiday",
          "bonus",
          "date",
          "writing",
          "help",
          "flexible",
          "hours",
          "chance",
          "title",
          "promise"
        ],
        "partnerReply": "Well, here's what I can promise today. We sit down again in the first week of March, before the budget's fixed, and your pay is first on the list. Is that fair?",
        "coachTip": "Before you say yes, make it definite: That sounds fair. Could we put a date on it now?",
        "branches": [
          {
            "condition": [
              "home",
              "remote",
              "flexible",
              "hours",
              "start later",
              "days off",
              "day off",
              "time off",
              "holiday",
              "vacation"
            ],
            "reply": "That I can do, and I don't need to ask anyone. I'll set it up this week. And we'll talk about your pay again in the first week of March, before the budget's fixed. Is that fair?"
          },
          {
            "condition": [
              "training",
              "course",
              "learn",
              "class",
              "conference"
            ],
            "reply": "That comes out of a different budget, so there's a good chance. Send me the details. And we'll talk about your pay again in the first week of March, before the budget's fixed. Is that fair?"
          },
          {
            "condition": [
              "bonus"
            ],
            "reply": "A bonus comes out of the same budget, I'm afraid. But we'll sit down again in the first week of March, before that budget's fixed, and your pay is first on the list. Is that fair?"
          },
          {
            "condition": [
              "less work",
              "another person",
              "someone to",
              "somebody to",
              "new person",
              "hire",
              "replace",
              "some help"
            ],
            "reply": "I'm already pushing for that. We're advertising Omar's job next month. And we'll talk about your pay again in the first week of March, before the budget's fixed. Is that fair?"
          },
          {
            "condition": [
              "date",
              "writing",
              "written",
              "promise",
              "guarantee",
              "confirm"
            ],
            "reply": "You want something definite. So would I. Then let's say the first week of March, before the budget's fixed. We sit down again, and your pay is first on the list. Is that fair?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "fair",
          "yes",
          "thank",
          "email",
          "writing",
          "date",
          "sounds",
          "understand",
          "okay",
          "march",
          "disappointed",
          "appreciate",
          "good"
        ],
        "partnerReply": "All right. You'll get an email from me today with the date in it, so it's not just words. And I'm glad you asked. Most people say nothing for a year, and then I get a letter.",
        "coachTip": "For next time: ask, give proof, and leave with a date. A clear 'not yet' is worth more than a vague 'we'll see'.",
        "branches": [
          {
            "condition": [
              "disappoint",
              "hoped",
              "hoping for",
              "not really",
              "not fair",
              "unfair",
              "not enough",
              "long time",
              "too long",
              "frustrat"
            ],
            "reply": "I know it's not the answer you wanted, and I won't pretend it is. But you'll get the date in writing today, and I'll fight for you in March. I'm glad you asked."
          },
          {
            "condition": [
              "writing",
              "email",
              "written",
              "confirm",
              "put a date"
            ],
            "reply": "You'll have it before you go home, with the date in it. And I'm glad you asked, really. Most people say nothing for a year, and then I get a letter."
          },
          {
            "condition": "negative",
            "reply": "I know it's not the answer you wanted, and I won't pretend it is. But you'll get the date in writing today, and I'll fight for you in March. I'm glad you asked."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "pay-rise-surprise-1",
        "question": "So I have to ask. Are you thinking of leaving?",
        "coachTip": "Be honest, but don't threaten. Say what you want, then what would help: I'm happy here and I'd like to stay. I just want my pay to match my work.",
        "contextHint": "Grace is worried about losing you"
      }
    ]
  },
  {
    "id": "b2-friend-debate",
    "cefrLevel": "B2",
    "title": "Disagreeing with a Friend",
    "setting": "A café after work. You, Trang and four friends are going to Da Nang for the weekend. Trang wants to split every cost equally. You think that's hard on Nam, who's still a student.",
    "partnerRole": "Trang, Your Friend",
    "learnerRole": "Friend",
    "learnerGoal": "Disagree without making it personal, explain why equal isn't always fair, and find a way of paying that suits everyone.",
    "phraseBox": [
      "I see what you mean, but ...",
      "The way I see it ...",
      "I just got the feeling that ...",
      "That's not what I meant.",
      "What if we ...?",
      "Can we meet in the middle?"
    ],
    "openingPartnerLine": "Right, the hotel's booked! So here's my plan. We put everything together, divide it by six, and nobody has to think about money all weekend. Easy, isn't it?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "fair",
          "nam",
          "student",
          "money",
          "expensive",
          "afford",
          "sure",
          "split",
          "equal",
          "pay",
          "easy",
          "but",
          "idea"
        ],
        "partnerReply": "You don't look convinced. But if we start counting who had the second iced coffee, it's not a holiday, it's homework. What's wrong with dividing it by six?",
        "coachTip": "First show that you heard her, then give your reason: I see what you mean, but it's not so easy for a student.",
        "branches": [
          {
            "condition": [
              "nam",
              "student",
              "afford",
              "fair",
              "unfair",
              "expensive",
              "budget",
              "less money",
              "enough money"
            ],
            "reply": "Oh, you mean Nam. He'll be fine, it's one weekend. And if we start counting who had the second iced coffee, it's not a holiday, it's homework. Is it really worth the trouble?"
          },
          {
            "condition": [
              "own",
              "separate",
              "what they eat",
              "what they order",
              "each person"
            ],
            "reply": "Then we'd spend the whole weekend counting who had the second iced coffee. That's not a holiday, that's homework. Is it really worth the trouble?"
          }
        ]
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "nam",
          "student",
          "money",
          "expensive",
          "afford",
          "job",
          "pay",
          "fair",
          "less",
          "earn",
          "eat",
          "worth",
          "hotel"
        ],
        "partnerReply": "If it's Nam you're worried about, didn't he say yes to everything in the group chat? The hotel, the boat trip, the seafood place. He even sent a dancing cat.",
        "coachTip": "Saying yes in a group chat isn't always a real yes. Explain that gently: I just got the feeling that he didn't want to say no in front of everyone.",
        "branches": [
          {
            "condition": [
              "nam",
              "student",
              "he can't",
              "he doesn't",
              "afford",
              "part-time",
              "his parents"
            ],
            "reply": "Okay, but he said yes to everything in the group chat. The hotel, the boat trip, the seafood place. He even sent a dancing cat."
          }
        ],
        "recasts": {
          "he still student": "He's still a student",
          "he don't have": "He doesn't have"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "yes",
          "feeling",
          "said",
          "told",
          "worried",
          "shy",
          "quiet",
          "money",
          "think",
          "ask",
          "embarrassed",
          "noticed"
        ],
        "partnerReply": "Great, now I feel awful. I was only trying to keep it simple. So what am I, the rich friend who never thinks about anybody else?",
        "coachTip": "She feels attacked. Repair that before you go on: That's not what I meant. You do so much for all of us.",
        "branches": [
          {
            "condition": [
              "rather not",
              "can't say",
              "can't tell",
              "ask him",
              "not my place",
              "promised",
              "secret",
              "don't tell him"
            ],
            "reply": "So that's a yes. Great, now I feel awful. What am I, the rich friend who never thinks about anybody else?"
          },
          {
            "condition": [
              "yes",
              "yeah",
              "he told me",
              "he asked me",
              "he mentioned"
            ],
            "reply": "Oh no. And he didn't feel he could tell me. Now I feel awful. What am I, the rich friend who never thinks about anybody else?"
          },
          {
            "condition": [
              "no",
              "hasn't",
              "didn't say",
              "didn't tell",
              "not exactly",
              "not directly",
              "nothing",
              "feeling",
              "noticed",
              "looked",
              "just think"
            ],
            "reply": "So he hasn't said a word, and you've just got a feeling. Well, now I feel awful anyway. What am I, the rich friend who never thinks about anybody else?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "no",
          "meant",
          "mean",
          "sorry",
          "course",
          "not",
          "appreciate",
          "organise",
          "thank",
          "friend",
          "just",
          "everything",
          "think"
        ],
        "partnerReply": "Okay. It's just, last time we all paid separately, and I spent two weeks chasing people for money. I'm still waiting for Minh's taxi fare. So how would you do it?",
        "coachTip": "She has a point too, so use it in your idea: What if we split the hotel, and everyone pays for their own food?",
        "branches": [
          {
            "condition": [
              "organis",
              "organiz",
              "appreciate",
              "thank",
              "grateful",
              "do everything",
              "do so much",
              "a lot for us",
              "generous"
            ],
            "reply": "Thanks. Nobody ever says that. It's just, last time we all paid separately, and I spent two weeks chasing people for money. I'm still waiting for Minh's taxi fare. So how would you do it?"
          },
          {
            "condition": [
              "not what",
              "didn't mean",
              "don't mean",
              "of course not",
              "not at all",
              "not saying",
              "never said",
              "sorry",
              "don't think"
            ],
            "reply": "I know, I know, I'm being dramatic. It's just, last time we all paid separately, and I spent two weeks chasing people for money. I'm still waiting for Minh's taxi fare. So how would you do it?"
          }
        ],
        "recasts": {
          "i very appreciate": "I really appreciate"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "hotel",
          "food",
          "split",
          "pay",
          "own",
          "app",
          "share",
          "cheaper",
          "each",
          "list",
          "together",
          "could",
          "equally"
        ],
        "partnerReply": "Okay, how about this. Hotel and car divided by six, and everyone pays for their own food. But I'm not doing the adding up again. Would you do it?",
        "coachTip": "Show that you mean it by giving something yourself: Sure, I'll keep the list. It's the least I can do.",
        "branches": [
          {
            "condition": [
              "pay for him",
              "pay for nam",
              "pay more",
              "pay less",
              "cover",
              "help him",
              "treat him"
            ],
            "reply": "He'd be so embarrassed, you know what he's like. How about this. Hotel and car divided by six, and everyone pays for their own food. But I'm not doing the adding up again. Would you do it?"
          },
          {
            "condition": [
              "i can collect",
              "i can do",
              "i can keep",
              "i could collect",
              "i could do",
              "i could keep",
              "let me do",
              "let me collect",
              "i'll collect",
              "i will collect",
              "i'll keep",
              "i will keep",
              "i'll do the",
              "i will do the",
              "i'll do it",
              "i will do it",
              "i'll do all",
              "i will do all",
              "i'll add",
              "i will add",
              "i'll organise",
              "i will organise",
              "i'll organize",
              "i will organize",
              "i'll handle",
              "i will handle",
              "i'll look after",
              "i will look after",
              "i'll track",
              "i will track",
              "i'll be in charge",
              "i will be in charge",
              "i'll pay first",
              "i will pay first",
              "i'll pay for everything",
              "i will pay for everything"
            ],
            "reply": "Hang on, you'd do all the adding up? I like this plan already. So, hotel and car divided by six, and everyone pays for their own food. Deal?"
          },
          {
            "condition": [
              "cheaper",
              "cheap",
              "street food",
              "less expensive"
            ],
            "reply": "The hotel's booked, but okay, we can eat somewhere cheaper. So, hotel and car divided by six, and everyone pays for their own food. But I'm not doing the adding up again. Would you do it?"
          },
          {
            "condition": [
              "own",
              "separate",
              "what they eat",
              "what they order",
              "split the hotel",
              "share the hotel"
            ],
            "reply": "So, hotel and car divided by six, and everyone pays for their own food. I could live with that, actually. But I'm not doing the adding up again. Would you do it?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "deal",
          "sure",
          "okay",
          "yes",
          "fine",
          "happy",
          "problem",
          "course",
          "thanks",
          "fair",
          "promise",
          "good",
          "list"
        ],
        "partnerReply": "All right, you win. Sort of. I'll put it in the group chat tonight, and I won't say a word about Nam. But if it all goes wrong, I'm telling everyone it was your idea.",
        "coachTip": "For next time: people listen better when they feel heard. Agree with one part first, then disagree with the rest.",
        "branches": [
          {
            "condition": [
              "i can't",
              "not good at",
              "bad at",
              "terrible at",
              "no time",
              "too busy",
              "hate",
              "someone else",
              "somebody else",
              "not me",
              "rather not"
            ],
            "reply": "Fine, then we'll give the job to Minh. He can start with his own taxi fare. I'll put it in the group chat tonight, and I won't say a word about Nam."
          },
          {
            "condition": [
              "thank",
              "listening",
              "understanding"
            ],
            "reply": "Oh, stop it. You had a point, that's all. I'll put it in the group chat tonight, and I won't say a word about Nam. But if it all goes wrong, it was your idea."
          },
          {
            "condition": "negative",
            "reply": "We'll sort that bit out in the group chat tonight, then. I won't say a word about Nam. But if it all goes wrong, I'm telling everyone it was your idea."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "debate-surprise-1",
        "question": "Why, has he said something to you?",
        "coachTip": "Careful, this is about a third person. Say what you noticed, but don't speak for him: No, I just got the feeling that he was worried.",
        "contextHint": "Trang wants to know if Nam has complained"
      }
    ]
  },
  {
    "id": "b2-apology",
    "cefrLevel": "B2",
    "title": "Saying Sorry and Meaning It",
    "setting": "Yuki's front door, Monday evening. She's leaving her job to sell homemade cakes. At dinner on Saturday you said, 'Let's all visit before it closes.' Everyone laughed. She went home early and hasn't answered your messages.",
    "partnerRole": "Yuki, Your Friend",
    "learnerRole": "Friend",
    "learnerGoal": "Apologise without making excuses, say exactly what you did wrong, and find a way to put it right.",
    "phraseBox": [
      "I'm really sorry about what I said.",
      "I shouldn't have ...",
      "I can see why you were hurt.",
      "I wasn't thinking.",
      "I didn't mean to ...",
      "How can I make it up to you?"
    ],
    "openingPartnerLine": "Oh. It's you. I saw your messages, I just didn't feel like answering. What did you want to say?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "sorry",
          "saturday",
          "joke",
          "said",
          "apologise",
          "hurt",
          "feel",
          "shouldn't",
          "talk",
          "wrong",
          "words",
          "dinner"
        ],
        "partnerReply": "Right. Saturday. I laughed with everyone, you know, so nobody would see my face. Then I cried on the bus. Do you know which part actually hurt?",
        "coachTip": "Don't explain yourself yet. Name what you did: I made fun of your business, and I did it in front of everyone.",
        "branches": [
          {
            "condition": [
              "just a joke",
              "only a joke",
              "just joking",
              "only joking",
              "was joking",
              "just kidding",
              "only kidding",
              "was kidding",
              "to be funny"
            ],
            "reply": "A joke. Yeah, I know. Everyone laughed, and I laughed too, so nobody would see my face. Then I cried on the bus. Do you know which part actually hurt?"
          },
          {
            "condition": [
              "sorry",
              "apolog",
              "regret",
              "shouldn't have",
              "forgive",
              "my fault"
            ],
            "reply": "I know. You've written it five times. I laughed with everyone, so nobody would see my face, and then I cried on the bus. Do you know which part actually hurt?"
          },
          {
            "condition": [
              "come in",
              "inside",
              "sit down"
            ],
            "reply": "Here's fine for now. You know, I laughed with everyone on Saturday, so nobody would see my face. Then I cried on the bus. Do you know which part actually hurt?"
          },
          {
            "condition": [
              "how are you",
              "are you ok",
              "are you all right",
              "are you alright",
              "angry",
              "upset"
            ],
            "reply": "I've been better. I laughed with everyone on Saturday, so nobody would see my face. Then I cried on the bus. Do you know which part actually hurt?"
          }
        ],
        "recasts": {
          "i so sorry": "I'm so sorry",
          "i very sorry": "I'm very sorry"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "everyone",
          "laughed",
          "business",
          "cakes",
          "close",
          "front",
          "scared",
          "joke",
          "trust",
          "friend",
          "fail",
          "said",
          "maybe"
        ],
        "partnerReply": "Shall I tell you? It wasn't the laughing. I'd told you how scared I was about leaving my job, and you're the only person I told. And then there it was, at the table, as a joke.",
        "coachTip": "Don't argue about the details. Show that you understand: I can see why you were hurt. You trusted me with that.",
        "branches": [
          {
            "condition": [
              "front of",
              "everyone",
              "everybody",
              "business",
              "cakes",
              "shop",
              "close",
              "fail",
              "scared",
              "trust",
              "dream",
              "support",
              "believe"
            ],
            "reply": "Yeah. That. I'd told you how scared I was about leaving my job, and you're the only person I told. And then there it was, at the table, as a joke."
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "no",
          "course",
          "believe",
          "think",
          "great",
          "good",
          "love",
          "cakes",
          "worried",
          "honest",
          "never",
          "well",
          "success"
        ],
        "partnerReply": "I lie awake asking myself the same thing, to be honest. And then I heard it from you, with everyone laughing. Why did you say it?",
        "coachTip": "Give the real reason, but don't hide behind it. Short is better: I wanted people to laugh, and I wasn't thinking.",
        "branches": [
          {
            "condition": [
              "of course not",
              "not at all",
              "don't think so",
              "believe in",
              "great",
              "amazing",
              "delicious",
              "succe",
              "proud",
              "talent",
              "you'll do",
              "you'll be",
              "do well",
              "so hard",
              "cakes are",
              "love your",
              "don't think it will",
              "don't think it's going to"
            ],
            "reply": "I needed to hear that on Saturday. I lie awake wondering about it, you know, every single night. So why did you say it?"
          },
          {
            "condition": [
              "worried",
              "risk",
              "difficult",
              "it's hard",
              "is hard",
              "be hard",
              "not easy",
              "not sure",
              "maybe",
              "might"
            ],
            "reply": "Well, at least you're not just being nice. I lie awake worrying about it too. But you could've told me that quietly. Why did you say it like that?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "thinking",
          "funny",
          "laugh",
          "joke",
          "stupid",
          "nervous",
          "wanted",
          "mean",
          "didn't",
          "sorry",
          "jealous",
          "attention",
          "moment"
        ],
        "partnerReply": "Look, I don't think you're a horrible person. I've said stupid things for a laugh too. But now the whole group thinks my business is a joke. What am I supposed to do about that?",
        "coachTip": "Sorry is only the first half. Offer something you will really do: I could tell the others I was wrong.",
        "branches": [
          {
            "condition": [
              "just a joke",
              "only a joke",
              "just joking",
              "only joking",
              "just kidding",
              "everyone laughed",
              "they laughed",
              "too sensitive",
              "too serious",
              "big deal"
            ],
            "reply": "So it's my fault for not finding it funny. Look, I've said stupid things too. But now the whole group thinks my business is a joke. What am I supposed to do about that?"
          },
          {
            "condition": [
              "wasn't thinking",
              "didn't think",
              "not thinking",
              "stupid",
              "be funny",
              "people laugh",
              "them laugh",
              "everyone laugh",
              "attention",
              "jealous",
              "nervous",
              "show off",
              "impress",
              "silly"
            ],
            "reply": "Okay. I believe you. I've said stupid things for a laugh too. But now the whole group thinks my business is a joke. What am I supposed to do about that?"
          }
        ],
        "recasts": {
          "i didn't think carefully": "I wasn't thinking"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "tell",
          "help",
          "everyone",
          "message",
          "group",
          "buy",
          "come",
          "support",
          "customers",
          "friends",
          "anything",
          "promise",
          "explain"
        ],
        "partnerReply": "You don't have to do anything huge. But Saturday's my first day at the market, and I'm terrified nobody will come. Would you be there?",
        "coachTip": "She's giving you a way back. Make a clear promise, with a detail: Of course. What time do you start?",
        "branches": [
          {
            "condition": [
              "tell them",
              "tell everyone",
              "tell everybody",
              "the group",
              "group chat",
              "message",
              "talk to them",
              "explain to",
              "apologise to",
              "apologize to",
              "say sorry to",
              "the others"
            ],
            "reply": "That would help. More than flowers would, anyway. And listen, Saturday's my first day at the market, and I'm terrified nobody will come. Would you be there?"
          },
          {
            "condition": [
              "gift",
              "present",
              "flowers",
              "dinner",
              "lunch",
              "buy you a",
              "buy you some"
            ],
            "reply": "I don't want a present. I've got sixty cakes in there, I'm fine for treats. But Saturday's my first day at the market, and I'm terrified nobody will come. Would you be there?"
          },
          {
            "condition": [
              "help",
              "anything i can",
              "what can i do",
              "how can i",
              "make it up",
              "make it right",
              "customers",
              "support",
              "share",
              "buy your",
              "buy some",
              "order"
            ],
            "reply": "Actually, there is something. Saturday's my first day at the market, and I'm terrified nobody will come. Would you be there?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "course",
          "yes",
          "there",
          "saturday",
          "time",
          "promise",
          "definitely",
          "friends",
          "bring",
          "early",
          "help",
          "first",
          "love"
        ],
        "partnerReply": "Okay. I'm still a bit sore about it, I won't lie. But you came here and said it to my face, and that counts. Now come in and try the lemon one. Be honest. Just be kind, too.",
        "coachTip": "For next time: say what you did, say why it hurt, and offer to put it right. Try to leave out the word 'but'.",
        "branches": [
          {
            "condition": [
              "can't come",
              "can't make",
              "can't be",
              "can't go",
              "can't promise",
              "cannot",
              "have to work",
              "be working",
              "busy",
              "i'm away",
              "i can't, i",
              "i can't i",
              "another day",
              "not sure",
              "don't know",
              "might be able",
              "i'll try"
            ],
            "reply": "Oh. Okay. Well, I'll be there every Saturday from now on, so come when you can. I'm still a bit sore, I won't lie. But you said it to my face, and that counts."
          },
          {
            "condition": [
              "of course",
              "definitely",
              "i'll be there",
              "i will be there",
              "what time",
              "wouldn't miss",
              "i promise",
              "first customer",
              "yes",
              "sure"
            ],
            "reply": "Eight o'clock, then, next to the flower stall. I'm still a bit sore, I won't lie. But you said it to my face, and that counts. Now come in and try the lemon one."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "apology-surprise-1",
        "question": "Do you really think my business is going to fail?",
        "coachTip": "She needs the truth, said kindly. Answer the question first, then show you're on her side: No, I don't. I think you're brave, and your cakes are great.",
        "contextHint": "Yuki is afraid the joke was your real opinion"
      }
    ]
  },
  {
    "id": "b2-networking",
    "cefrLevel": "B2",
    "title": "Talking to Strangers at an Event",
    "setting": "The coffee break at a free evening event about starting a business. You came alone and don't know anyone. The first speaker has just told the whole room to get up at five every morning.",
    "partnerRole": "Sofia, Another Guest",
    "learnerRole": "Guest",
    "learnerGoal": "Start talking to someone new, keep it going although she doesn't like these events, and give her a good reason to stay in touch.",
    "phraseBox": [
      "To be honest ...",
      "I'm mostly here because ...",
      "What kind of ...?",
      "I'd love to hear more about ...",
      "Would it be all right if I wrote to you?",
      "It was really nice talking to you."
    ],
    "openingPartnerLine": "Sorry, is this the queue for coffee, or are we all just standing here trying to look busy?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "coffee",
          "queue",
          "yes",
          "think",
          "hope",
          "sure",
          "busy",
          "hi",
          "hello",
          "alone",
          "first",
          "name",
          "line"
        ],
        "partnerReply": "Well, I'm not moving now. I got up at six today, and that man's just told me it's lazy. What did you make of it, all that five in the morning stuff?",
        "coachTip": "Give an opinion, even a small one. Just 'It was interesting' stops the conversation. Say why, or be funny: To be honest, I'd be asleep by lunchtime.",
        "branches": [
          {
            "condition": [
              "my name",
              "nice to meet",
              "good to meet",
              "meet you",
              "your name"
            ],
            "reply": "Nice to meet you, I'm Sofia. I got up at six today, and that man's just told me it's lazy. What did you make of it, all that five in the morning stuff?"
          },
          {
            "condition": [
              "alone",
              "on my own",
              "by myself",
              "know anyone",
              "know anybody",
              "nervous",
              "shy"
            ],
            "reply": "That makes two of us. I was about to go and hide in the toilets. What did you make of that talk, all the five in the morning stuff?"
          }
        ]
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "early",
          "five",
          "sleep",
          "morning",
          "crazy",
          "idea",
          "good",
          "try",
          "tired",
          "interesting",
          "late",
          "agree",
          "wake",
          "honest",
          "sense"
        ],
        "partnerReply": "Do you know what I kept thinking? Somebody else is making his kids' breakfast. Sorry, I'm always a bit grumpy at these things. Everybody's selling something.",
        "coachTip": "Don't worry about her mood. Agree with a part of it, then say something about yourself: I know what you mean. I'm mostly here because I'm curious.",
        "branches": [
          {
            "condition": [
              "not a good",
              "don't think",
              "don't agree",
              "disagree",
              "crazy",
              "silly",
              "stupid",
              "nonsense",
              "ridiculous",
              "can't",
              "couldn't",
              "could never",
              "i'd never",
              "impossible",
              "too early",
              "need sleep",
              "need my sleep",
              "not for me",
              "not true",
              "terrible",
              "hate",
              "not useful",
              "not interesting",
              "not very",
              "wasn't",
              "isn't",
              "doesn't",
              "not a morning person",
              "not great",
              "not sure"
            ],
            "reply": "Thank you! I thought I was the only one. Sorry, I'm always a bit grumpy at these things. Everybody's selling something."
          },
          {
            "condition": [
              "good idea",
              "useful",
              "interesting",
              "great",
              "try it",
              "agree",
              "inspir",
              "motivat",
              "morning person",
              "makes sense",
              "helpful",
              "he's right",
              "good advice"
            ],
            "reply": "You're braver than me, then. I tried it once, and I just got tired earlier. Sorry, I'm always a bit grumpy at these things. Everybody's selling something."
          }
        ],
        "recasts": {
          "i very like": "I really like"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "business",
          "idea",
          "start",
          "learn",
          "meet",
          "people",
          "curious",
          "friend",
          "shop",
          "job",
          "student",
          "open",
          "coffee"
        ],
        "partnerReply": "Well, I'll tell you my excuse. I make board games, and my sister sent me here because I only ever talk to cardboard. What does a normal day look like for you?",
        "coachTip": "She asked for a picture, not a job title. Give one detail, then ask about her: What kind of games do you make?",
        "branches": [
          {
            "condition": [
              "not selling",
              "nothing to sell",
              "don't worry"
            ],
            "reply": "Good, then you can stay. I make board games, and my sister sent me here because I only ever talk to cardboard. What does a normal day look like for you?"
          },
          {
            "condition": [
              "own business",
              "my own",
              "open a",
              "open my",
              "start a",
              "start my",
              "starting a",
              "an idea",
              "business idea",
              "online shop",
              "set up"
            ],
            "reply": "So you've actually got a plan. That's more than I had. I make board games, and my sister sent me here because I only ever talk to cardboard. What does a normal day look like for you?"
          },
          {
            "condition": [
              "meet people",
              "meet new",
              "new people",
              "make friend",
              "network",
              "contacts",
              "my english"
            ],
            "reply": "Well, you've met one. Not a very useful one, I'm afraid. I make board games, and I only ever talk to cardboard, so my sister sent me here. What does a normal day look like for you?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "work",
          "job",
          "study",
          "office",
          "morning",
          "home",
          "student",
          "busy",
          "usually",
          "day",
          "meetings",
          "customers",
          "games"
        ],
        "partnerReply": "Nobody can answer that one with a business card, that's why I ask. I've got a whole drawer of them at home. Have you ever actually written to someone you met like this?",
        "coachTip": "A true answer is better than a perfect one. Then use your chance: Never. But would it be all right if I wrote to you?",
        "branches": [
          {
            "condition": [
              "your games",
              "board game",
              "kind of game",
              "which game",
              "games do you",
              "cardboard",
              "your job",
              "about you"
            ],
            "reply": "Family games, mostly. The new one's about running a night market. You know, I've got a whole drawer of business cards at home. Have you ever actually written to someone you met like this?"
          },
          {
            "condition": [
              "a student",
              "still studying",
              "i study",
              "my exams",
              "lectures"
            ],
            "reply": "Oh, I miss that. I had time to play games then, now I only make them. You know, I've got a whole drawer of business cards at home. Have you ever actually written to someone you met like this?"
          },
          {
            "condition": [
              "busy",
              "tired",
              "long",
              "until late",
              "stress",
              "meetings",
              "emails"
            ],
            "reply": "That sounds like a lot. You need this coffee more than I do. You know, I've got a whole drawer of business cards at home. Have you ever actually written to someone you met like this?"
          }
        ],
        "recasts": {
          "i am work at": "I work at",
          "i'm work at": "I work at"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "no",
          "never",
          "yes",
          "once",
          "write",
          "email",
          "card",
          "contact",
          "touch",
          "message",
          "shy",
          "number",
          "forget"
        ],
        "partnerReply": "That's the thing with these evenings. We all say 'let's stay in touch', and then we go home. Oh, they're calling us back in. So convince me. If you wrote to me, what would your first line be?",
        "coachTip": "Make it personal, not formal. Use something you two talked about: Hi Sofia, we met in the coffee queue.",
        "branches": [
          {
            "condition": [
              "your card",
              "your email",
              "your number",
              "in touch",
              "write to you",
              "wrote to you",
              "contact you",
              "message you",
              "email you",
              "text you",
              "add you"
            ],
            "reply": "Ah, there it is. Everyone says that, and then nobody writes. Oh, they're calling us back in. Quick, then. If you wrote to me, what would your first line be?"
          },
          {
            "condition": [
              "no",
              "never",
              "haven't",
              "not really",
              "shy",
              "forgot"
            ],
            "reply": "Thank you for being honest. Nobody does. We say 'let's stay in touch' and go home. Oh, they're calling us back in. So convince me. If you wrote to me, what would your first line be?"
          },
          {
            "condition": [
              "yes",
              "yeah",
              "once",
              "a few times",
              "sometimes",
              "twice"
            ],
            "reply": "You're the first person who's ever said yes to that. Oh, they're calling us back in. So convince me. If you wrote to me, what would your first line be?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "hi",
          "hello",
          "dear",
          "met",
          "coffee",
          "queue",
          "game",
          "remember",
          "write",
          "would",
          "talk",
          "advice",
          "five",
          "nice"
        ],
        "partnerReply": "All right, here's my card. Put 'coffee queue' in the first line, so I know it's you. This was nice, and I never say that at these things. And please don't get up at five.",
        "coachTip": "For next time: talk about where you are, be honest, ask one good question, and finish with a reason to write.",
        "branches": [
          {
            "condition": [
              "game",
              "night market",
              "cardboard"
            ],
            "reply": "That would work on me. Write that, and I'll send you one to try, if you promise to be honest about it. Here's my card. Enjoy the second half. And please don't get up at five."
          },
          {
            "condition": [
              "coffee",
              "queue",
              "five",
              "grumpy",
              "toilets"
            ],
            "reply": "Ha, now that one I'd answer. Here's my card, so you've got no excuse. This was nice, and I never say that at these things. And please don't get up at five."
          },
          {
            "condition": [
              "advice",
              "business",
              "question",
              "tips",
              "learn"
            ],
            "reply": "I'd answer that. I've made every mistake there is, so ask me anything. Here's my card. Enjoy the second half. And please don't get up at five."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "networking-surprise-1",
        "question": "So what are you here for, really?",
        "coachTip": "She sounds negative, but she's curious. Be honest and a little personal: I'm mostly here because I have an idea and I'm scared to start.",
        "contextHint": "Sofia wants the true reason, not the polite one"
      }
    ]
  },
  {
    "id": "c1-mediate",
    "cefrLevel": "C1",
    "title": "Two Colleagues Who Don't Speak",
    "setting": "Your office, Wednesday morning. Tom and Priya share a project but haven't spoken for three weeks. Yesterday Priya told you she'd emailed him three times before the big presentation and never got an answer. Now it's Tom's turn.",
    "partnerRole": "Tom, a Member of Your Team",
    "learnerRole": "Team Leader",
    "learnerGoal": "Listen without taking sides, pass on Priya's view tactfully, and persuade Tom to sit down with her.",
    "phraseBox": [
      "I'm not here to take sides.",
      "I can see why that felt unfair.",
      "I'd rather you heard that from her.",
      "From her point of view ...",
      "Would you be willing to ...?",
      "If it gets heated ..."
    ],
    "openingPartnerLine": "Let me save you some time. Priya's been to see you, and now it's my turn. So, have you already decided whose fault it is?",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "sides",
          "listen",
          "hear",
          "version",
          "both",
          "decided",
          "fault",
          "understand",
          "fair",
          "happened",
          "tell",
          "priya",
          "story",
          "no"
        ],
        "partnerReply": "Well, here's what happened, and you can make up your own mind. I spent two months on that design. She presented it to the client in ten minutes, and my name didn't come up once. How would you have felt?",
        "coachTip": "Show that you understand the feeling without saying who was right: I can see why that felt unfair. Avoid judging anyone who isn't in the room.",
        "branches": [
          {
            "condition": [
              "sides",
              "your side",
              "your version",
              "hear",
              "listen",
              "your view",
              "your perspective",
              "your point of view",
              "both of you",
              "what happened",
              "your own words"
            ],
            "reply": "All right. I appreciate that, I was expecting a lecture. So, my version. I spent two months on that design. She presented it to the client in ten minutes, and my name didn't come up once. How would you have felt?"
          },
          {
            "condition": [
              "she told",
              "she came",
              "spoke to",
              "spoken to",
              "talked to",
              "she said",
              "priya told",
              "priya said",
              "priya came"
            ],
            "reply": "Then you've had the polite version. Here's mine. I spent two months on that design. She presented it to the client in ten minutes, and my name didn't come up once. How would you have felt?"
          }
        ]
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "upset",
          "angry",
          "understand",
          "feel",
          "frustrating",
          "same",
          "unfair",
          "hurt",
          "talk",
          "told",
          "perhaps",
          "sounds",
          "disappointed",
          "would"
        ],
        "partnerReply": "And do you know what the worst part was? Afterwards she walked past my desk, smiled and said, 'That went well, didn't it?' As if I'd had nothing to do with it.",
        "coachTip": "Give the feeling some space, then ask something that helps him think: Have you had a chance to tell her how it felt?",
        "branches": [
          {
            "condition": [
              "don't understand",
              "don't see why",
              "wouldn't mind",
              "wouldn't be",
              "wouldn't feel",
              "big deal",
              "overreact"
            ],
            "reply": "Well, you weren't there. Afterwards she walked past my desk, smiled and said, 'That went well, didn't it?' As if I'd had nothing to do with it."
          },
          {
            "condition": [
              "told her",
              "tell her",
              "talk to her",
              "talked to her",
              "talked about it",
              "speak to her",
              "spoken to her",
              "spoke to her",
              "say anything",
              "said anything",
              "ask her",
              "asked her",
              "raise it",
              "mention it to her"
            ],
            "reply": "Tell her? I couldn't. She walked past my desk afterwards, smiled and said, 'That went well, didn't it?' I was so angry that I just picked up my bag and went home."
          },
          {
            "condition": [
              "maybe she",
              "perhaps she",
              "she may",
              "she might",
              "forgot",
              "didn't mean",
              "on purpose",
              "deliberate",
              "intention",
              "intend",
              "by mistake",
              "by accident",
              "under pressure"
            ],
            "reply": "I told myself that, for about an hour. Then she walked past my desk, smiled and said, 'That went well, didn't it?' As if I'd had nothing to do with it."
          },
          {
            "condition": [
              "upset",
              "angry",
              "hurt",
              "frustrat",
              "unfair",
              "disappoint",
              "the same",
              "understand",
              "see why",
              "terrible",
              "awful",
              "invisible",
              "ignored",
              "undervalued",
              "annoyed",
              "furious"
            ],
            "reply": "Exactly. And the worst part came afterwards. She walked past my desk, smiled and said, 'That went well, didn't it?' As if I'd had nothing to do with it."
          }
        ],
        "recasts": {
          "i understand your feeling": "I understand how you feel"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "emails",
          "answer",
          "three",
          "told",
          "reply",
          "wrote",
          "said",
          "herself",
          "private",
          "rather",
          "mentioned",
          "contact",
          "trying",
          "heard"
        ],
        "partnerReply": "If this is about the emails, then yes, I saw them. My dad was in hospital that month, and I'd stopped answering everybody. I never told her why. Would it have made any difference if I had?",
        "coachTip": "He's just told you something private. React to that first, then show him the other side: I'm sorry about your dad. From her point of view, you'd simply gone quiet.",
        "branches": [
          {
            "condition": [
              "rather she",
              "rather you",
              "hear it from her",
              "heard it from her",
              "from her",
              "herself",
              "confidential",
              "between us",
              "between her",
              "private",
              "not my place",
              "can't share",
              "can't repeat",
              "can't tell you",
              "won't repeat",
              "in confidence"
            ],
            "reply": "Fair enough. You won't repeat what I say either, I hope. But if it's about the emails, yes, I saw them. My dad was in hospital that month, and I'd stopped answering everybody. Would it have made any difference if I'd told her?"
          },
          {
            "condition": [
              "email",
              "message",
              "wrote to you",
              "answer",
              "reply",
              "replied",
              "response",
              "respond",
              "reach you",
              "contact you",
              "get hold"
            ],
            "reply": "Right. The emails. I saw them, I'm not going to deny it. My dad was in hospital that month, and I'd stopped answering everybody. I never told her why. Would it have made any difference if I had?"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "yes",
          "think",
          "would",
          "father",
          "dad",
          "sorry",
          "understood",
          "known",
          "different",
          "idea",
          "helped",
          "probably",
          "hospital",
          "perhaps",
          "view"
        ],
        "partnerReply": "Maybe. I honestly don't know. The stupid thing is, we used to have lunch together every day, and now we send each other files without even a hello. So what exactly are you suggesting?",
        "coachTip": "He's asking for a plan, so give him one, as an invitation and not an order: Would you be willing to sit down with her for half an hour?",
        "branches": [
          {
            "condition": [
              "don't think so",
              "don't think it",
              "probably not",
              "not really",
              "no difference"
            ],
            "reply": "No, maybe not. It was a mess by then anyway. The stupid thing is, we used to have lunch together every day. So what exactly are you suggesting?"
          },
          {
            "condition": [
              "your dad",
              "your father",
              "hospital",
              "how is he",
              "is he",
              "he better",
              "sorry to hear",
              "must have been hard",
              "must have been difficult",
              "difficult time",
              "tough time"
            ],
            "reply": "He's home now, thanks. He's complaining about the food, so he must be better. The stupid thing is, Priya and I used to have lunch together every day. So what exactly are you suggesting?"
          },
          {
            "condition": [
              "would have",
              "she'd have",
              "might have",
              "could have",
              "think so",
              "probably",
              "of course",
              "definitely",
              "understood",
              "didn't know",
              "no idea",
              "point of view",
              "yes"
            ],
            "reply": "Perhaps. I suppose from where she was sitting, it just looked as if I didn't care. The stupid thing is, we used to have lunch together every day. So what exactly are you suggesting?"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "sit",
          "meet",
          "talk",
          "together",
          "conversation",
          "willing",
          "suggest",
          "three",
          "half",
          "hour",
          "room",
          "explain",
          "start",
          "lunch"
        ],
        "partnerReply": "I suppose you want the two of us in a room together. I might agree to that, but I'm not walking in there just to hear that it's all my fault. What happens if it turns into an argument?",
        "coachTip": "He needs to feel safe before he says yes. Tell him exactly what you'll do: If it gets heated, I'll stop it and we'll take a break.",
        "branches": [
          {
            "condition": [
              "apolog",
              "say sorry",
              "say you're sorry",
              "sorry for the"
            ],
            "reply": "I'd apologise for the emails, that's only fair. But I won't be the only one in the room saying sorry. And what happens if it turns into an argument?"
          },
          {
            "condition": [
              "write to her",
              "write her",
              "send her",
              "an email",
              "a message"
            ],
            "reply": "I've written that message about ten times, and deleted it every time. No, if I do this, I'd rather do it face to face. But what happens if it turns into an argument?"
          },
          {
            "condition": [
              "sit down",
              "meet",
              "talk",
              "together",
              "conversation",
              "the same room",
              "coffee",
              "lunch",
              "three of us",
              "face to face",
              "speak to her",
              "speak with her"
            ],
            "reply": "I had a feeling you'd say that. And I might, but I'm not walking in there just to hear that it's all my fault. What happens if it turns into an argument?"
          }
        ],
        "recasts": {
          "i suggest you to": "I suggest that you",
          "discuss about it": "Discuss it"
        }
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "there",
          "stop",
          "interrupt",
          "turn",
          "minutes",
          "promise",
          "calm",
          "break",
          "rules",
          "listen",
          "both",
          "help",
          "fair",
          "heated"
        ],
        "partnerReply": "All right. Half an hour, tomorrow, and you stay in the room the whole time. I'm not promising we'll be having lunch on Friday. But I'm tired of walking the long way round just to avoid her desk.",
        "coachTip": "For next time: listen first, keep facts and feelings apart, and ask for one small step. Nobody has to be friends again by Friday.",
        "branches": [
          {
            "condition": [
              "rule",
              "interrupt",
              "in turn",
              "turns",
              "minutes each",
              "each of you",
              "both of you",
              "step in",
              "stop it",
              "stop the",
              "a break",
              "pause",
              "calm",
              "i'll be there",
              "i will be there",
              "in the room"
            ],
            "reply": "Okay. If those are the rules, I can live with that. Tomorrow, then, for half an hour. I'm not promising we'll be having lunch on Friday. But I'm tired of walking the long way round just to avoid her desk."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "mediate-surprise-1",
        "question": "What did she tell you, anyway?",
        "coachTip": "Be careful here. Share the fact, not the feelings behind it: She says she emailed you three times. Or protect her: I'd rather you heard that from her.",
        "contextHint": "Tom wants to know what was said in private"
      }
    ]
  },
  {
    "id": "c1-bad-news",
    "cefrLevel": "C1",
    "title": "Telling a Client You Will Be Late",
    "setting": "A phone call on Tuesday afternoon. Your company is making the tables and chairs for Hoa's new restaurant, which opens in three weeks. This morning you found out that your supplier has sent the wrong wood. Everything will be ten days late.",
    "partnerRole": "Hoa, Your Client",
    "learnerRole": "Project Manager",
    "learnerGoal": "Break the news clearly, take responsibility instead of making excuses, and offer a plan that saves her opening night.",
    "phraseBox": [
      "I'm afraid I've got some bad news.",
      "I take full responsibility for this.",
      "I called as soon as I found out.",
      "You have every right to be angry.",
      "What I can do is ...",
      "What I can't promise is ..."
    ],
    "openingPartnerLine": "Oh, perfect timing! I've just sent out the invitations for the opening night. Eighty people! Please tell me you're ringing to say the tables are nearly ready.",
    "maxTurns": 6,
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "afraid",
          "bad",
          "news",
          "late",
          "delay",
          "problem",
          "unfortunately",
          "sorry",
          "ready",
          "days",
          "tables",
          "furniture",
          "invitations"
        ],
        "partnerReply": "Hang on. That's not the voice of someone with good news. If there's a problem with the tables, I'd rather hear it straight. What's gone wrong?",
        "coachTip": "Say it in two sentences, then stop: We were sent the wrong wood, so the tables will be ten days late. I take full responsibility for this.",
        "branches": [
          {
            "condition": [
              "late",
              "delay",
              "ten days",
              "not ready",
              "be ready",
              "behind schedule",
              "after the opening",
              "on time",
              "in time"
            ],
            "reply": "Late? No, no, no. The invitations went out an hour ago. The date's on the menus, it's on the front window. How on earth did this happen?"
          },
          {
            "condition": [
              "bad news",
              "afraid",
              "unfortunately",
              "problem",
              "sorry",
              "issue",
              "difficult news"
            ],
            "reply": "Oh no. I knew it was all going too well. Go on, don't dress it up. What's gone wrong?"
          }
        ],
        "recasts": {
          "furniture will late": "The furniture will be late",
          "tables will late": "The tables will be late"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "supplier",
          "wrong",
          "wood",
          "late",
          "days",
          "sorry",
          "responsibility",
          "mistake",
          "fault",
          "delivery",
          "ready",
          "afraid",
          "checked"
        ],
        "partnerReply": "So on the night, there won't be any tables. Do you realise what that means? Eighty guests, four new waiters, and nowhere for anyone to sit.",
        "coachTip": "Don't correct her or tell her to calm down. Accept the feeling first: You have every right to be angry.",
        "branches": [
          {
            "condition": [
              "not our fault",
              "not my fault",
              "wasn't our fault",
              "wasn't my fault",
              "isn't our fault",
              "isn't my fault",
              "not responsible"
            ],
            "reply": "With respect, it's not mine either. I hired you, and now I'm looking at eighty guests, four new waiters, and nowhere for anyone to sit."
          },
          {
            "condition": [
              "responsib",
              "our fault",
              "my fault",
              "we should have",
              "i should have",
              "our mistake",
              "my mistake",
              "we made a mistake",
              "let you down"
            ],
            "reply": "Well, thank you for not hiding behind excuses. But it doesn't change what I'm looking at. Eighty guests, four new waiters, and nowhere for anyone to sit."
          },
          {
            "condition": [
              "supplier",
              "wrong wood",
              "the wood",
              "factory",
              "they sent"
            ],
            "reply": "With respect, I didn't hire your supplier, I hired you. And now I'm looking at eighty guests, four new waiters, and nowhere for anyone to sit."
          },
          {
            "condition": [
              "sorry",
              "apolog"
            ],
            "reply": "I'm sure you are. But I can't seat eighty guests on an apology, and I've got four new waiters starting that morning."
          }
        ],
        "recasts": {
          "supplier send wrong": "Our supplier sent the wrong wood"
        }
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "morning",
          "today",
          "soon",
          "found",
          "called",
          "knew",
          "known",
          "since",
          "yesterday",
          "immediately",
          "just",
          "hour",
          "straight",
          "wanted"
        ],
        "partnerReply": "Well, at least you rang. The last builder I had just stopped answering the phone. So what are you going to do about it? And please don't tell me you'll do your best.",
        "coachTip": "She's ready to listen, so be concrete. Avoid words like 'hopefully'. Start with: What I can do is rent tables for your opening night, at our cost.",
        "branches": [
          {
            "condition": [
              "this morning",
              "today",
              "an hour",
              "just now",
              "just found",
              "just heard",
              "as soon as",
              "immediately",
              "straight away",
              "right away",
              "yesterday"
            ],
            "reply": "Okay. Then at least you didn't sit on it. The last builder I had just stopped answering the phone. So what are you going to do about it? And please don't tell me you'll do your best."
          },
          {
            "condition": [
              "week",
              "days",
              "month",
              "a while",
              "some time"
            ],
            "reply": "And you waited until now. If you'd rung me then, I wouldn't have sent the invitations. So what are you going to do about it? And please don't tell me you'll do your best."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "deliver",
          "half",
          "rent",
          "borrow",
          "discount",
          "tables",
          "chairs",
          "send",
          "free",
          "pay",
          "first",
          "offer",
          "extra",
          "can"
        ],
        "partnerReply": "Look, the date can't move, so here's what I need. Somewhere for eighty people to sit, in place the day before. Borrowed, rented, I don't mind, as long as nothing wobbles. Can you promise me that?",
        "coachTip": "Promise only what you control, and be open about the rest: I can promise the rented tables. What I can't promise is an exact day for ours.",
        "branches": [
          {
            "condition": [
              "rent",
              "borrow",
              "hire",
              "lend",
              "temporary",
              "other tables",
              "spare tables",
              "replacement"
            ],
            "reply": "Somebody else's tables. It's not what I'd pictured for the photos, but people can't eat standing up. I'd need seats for all eighty, in place the day before. Can you promise me that?"
          },
          {
            "condition": [
              "half",
              "some of",
              "part of",
              "most of",
              "first part",
              "forty",
              "partial"
            ],
            "reply": "So some of it on time, and the rest later. That's a start, but I can't ask half my guests to stand. I need seats for all eighty, in place the day before. Can you promise me that?"
          },
          {
            "condition": [
              "discount",
              "refund",
              "money",
              "free",
              "percent",
              "compensat",
              "price",
              "pay for"
            ],
            "reply": "We'll talk about money later. A discount won't give anyone a chair. What I need is seats for all eighty, in place the day before. Borrowed, rented, I don't mind. Can you promise me that?"
          },
          {
            "condition": [
              "our best",
              "my best",
              "try",
              "faster",
              "overtime",
              "as soon as possible",
              "hurry",
              "speed"
            ],
            "reply": "I know you'll try, and that's exactly what worries me. I need somewhere for all eighty to sit, in place the day before. Borrowed, rented, I don't mind. Can you promise me that?"
          }
        ],
        "recasts": {
          "we will discount for you": "We'll give you a discount",
          "we can discount for you": "We can give you a discount"
        }
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "promise",
          "yes",
          "can",
          "guarantee",
          "day",
          "before",
          "writing",
          "sure",
          "rent",
          "eighty",
          "chairs",
          "check",
          "personally",
          "absolutely"
        ],
        "partnerReply": "You see my problem, though. I had a date from you before, and I put it on eighty invitations. How do I know we won't be having this same conversation in two weeks?",
        "coachTip": "Trust comes back through small steps she can check. Offer one: You'll have the plan in writing by six today, and I'll ring you every Friday.",
        "branches": [
          {
            "condition": [
              "can't promise",
              "cannot promise",
              "can't guarantee",
              "cannot guarantee",
              "not sure",
              "depends",
              "i hope",
              "we hope",
              "i'll try",
              "we'll try",
              "our best",
              "my best",
              "probably",
              "should be",
              "no, i",
              "no, we",
              "i can't",
              "we can't",
              "not really"
            ],
            "reply": "Well, I'd rather have an honest answer than a nice one. But I had a date from you before, and I put it on eighty invitations. How do I know we won't be having this same conversation in two weeks?"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "writing",
          "email",
          "call",
          "update",
          "every",
          "personally",
          "dates",
          "check",
          "myself",
          "friday",
          "plan",
          "trust",
          "send",
          "contract"
        ],
        "partnerReply": "All right. Put everything in an email today, with dates, and ring me on Friday even if nothing's changed. I'm not happy, and I won't pretend to be. But I'd rather hear it now than find out in an empty room.",
        "coachTip": "For next time: give bad news early, take responsibility in one sentence, then move to the plan. A delay is easier to forgive than a surprise.",
        "branches": [
          {
            "condition": [
              "be there",
              "in person",
              "come to the restaurant",
              "come over",
              "come by",
              "come myself",
              "be there myself",
              "come personally"
            ],
            "reply": "If you turn up yourself and carry chairs, I'll feed you afterwards. Put the dates in an email today, please, and ring me on Friday even if nothing's changed. I'm not happy, but I'd rather know now than find out in an empty room."
          },
          {
            "condition": [
              "writing",
              "email",
              "written",
              "update",
              "call you",
              "ring you",
              "every day",
              "every two days",
              "contract",
              "photos"
            ],
            "reply": "Good. In writing, today, with dates. And ring me on Friday even if nothing's changed. I'm not happy, and I won't pretend to be. But I'd rather hear it now than find out in an empty room."
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "bad-news-surprise-1",
        "question": "How long have you known about this?",
        "coachTip": "She's testing your honesty. Give the exact time and don't decorate it: Since this morning. I called as soon as I found out.",
        "contextHint": "Hoa wants to know if you hid the problem"
      }
    ]
  },
  {
    "id": "c1-extension",
    "cefrLevel": "C1",
    "title": "Asking a Lecturer for an Extension",
    "setting": "Your lecturer's office on a Tuesday. Your essay is due this Friday and you won't finish in time.",
    "partnerRole": "Lecturer",
    "learnerRole": "Student",
    "learnerGoal": "Explain why you need more time, answer a fair objection, and agree on a new date.",
    "phraseBox": [
      "I was hoping to talk to you about ...",
      "The main reason is that ...",
      "I completely understand that ...",
      "Would it be possible to have until ...?",
      "What I can promise is ...",
      "Just to confirm what we've agreed ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Come in, have a seat. You said in your email that you wanted to talk about the essay. What's going on?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "essay",
          "extension",
          "time",
          "finish",
          "deadline",
          "friday",
          "ill",
          "work",
          "family",
          "late",
          "behind",
          "problem"
        ],
        "partnerReply": "Okay. I'm glad you came to see me before the deadline and not after it. How much of the essay have you got at the moment?",
        "coachTip": "Be exact, even if the answer is not much. 'So far I've done ..., and I still need to ...' sounds honest and organised.",
        "branches": [
          {
            "condition": [
              "ill",
              "sick",
              "hospital",
              "flu",
              "fever",
              "unwell"
            ],
            "reply": "I'm sorry to hear that. It can't have been an easy time. How much of the essay have you got at the moment?",
            "coachTip": "Keep the personal part short and move on to the work: 'So far I've done ..., and I still need to ...'"
          },
          {
            "condition": [
              "job",
              "shift",
              "shifts",
              "part-time"
            ],
            "reply": "It's hard to fit a job around a degree, I know. How much of the essay have you got at the moment?",
            "coachTip": "Say what is done first, then what is missing: 'So far I've done ..., and I still need to ...'"
          },
          {
            "condition": [
              "other essays",
              "exams",
              "assignments",
              "three essays",
              "two essays",
              "same week",
              "an exam",
              "my exam"
            ],
            "reply": "Yes, everything does seem to land in the same week. How much of the essay have you got at the moment?",
            "coachTip": "Say what is done first, then what is missing: 'So far I've done ..., and I still need to ...'"
          }
        ],
        "recasts": {
          "i very need more time": "I really need more time"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "half",
          "draft",
          "plan",
          "notes",
          "written",
          "started",
          "introduction",
          "reading",
          "sources",
          "still",
          "far",
          "pages"
        ],
        "partnerReply": "Right, thanks for telling me. Here's my difficulty, though. Everyone else has the same deadline. What do I say to a student who works all night to hand it in on Friday?",
        "coachTip": "Accept the point before you answer it: 'I completely understand that it has to be fair. In my case ...'",
        "branches": [
          {
            "condition": [
              "haven't started",
              "not started",
              "nothing",
              "haven't written",
              "not much",
              "don't have"
            ],
            "reply": "Thank you for being honest. I'd rather know now. Here's my difficulty, though. Everyone else has the same deadline. What do I say to a student who works all night to hand it in on Friday?",
            "coachTip": "Accept the point before you answer it: 'I completely understand that it has to be fair. In my case ...'"
          },
          {
            "condition": [
              "half",
              "draft",
              "nearly",
              "almost",
              "most of"
            ],
            "reply": "Good, so there's something to build on. Here's my difficulty, though. Everyone else has the same deadline. What do I say to a student who works all night to hand it in on Friday?",
            "coachTip": "Accept the point before you answer it: 'I completely understand that it has to be fair. In my case ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "fair",
          "understand",
          "situation",
          "reason",
          "others",
          "students",
          "different",
          "rule",
          "same",
          "marks",
          "ask",
          "because"
        ],
        "partnerReply": "I can see it isn't simple. If I do this, I need something definite from you, not just a bit more time. What date are you asking for?",
        "coachTip": "Ask for a clear date and say why it is realistic: 'Would it be possible to have until ...? That would give me time to ...'",
        "branches": [
          {
            "condition": [
              "penalty",
              "lose marks",
              "lose some marks",
              "lower mark",
              "fewer marks",
              "deduct"
            ],
            "reply": "I appreciate the offer, but I'd rather not take marks off if we can plan this properly. What date are you asking for?",
            "coachTip": "Ask for a clear date and say why it is realistic: 'Would it be possible to have until ...? That would give me time to ...'"
          },
          {
            "condition": [
              "fair",
              "unfair"
            ],
            "reply": "Fairness is the awkward part, yes. If I do this, I need something definite from you, not just a bit more time. What date are you asking for?",
            "coachTip": "Ask for a clear date and say why it is realistic: 'Would it be possible to have until ...? That would give me time to ...'"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "until",
          "monday",
          "tuesday",
          "wednesday",
          "week",
          "days",
          "friday",
          "weekend",
          "date",
          "possible",
          "extra",
          "next"
        ],
        "partnerReply": "Hmm. I have my own deadline for the marks, so there isn't much room. Before I say yes, could you send me what you've got by tomorrow evening, even if it's rough?",
        "coachTip": "Say what you can do, not only yes or no: 'What I can promise is a rough version by ...'",
        "branches": [
          {
            "condition": [
              "two weeks",
              "three weeks",
              "fortnight",
              "month"
            ],
            "reply": "That's more than I can give you, I'm afraid. I have my own deadline for the marks, so a week is the most I can do. Before I say yes to that, could you send me what you've got by tomorrow evening, even if it's rough?",
            "coachTip": "Meet the lecturer halfway: 'A week would still help a lot. What I can promise is ...'"
          },
          {
            "condition": [
              "a week",
              "one week",
              "one more week",
              "next friday",
              "seven days"
            ],
            "reply": "A week is about my limit, but I could live with it. Before I say yes, could you send me what you've got by tomorrow evening, even if it's rough?",
            "coachTip": "Say what you can do, not only yes or no: 'What I can promise is a rough version by ...'"
          },
          {
            "condition": [
              "monday",
              "tuesday",
              "weekend",
              "sunday",
              "few days",
              "two days",
              "three days"
            ],
            "reply": "That sounds manageable. Before I say yes, could you send me what you've got by tomorrow evening, even if it's rough?",
            "coachTip": "Say what you can do, not only yes or no: 'What I can promise is a rough version by ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "yes",
          "sure",
          "send",
          "rough",
          "tomorrow",
          "promise",
          "email",
          "evening",
          "tonight",
          "course",
          "sections",
          "can"
        ],
        "partnerReply": "All right, you can have the extra time. But I can only do this once. What will you do if something else goes wrong?",
        "coachTip": "Show that you have a plan: 'If that happens, I'll ...' is stronger than 'I'll try my best'.",
        "branches": [
          {
            "condition": [
              "can't",
              "cannot",
              "not sure",
              "too soon",
              "difficult",
              "not possible"
            ],
            "reply": "Then Thursday will do, and I don't mind if it's only notes. You can have the extra time, but I can only do this once. What will you do if something else goes wrong?",
            "coachTip": "Show that you have a plan: 'If that happens, I'll ...' is stronger than 'I'll try my best'."
          },
          {
            "condition": [
              "yes",
              "sure",
              "of course",
              "no problem",
              "definitely",
              "promise"
            ],
            "reply": "Good, that makes me a lot more comfortable. You can have the extra time, but I can only do this once. What will you do if something else goes wrong?",
            "coachTip": "Show that you have a plan: 'If that happens, I'll ...' is stronger than 'I'll try my best'."
          },
          {
            "condition": "negative",
            "reply": "Then Thursday will do, and I don't mind if it's only notes. You can have the extra time, but I can only do this once. What will you do if something else goes wrong?",
            "coachTip": "Show that you have a plan: 'If that happens, I'll ...' is stronger than 'I'll try my best'."
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "tell",
          "email",
          "contact",
          "early",
          "hand in",
          "whatever",
          "finish",
          "plan",
          "thank",
          "promise",
          "confirm",
          "send"
        ],
        "partnerReply": "All right. Send me a short email today with what we've agreed, so we both have it in writing. And if there's any trouble, come early, as you did this time. Good luck with it.",
        "coachTip": "After a talk like this, a two-line email helps: 'Just to confirm what we've agreed, I'll hand in the essay on ...'",
        "branches": [
          {
            "condition": [
              "email",
              "tell you",
              "let you know",
              "contact you",
              "come and see"
            ],
            "reply": "Yes, please do. An early message is much easier to deal with than a late essay. Put what we've agreed in a short email today, so we both have it in writing. Good luck with it.",
            "coachTip": "In your email, start with thanks, then the date: 'Thank you for your time. Just to confirm what we've agreed ...'"
          },
          {
            "condition": [
              "thank",
              "grateful",
              "appreciate"
            ],
            "reply": "You're welcome. Put what we've agreed in a short email today, so we both have it in writing. Good luck with it.",
            "coachTip": "In your email, start with thanks, then the date: 'Thank you for your time. Just to confirm what we've agreed ...'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c1-extension-surprise-1",
        "question": "Would they think it was fair?",
        "coachTip": "Don't argue against the other students. Agree that fairness matters, then say what is different: 'I can see why they might mind, but ...'",
        "contextHint": "The lecturer tests whether your request is fair"
      }
    ]
  },
  {
    "id": "c1-seminar",
    "cefrLevel": "C1",
    "title": "Seminar: Should University Be Free?",
    "setting": "A small university seminar. The group is discussing who should pay for a degree, and the tutor turns to you first.",
    "partnerRole": "Seminar Tutor",
    "learnerRole": "Student",
    "learnerGoal": "Give your view with a reason and an example, respond to a different opinion, and say where your view has limits.",
    "phraseBox": [
      "I tend to think that ...",
      "A good example of this is ...",
      "That's a fair point.",
      "I wonder whether ...",
      "I'd make an exception for ...",
      "I can see why someone would say that ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Right, let's get started. Today's question is whether university should be free for everyone. There's no correct answer, so just start us off. What's your view?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "free",
          "think",
          "pay",
          "money",
          "government",
          "tax",
          "everyone",
          "students",
          "fees",
          "education",
          "should",
          "because"
        ],
        "partnerReply": "Okay, let's work with that. Can you give us an example? It could be someone you know, or a country you've heard about.",
        "coachTip": "One small, real example is enough: 'A good example of this is my cousin, who ...'",
        "branches": [
          {
            "condition": [
              "depends",
              "both sides",
              "not sure",
              "partly"
            ],
            "reply": "Not being completely for or against is fine here, as long as we look at real cases. Can you give us an example? It could be someone you know, or a country you've heard about.",
            "coachTip": "Use the example to show what it depends on: 'For someone like my cousin, who ..., it would ...'"
          },
          {
            "condition": [
              "poor",
              "afford",
              "equal",
              "chance",
              "opportunity",
              "opportunities",
              "low-income"
            ],
            "reply": "So part of this is about who gets the chance to go. Can you give us an example? It could be someone you know, or a country you've heard about.",
            "coachTip": "One small, real example is enough: 'A good example of this is my cousin, who ...'"
          },
          {
            "condition": [
              "tax",
              "taxes",
              "government",
              "budget",
              "expensive"
            ],
            "reply": "So part of this is about where the money comes from. Can you give us an example? It could be someone you know, or a country you've heard about.",
            "coachTip": "One small, real example is enough: 'A good example of this is my cousin, who ...'"
          }
        ],
        "recasts": {
          "i am agree": "I agree"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "example",
          "cousin",
          "friend",
          "country",
          "vietnam",
          "family",
          "loan",
          "work",
          "degree",
          "study",
          "left",
          "paid"
        ],
        "partnerReply": "Okay, thanks. Now let me bring in another view. Daniel said last week that a plumber who never went to university shouldn't have to pay for someone else's degree. Does he have a point?",
        "coachTip": "You can accept part of an idea and still question it: 'That's a fair point, though I wonder whether ...'",
        "branches": [
          {
            "condition": [
              "cousin",
              "friend",
              "brother",
              "sister",
              "neighbour",
              "my parents"
            ],
            "reply": "Thanks, it's useful to have a real person in mind. Now let me bring in another view. Daniel said last week that a plumber who never went to university shouldn't have to pay for someone else's degree. Does he have a point?",
            "coachTip": "You can accept part of an idea and still question it: 'That's a fair point, though I wonder whether ...'"
          },
          {
            "condition": [
              "vietnam",
              "my country",
              "germany",
              "norway",
              "finland",
              "america",
              "england",
              "scotland"
            ],
            "reply": "Thanks, it's useful to have a real place in mind. Now let me bring in another view. Daniel said last week that a plumber who never went to university shouldn't have to pay for someone else's degree. Does he have a point?",
            "coachTip": "You can accept part of an idea and still question it: 'That's a fair point, though I wonder whether ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "point",
          "agree",
          "but",
          "plumber",
          "doctor",
          "everyone",
          "benefit",
          "society",
          "tax",
          "pay",
          "fair",
          "wonder"
        ],
        "partnerReply": "Okay. So let's find the edges of your view. Is there any student, or any kind of course, that you'd treat differently?",
        "coachTip": "Saying where your view stops makes it stronger, not weaker: 'I'd make an exception for ...'",
        "branches": [
          {
            "condition": [
              "disagree",
              "don't agree",
              "don't think",
              "missing something",
              "wrong",
              "doesn't have a point"
            ],
            "reply": "So Daniel hasn't persuaded you. Fair enough. Now let's find the edges of your own view. Is there any student, or any kind of course, that you'd treat differently?",
            "coachTip": "Saying where your view stops makes it stronger, not weaker: 'I'd make an exception for ...'"
          },
          {
            "condition": [
              "agree",
              "fair point",
              "good point",
              "has a point",
              "he's right"
            ],
            "reply": "So you can see where Daniel's coming from. Now let's find the edges of your own view. Is there any student, or any kind of course, that you'd treat differently?",
            "coachTip": "Saying where your view stops makes it stronger, not weaker: 'I'd make an exception for ...'"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "exception",
          "rich",
          "poor",
          "families",
          "income",
          "medicine",
          "doctors",
          "same",
          "everyone",
          "course",
          "students",
          "treat"
        ],
        "partnerReply": "I see. Let me try a harder one. Suppose there's only enough money to help universities or primary schools, not both. Which would you choose?",
        "coachTip": "Choose, then give one reason: 'If I really had to choose, I'd say ..., mainly because ...'",
        "branches": [
          {
            "condition": [
              "doctor",
              "nurse",
              "nursing",
              "medicine",
              "teachers",
              "engineer",
              "science",
              "art"
            ],
            "reply": "People often single out certain subjects, and the other departments never like it. Let me try a harder one. Suppose there's only enough money to help universities or primary schools, not both. Which would you choose?",
            "coachTip": "Choose, then give one reason: 'If I really had to choose, I'd say ..., mainly because ...'"
          },
          {
            "condition": [
              "rich",
              "poor",
              "income",
              "wealthy",
              "afford"
            ],
            "reply": "Family income is one way to do it, though somebody has to decide where the line is. Let me try a harder one. Suppose there's only enough money to help universities or primary schools, not both. Which would you choose?",
            "coachTip": "Choose, then give one reason: 'If I really had to choose, I'd say ..., mainly because ...'"
          },
          {
            "condition": [
              "the same",
              "no exceptions",
              "treat everyone",
              "equally"
            ],
            "reply": "One rule for everybody is at least easy to explain. Let me try a harder one. Suppose there's only enough money to help universities or primary schools, not both. Which would you choose?",
            "coachTip": "Choose, then give one reason: 'If I really had to choose, I'd say ..., mainly because ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "primary",
          "school",
          "schools",
          "universities",
          "choose",
          "children",
          "because",
          "early",
          "important",
          "both",
          "mainly",
          "say"
        ],
        "partnerReply": "It's an uncomfortable choice, and I don't think this room would agree on it. What would you say to someone who sees it the other way?",
        "coachTip": "Begin with the other person's best reason: 'I can see why someone would say that ... Even so, ...'",
        "branches": [
          {
            "condition": [
              "both",
              "split",
              "share",
              "half"
            ],
            "reply": "Sharing it out is tempting, but then neither gets enough. That's the trouble with this one. What would you say to someone who wants you to pick a side?",
            "coachTip": "It's fine to refuse a choice if you explain why: 'I don't think we have to choose, because ...'"
          },
          {
            "condition": [
              "primary",
              "children",
              "early"
            ],
            "reply": "The early years come up every time we have this discussion. I don't think the whole room would agree, though. What would you say to someone who sees it the other way?",
            "coachTip": "Begin with the other person's best reason: 'I can see why someone would say that ... Even so, ...'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "see",
          "understand",
          "why",
          "but",
          "point",
          "even",
          "respect",
          "however",
          "still",
          "would",
          "think",
          "agree"
        ],
        "partnerReply": "Thank you. It isn't easy to go first and then have me push you on every point. Let's leave it there for now and hear what the others think.",
        "coachTip": "In a seminar you don't need to win. A good last line leaves room for others: 'That's how I see it, but I'd be interested to hear what others think.'",
        "branches": [
          {
            "condition": [
              "i can see why",
              "i understand",
              "good point",
              "fair point",
              "respect",
              "i see why"
            ],
            "reply": "That's helpful. When you take the other side seriously like that, people keep listening. Thank you for starting us off. Let's hear what the others think.",
            "coachTip": "You showed respect for the other view. Next time, try adding one question for the group, such as 'Has anyone seen this work in practice?'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c1-seminar-surprise-1",
        "question": "Or is he missing something?",
        "coachTip": "You don't have to pick a side completely. Try 'He's right that ..., but I'm not sure it follows that ...'",
        "contextHint": "The tutor asks you to weigh up another view"
      }
    ]
  },
  {
    "id": "c1-talk-questions",
    "cefrLevel": "C1",
    "title": "Questions After Your Talk",
    "setting": "You have just given a short talk about a survey you did. You asked forty students at your university about sleep. Those who used their phones in bed said they slept worse. Now someone has a question.",
    "partnerRole": "Audience Member",
    "learnerRole": "Speaker",
    "learnerGoal": "Answer polite but difficult questions: admit limits, be careful with claims, and finish with a clear message.",
    "phraseBox": [
      "That's a really good question.",
      "If I've understood you correctly ...",
      "What we can say is that ...",
      "We can't be sure that ...",
      "One thing I would change is ...",
      "The main thing to remember is ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Thanks, I enjoyed that. I have a question about the survey. You asked forty students, all from one university. How much can we really learn from that?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "small",
          "forty",
          "students",
          "limit",
          "learn",
          "only",
          "start",
          "university",
          "general",
          "careful",
          "question",
          "say"
        ],
        "partnerReply": "Okay, thanks. I also wondered about something else. Maybe people who can't sleep pick up their phones because they're awake anyway. How do you know the phone is the cause?",
        "coachTip": "Separate what you know from what you don't: 'What we can say is that ... We can't be sure that ...'",
        "branches": [
          {
            "condition": [
              "repeat",
              "say that again",
              "rephrase",
              "what do you mean",
              "understood you"
            ],
            "reply": "Yes, I meant that forty is quite a small group. But let me move on to what I really wanted to ask. Maybe people who can't sleep pick up their phones because they're awake anyway. How do you know the phone is the cause?",
            "coachTip": "Checking the question gives you time and avoids a wrong answer. Now separate what you know from what you don't: 'What we can say is that ...'"
          },
          {
            "condition": [
              "small",
              "limit",
              "limited",
              "limitation",
              "not enough",
              "more students"
            ],
            "reply": "Thanks for being open about the limits. I also wondered about something else. Maybe people who can't sleep pick up their phones because they're awake anyway. How do you know the phone is the cause?",
            "coachTip": "Separate what you know from what you don't: 'What we can say is that ... We can't be sure that ...'"
          }
        ],
        "recasts": {
          "i have asked them last month": "I asked them last month"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "cause",
          "know",
          "sure",
          "phone",
          "sleep",
          "both",
          "link",
          "might",
          "other",
          "reasons",
          "said",
          "say"
        ],
        "partnerReply": "Right, I see. Let me put it in a practical way. Imagine a student who sleeps badly comes up to you after this talk and asks for help. What would you tell them?",
        "coachTip": "Give advice that is no stronger than your evidence: 'It might be worth trying ...' rather than 'You must ...'",
        "branches": [
          {
            "condition": [
              "don't know",
              "can't be sure",
              "can't say",
              "can't prove",
              "not sure",
              "doesn't prove",
              "other reasons"
            ],
            "reply": "I appreciate that. Not every speaker would admit it. Let me put it in a practical way. Imagine a student who sleeps badly comes up to you after this talk and asks for help. What would you tell them?",
            "coachTip": "Give advice that is no stronger than your evidence: 'It might be worth trying ...' rather than 'You must ...'"
          },
          {
            "condition": [
              "they said",
              "told us",
              "told me",
              "students said",
              "their answers"
            ],
            "reply": "So it comes from the students' own answers. Let me put it in a practical way. Imagine a student who sleeps badly comes up to you after this talk and asks for help. What would you tell them?",
            "coachTip": "Give advice that is no stronger than your evidence: 'It might be worth trying ...' rather than 'You must ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "phone",
          "try",
          "bed",
          "bedroom",
          "advice",
          "suggest",
          "might",
          "week",
          "tell",
          "turn",
          "leave",
          "help"
        ],
        "partnerReply": "Okay. There's one thing that bothers me, though. I couldn't tell you how long I slept last night, not exactly. Can we trust what the students told you?",
        "coachTip": "Don't rush to defend your work. 'You're right that ..., and that's why I ...' sounds more confident than 'No, but ...'",
        "branches": [
          {
            "condition": [
              "depends",
              "might",
              "careful",
              "wouldn't",
              "not sure",
              "maybe"
            ],
            "reply": "I like that you're not promising too much. There's one thing that bothers me, though. I couldn't tell you how long I slept last night, not exactly. Can we trust what the students told you?",
            "coachTip": "Don't rush to defend your work. 'You're right that ..., and that's why I ...' sounds more confident than 'No, but ...'"
          },
          {
            "condition": [
              "phone",
              "bedroom",
              "another room",
              "turn off",
              "switch off"
            ],
            "reply": "That's simple enough, and it's free. There's one thing that bothers me, though. I couldn't tell you how long I slept last night, not exactly. Can we trust what the students told you?",
            "coachTip": "Don't rush to defend your work. 'You're right that ..., and that's why I ...' sounds more confident than 'No, but ...'"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "trust",
          "remember",
          "right",
          "true",
          "memory",
          "measure",
          "app",
          "problem",
          "honest",
          "well",
          "exact",
          "agree"
        ],
        "partnerReply": "Fair enough. So imagine you could do the whole thing again, with more time and some money. What would you do differently?",
        "coachTip": "Turn a weakness into a next step: 'One thing I would change is ... That would show us whether ...'",
        "branches": [
          {
            "condition": [
              "app",
              "watch",
              "watches",
              "measure",
              "device",
              "record",
              "diary"
            ],
            "reply": "Measuring it would certainly give you something firmer. So imagine you could do the whole thing again, with more time and some money. What else would you do differently?",
            "coachTip": "Turn a weakness into a next step: 'One thing I would change is ... That would show us whether ...'"
          },
          {
            "condition": [
              "you're right",
              "good point",
              "fair point",
              "weakness",
              "limitation",
              "i agree"
            ],
            "reply": "Thanks for taking that so well. So imagine you could do the whole thing again, with more time and some money. What would you do differently?",
            "coachTip": "Turn a weakness into a next step: 'One thing I would change is ... That would show us whether ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "change",
          "bigger",
          "more",
          "students",
          "longer",
          "compare",
          "group",
          "ask",
          "universities",
          "measure",
          "weeks",
          "different"
        ],
        "partnerReply": "Okay. Last question, I promise. Most of us will have forgotten the details by tomorrow. What's the one thing you'd like us to remember?",
        "coachTip": "One short sentence is enough. Say it slowly and stop: 'The main thing to remember is ...'",
        "branches": [
          {
            "condition": [
              "bigger",
              "larger",
              "more students",
              "more people",
              "other universities",
              "another university"
            ],
            "reply": "Yes, a wider group would make me more confident. Last question, I promise. Most of us will have forgotten the details by tomorrow. What's the one thing you'd like us to remember?",
            "coachTip": "One short sentence is enough. Say it slowly and stop: 'The main thing to remember is ...'"
          },
          {
            "condition": [
              "longer",
              "several weeks",
              "few weeks",
              "months",
              "whole year"
            ],
            "reply": "Following people over time would be interesting. Last question, I promise. Most of us will have forgotten the details by tomorrow. What's the one thing you'd like us to remember?",
            "coachTip": "One short sentence is enough. Say it slowly and stop: 'The main thing to remember is ...'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "remember",
          "main",
          "phone",
          "sleep",
          "bed",
          "small",
          "habit",
          "thing",
          "try",
          "careful",
          "thank",
          "better"
        ],
        "partnerReply": "Thank you. You've been very patient with all my questions, so I'll let someone else have a turn. It was a really interesting talk.",
        "coachTip": "To close, thank the person and move on: 'Thanks, those were helpful questions. Does anyone else have one?'",
        "branches": [
          {
            "condition": [
              "phone",
              "phones"
            ],
            "reply": "Thank you. I'll think of you when I pick up my phone in bed tonight. I've had more than my share of time, so I'll let someone else ask now.",
            "coachTip": "To close, thank the person and move on: 'Thanks, those were helpful questions. Does anyone else have one?'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c1-talk-questions-surprise-1",
        "question": "Would you tell them to keep the phone out of the bedroom?",
        "coachTip": "A direct question needs a direct start: 'Yes, I probably would, but ...' or 'Not necessarily, because ...'",
        "contextHint": "A listener wants a clear piece of advice"
      }
    ]
  },
  {
    "id": "c1-supervisor",
    "cefrLevel": "C1",
    "title": "Talking Through a Research Idea",
    "setting": "Your supervisor's office. You need a topic for your final project, and you've brought an idea. It can be about anything that interests you.",
    "partnerRole": "Supervisor",
    "learnerRole": "Student",
    "learnerGoal": "Explain your idea clearly, make it smaller when your supervisor pushes you, and show you have thought about problems.",
    "phraseBox": [
      "What I'd like to find out is ...",
      "I'm particularly interested in ...",
      "I could narrow it down to ...",
      "My plan is to ...",
      "One possible problem is ...",
      "Could I check that I've understood?"
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Come in, sit down. So, you've got an idea for your project. Tell me about it in a sentence or two.",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "idea",
          "interested",
          "project",
          "about",
          "why",
          "how",
          "people",
          "study",
          "look",
          "find",
          "topic",
          "students"
        ],
        "partnerReply": "Okay, let me see if I can get to the heart of it. If you had to put it as one question, what would the question be?",
        "coachTip": "Make it a real question with a question word: 'What I'd like to find out is why ...' or 'how ...'",
        "branches": [
          {
            "condition": [
              "not sure",
              "don't know",
              "no idea",
              "haven't decided",
              "two ideas"
            ],
            "reply": "That's fine, most people start there. Take the idea you like best, even if it's rough. If you had to put it as one question, what would the question be?",
            "coachTip": "It doesn't have to be perfect. Start with 'What I'd like to find out is ...' and see where it goes."
          },
          {
            "condition": [
              "interview",
              "interviews",
              "survey",
              "questionnaire",
              "experiment"
            ],
            "reply": "Good, you're already thinking about how to do it. Let's hold that for a minute. If you had to put your idea as one question, what would the question be?",
            "coachTip": "Make it a real question with a question word: 'What I'd like to find out is why ...' or 'how ...'"
          }
        ],
        "recasts": {
          "i am very interesting in this topic": "I'm very interested in this topic"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "why",
          "how",
          "what",
          "whether",
          "find",
          "question",
          "people",
          "does",
          "do",
          "change",
          "effect",
          "difference"
        ],
        "partnerReply": "All right, that's a start. My first reaction is that it's rather big for one project. How could you make it smaller?",
        "coachTip": "Don't take it as a no. Offer a smaller version: 'I could narrow it down to ...'",
        "branches": [
          {
            "condition": [
              "compare",
              "comparison",
              "difference",
              "differences"
            ],
            "reply": "A comparison is good, because it gives the project a clear shape. My first reaction is that it's still rather big. How could you make it smaller?",
            "coachTip": "Don't take it as a no. Offer a smaller version: 'I could narrow it down to ...'"
          },
          {
            "condition": [
              "effect",
              "affect",
              "influence",
              "impact",
              "cause"
            ],
            "reply": "So you'd be asking whether one thing changes another. That's interesting, but hard to show, and it's rather big for one project. How could you make it smaller?",
            "coachTip": "Don't take it as a no. Offer a smaller version: 'I could narrow it down to ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "narrow",
          "only",
          "one",
          "group",
          "focus",
          "just",
          "smaller",
          "city",
          "school",
          "age",
          "place",
          "limit"
        ],
        "partnerReply": "Okay. We can keep working on the size, and smaller is nearly always better. Now the practical part. How would you actually get your information?",
        "coachTip": "Describe the steps in order: 'My plan is to ..., and then ...' Simple verbs are fine.",
        "branches": [
          {
            "condition": [
              "don't want",
              "too small",
              "rather not",
              "keep it",
              "don't think it's too big"
            ],
            "reply": "I understand. Nobody likes cutting an idea they care about, and we can come back to that. Now the practical part. How would you actually get your information?",
            "coachTip": "Describe the steps in order: 'My plan is to ..., and then ...' Simple verbs are fine."
          },
          {
            "condition": [
              "only",
              "focus",
              "just one",
              "one group",
              "one school",
              "one city",
              "one class",
              "one place",
              "one university",
              "narrow"
            ],
            "reply": "Good, that should be easier to manage. Now the practical part. How would you actually get your information?",
            "coachTip": "Describe the steps in order: 'My plan is to ..., and then ...' Simple verbs are fine."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "interview",
          "survey",
          "ask",
          "read",
          "data",
          "collect",
          "online",
          "people",
          "questions",
          "talk",
          "plan",
          "articles"
        ],
        "partnerReply": "All right. You've got about four months, and something always takes longer than you expect. What do you think could go wrong?",
        "coachTip": "Name one real problem and what you would do about it: 'One possible problem is ... If that happens, I'll ...'",
        "branches": [
          {
            "condition": [
              "interview",
              "interviews",
              "talk to"
            ],
            "reply": "Interviews can give you wonderful detail, but they take a long time to go through afterwards. You've got about four months. What do you think could go wrong?",
            "coachTip": "Name one real problem and what you would do about it: 'One possible problem is ... If that happens, I'll ...'"
          },
          {
            "condition": [
              "survey",
              "questionnaire",
              "online form"
            ],
            "reply": "Surveys are quick to send out and slow to come back. You've got about four months. What do you think could go wrong?",
            "coachTip": "Name one real problem and what you would do about it: 'One possible problem is ... If that happens, I'll ...'"
          },
          {
            "condition": [
              "books",
              "articles",
              "documents",
              "newspapers",
              "existing data"
            ],
            "reply": "Using material that already exists should save you some time. You've got about four months. What do you think could go wrong?",
            "coachTip": "Name one real problem and what you would do about it: 'One possible problem is ... If that happens, I'll ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "problem",
          "time",
          "people",
          "answer",
          "enough",
          "late",
          "find",
          "reply",
          "wrong",
          "difficult",
          "might",
          "happens"
        ],
        "partnerReply": "It's better to think about that now than in month three. Let me ask you the hard question, then. Apart from you and me, who would care about the answer?",
        "coachTip": "Name a real person or group and say how they could use it: 'It could help ... to ...'",
        "branches": [
          {
            "condition": [
              "reply",
              "not enough people",
              "enough people",
              "refuse",
              "say no",
              "volunteers",
              "participants"
            ],
            "reply": "Yes, people are always the hardest part to plan. It's better to think about that now. Let me ask you the hard question, then. Apart from you and me, who would care about the answer?",
            "coachTip": "Name a real person or group and say how they could use it: 'It could help ... to ...'"
          },
          {
            "condition": [
              "time",
              "deadline",
              "too slow",
              "too long"
            ],
            "reply": "Time is the usual one, yes. Leave yourself a spare few weeks at the end. Let me ask you the hard question, then. Apart from you and me, who would care about the answer?",
            "coachTip": "Name a real person or group and say how they could use it: 'It could help ... to ...'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "help",
          "useful",
          "teachers",
          "parents",
          "people",
          "students",
          "companies",
          "anyone",
          "because",
          "understand",
          "care",
          "could"
        ],
        "partnerReply": "All right. I think there's something here worth trying. Write me one page with your question, your plan and the main risk, and bring it on Thursday. We'll go from there.",
        "coachTip": "Before you leave, repeat the task: 'Could I check that I've understood? You'd like one page by Thursday.'",
        "branches": [
          {
            "condition": [
              "not sure",
              "nobody",
              "no one",
              "don't know",
              "only me"
            ],
            "reply": "That's an honest answer. Keep asking yourself, because it will help you write the introduction. For now, write me one page with your question and your plan, and bring it on Thursday.",
            "coachTip": "Before you leave, repeat the task: 'Could I check that I've understood? You'd like one page by Thursday.'"
          },
          {
            "condition": [
              "teachers",
              "parents",
              "students",
              "companies",
              "schools",
              "doctors",
              "families",
              "young people"
            ],
            "reply": "Good. Keep them in mind when you write, and explain things so that they would understand. Write me one page with your question and your plan, and bring it on Thursday.",
            "coachTip": "Before you leave, repeat the task: 'Could I check that I've understood? You'd like one page by Thursday.'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c1-supervisor-surprise-1",
        "question": "Could you look at just one group or one place, for example?",
        "coachTip": "Take the suggestion and make it yours: 'Yes, I could narrow it down to ...' or 'Maybe, but I'd still like to include ...'",
        "contextHint": "Your supervisor offers a way to cut the topic down"
      }
    ]
  },
  {
    "id": "c2-podcast",
    "cefrLevel": "C2",
    "title": "Guest on a Podcast",
    "setting": "You're a guest on a podcast about everyday life. You wrote a short article saying that being bored now and then is good for us, and it was shared a lot.",
    "partnerRole": "Podcast Host",
    "learnerRole": "Guest",
    "learnerGoal": "Explain your idea in plain words, answer friendly criticism, and admit where the idea stops working.",
    "phraseBox": [
      "The basic idea is that ...",
      "What I'm really saying is ...",
      "You're right that ...",
      "I wouldn't go as far as to say ...",
      "Let me give you an example.",
      "To be honest ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Welcome back to the show. My guest today wrote a short article in defence of being bored, and a lot of you have shared it. So, for anyone who hasn't read it, what's the idea?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "bored",
          "boring",
          "idea",
          "phone",
          "time",
          "mind",
          "think",
          "nothing",
          "rest",
          "creative",
          "always",
          "busy"
        ],
        "partnerReply": "Okay, I'd like to test that against my own weekend, if I may. I was bored most of last Sunday and nothing wonderful happened. I just felt flat. What was I doing wrong?",
        "coachTip": "The host is half joking, so you can be light. Then make one clear point: 'Maybe nothing. What I'm really saying is ...'",
        "branches": [
          {
            "condition": [
              "phone",
              "phones",
              "screen",
              "screens",
              "scroll"
            ],
            "reply": "Yes, the phone. I take mine out in the lift, and that's a ten-second ride. But last Sunday I left it in a drawer, and I still didn't have one good idea. I just felt flat. What was I doing wrong?",
            "coachTip": "The host is half joking, so you can be light. Then make one clear point: 'Maybe nothing. What I'm really saying is ...'"
          },
          {
            "condition": [
              "ideas",
              "creative",
              "creativity",
              "imagination"
            ],
            "reply": "So good ideas need a bit of empty time. I'd love that to be true. But I was bored most of last Sunday and nothing wonderful happened. I just felt flat. What was I doing wrong?",
            "coachTip": "The host is half joking, so you can be light. Then make one clear point: 'Maybe nothing. What I'm really saying is ...'"
          }
        ],
        "recasts": {
          "i am boring when i have nothing to do": "I'm bored when I have nothing to do"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "nothing",
          "wrong",
          "time",
          "expect",
          "patient",
          "maybe",
          "wait",
          "walk",
          "phone",
          "ideas",
          "normal",
          "example"
        ],
        "partnerReply": "Okay, maybe I'll give it another try next Sunday. Now, there's a criticism you must have heard. Some people listening have two jobs and three children, and they'd give anything for an empty hour. Isn't it a bit rich to recommend boredom to them?",
        "coachTip": "Agree with the true part first: 'You're right that not everyone has the time. What I'm really saying is ...'",
        "branches": [
          {
            "condition": [
              "nothing wrong",
              "not wrong",
              "weren't doing",
              "didn't do anything wrong",
              "normal"
            ],
            "reply": "That's a relief, thank you. Now, there's a criticism you must have heard. Some people listening have two jobs and three children, and they'd give anything for an empty hour. Isn't it a bit rich to recommend boredom to them?",
            "coachTip": "Agree with the true part first: 'You're right that not everyone has the time. What I'm really saying is ...'"
          },
          {
            "condition": [
              "expect",
              "patient",
              "patience",
              "too soon",
              "give it time",
              "longer"
            ],
            "reply": "So I was in too much of a hurry. That does sound like me. Now, there's a criticism you must have heard. Some people listening have two jobs and three children, and they'd give anything for an empty hour. Isn't it a bit rich to recommend boredom to them?",
            "coachTip": "Agree with the true part first: 'You're right that not everyone has the time. What I'm really saying is ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "right",
          "time",
          "luxury",
          "minutes",
          "children",
          "work",
          "small",
          "busy",
          "bus",
          "everyone",
          "people",
          "moments"
        ],
        "partnerReply": "It's a difficult one, because it's easy to give advice from a comfortable chair. I include myself in that. Is there a point where your argument falls apart?",
        "coachTip": "Say where your idea ends before someone else does: 'I wouldn't say this about ...' It makes the rest easier to believe.",
        "branches": [
          {
            "condition": [
              "minutes",
              "small moments",
              "bus",
              "queue",
              "shower",
              "washing up"
            ],
            "reply": "So this could be small gaps in the day, not a whole free afternoon. That's easier to imagine. Still, I want to push you a little. Is there a point where your argument falls apart?",
            "coachTip": "Say where your idea ends before someone else does: 'I wouldn't say this about ...' It makes the rest easier to believe."
          },
          {
            "condition": [
              "you're right",
              "fair point",
              "good point",
              "that's true",
              "they have a point",
              "i agree"
            ],
            "reply": "I appreciate that. Not every guest would say that. So let me push you a little further. Is there a point where your argument falls apart?",
            "coachTip": "Say where your idea ends before someone else does: 'I wouldn't say this about ...' It makes the rest easier to believe."
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "point",
          "lonely",
          "sad",
          "school",
          "job",
          "long",
          "some",
          "people",
          "work",
          "when",
          "different",
          "course"
        ],
        "partnerReply": "Okay, that's useful to think about. Let me read you a message from a listener called Sofia. She writes: my son tells me he's bored every single day, and it drives me mad. What should she say to him?",
        "coachTip": "Give Sofia something she can really say or do. 'I'd be tempted to ...' sounds friendlier than 'She must ...'",
        "branches": [
          {
            "condition": [
              "no, it",
              "no, i",
              "don't think so",
              "don't think there",
              "always works",
              "never stops"
            ],
            "reply": "You're standing your ground, then. Let me put it to the test with a message from a listener called Sofia. She writes: my son tells me he's bored every single day, and it drives me mad. What should she say to him?",
            "coachTip": "Give Sofia something she can really say or do. 'I'd be tempted to ...' sounds friendlier than 'She must ...'"
          },
          {
            "condition": [
              "lonely",
              "loneliness",
              "sad",
              "depressed",
              "unhappy",
              "depression"
            ],
            "reply": "I'm glad you mentioned that. Being bored and being unhappy aren't the same thing. Let me read you a message from a listener called Sofia. She writes: my son tells me he's bored every single day, and it drives me mad. What should she say to him?",
            "coachTip": "Give Sofia something she can really say or do. 'I'd be tempted to ...' sounds friendlier than 'She must ...'"
          },
          {
            "condition": [
              "job",
              "jobs",
              "school",
              "lesson",
              "prison",
              "office"
            ],
            "reply": "Yes, being bored somewhere you can't leave is a different matter. Let me read you a message from a listener called Sofia. She writes: my son tells me he's bored every single day, and it drives me mad. What should she say to him?",
            "coachTip": "Give Sofia something she can really say or do. 'I'd be tempted to ...' sounds friendlier than 'She must ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "say",
          "tell",
          "son",
          "ask",
          "leave",
          "let",
          "play",
          "find",
          "fine",
          "okay",
          "outside",
          "help"
        ],
        "partnerReply": "Sofia, I hope there's something in that for you. We're nearly out of time, so let me finish with a personal one. Since you wrote the article, what have you changed in your own life?",
        "coachTip": "Be personal and specific. One small habit is more convincing than a big promise: 'To be honest, the only thing I've changed is ...'",
        "branches": [
          {
            "condition": [
              "play",
              "outside",
              "draw",
              "book",
              "books",
              "cook",
              "game",
              "build"
            ],
            "reply": "That gives Sofia something to try tonight, at least. We're nearly out of time, so let me finish with a personal one. Since you wrote the article, what have you changed in your own life?",
            "coachTip": "Be personal and specific. One small habit is more convincing than a big promise: 'To be honest, the only thing I've changed is ...'"
          },
          {
            "condition": [
              "leave him",
              "let him",
              "wait",
              "do nothing",
              "don't fix"
            ],
            "reply": "So perhaps she does less, not more. I suspect Sofia will like that. We're nearly out of time, so let me finish with a personal one. Since you wrote the article, what have you changed in your own life?",
            "coachTip": "Be personal and specific. One small habit is more convincing than a big promise: 'To be honest, the only thing I've changed is ...'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "phone",
          "changed",
          "walk",
          "now",
          "still",
          "less",
          "try",
          "sometimes",
          "bus",
          "honest",
          "leave",
          "bed"
        ],
        "partnerReply": "Well, that seems like a good place to stop. Thank you so much for coming on, and for letting me argue with you. To everyone at home, have a slightly boring week. You know I mean that kindly.",
        "coachTip": "End warmly and briefly: 'Thanks for having me. I enjoyed the difficult questions.'",
        "branches": [
          {
            "condition": [
              "phone",
              "phones"
            ],
            "reply": "Ah, the phone. I might try a week without mine and see how long I last. Thank you so much for coming on, and for letting me argue with you. To everyone at home, have a slightly boring week.",
            "coachTip": "End warmly and briefly: 'Thanks for having me. I enjoyed the difficult questions.'"
          },
          {
            "condition": [
              "nothing",
              "not much",
              "haven't changed",
              "not a lot"
            ],
            "reply": "Ha, that's honest, and it makes me like the article more. Thank you so much for coming on, and for letting me argue with you. To everyone at home, have a slightly boring week.",
            "coachTip": "End warmly and briefly: 'Thanks for having me. I enjoyed the difficult questions.'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c2-podcast-surprise-1",
        "question": "What would you say to them?",
        "coachTip": "Talk to those people, not about them: 'If that's you, I'm not asking you to ...'",
        "contextHint": "The host speaks up for busy listeners"
      }
    ]
  },
  {
    "id": "c2-contract",
    "cefrLevel": "C2",
    "title": "A Contract That Isn't Quite Fair",
    "setting": "You're a freelance translator. A publisher wants you to translate a book. The contract says you must make any number of changes for free, and you can't work for other publishers for a year.",
    "partnerRole": "Publishing Manager",
    "learnerRole": "Freelance Translator",
    "learnerGoal": "Say what is wrong with the contract, suggest a fair change with a reason, and keep the relationship friendly.",
    "phraseBox": [
      "I'm keen to work with you but ...",
      "My concern is that ...",
      "Would you be open to ...?",
      "What if we said ... instead?",
      "It would also mean that you ...",
      "I'd be happy to as long as ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Hi, thanks for calling. I hope the contract reached you. We're all looking forward to working with you on this book. How did you find it?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "contract",
          "concern",
          "changes",
          "year",
          "publishers",
          "free",
          "part",
          "problem",
          "happy",
          "read",
          "worried",
          "keen"
        ],
        "partnerReply": "Thanks. It's the same contract we send everybody, but I'd rather talk now than have a problem later. Which part would you most like to change?",
        "coachTip": "Name one part and say what it means for you: 'My concern is the part about ... In practice, it would mean ...'",
        "branches": [
          {
            "condition": [
              "any number",
              "free changes",
              "unlimited",
              "changes for free",
              "number of changes",
              "revisions"
            ],
            "reply": "Ah, the part about changes. You're not the first person to mention it. Tell me a bit more. How would it affect your work?",
            "coachTip": "Explain the effect, not just the feeling: 'In practice, it could mean that I ...'"
          },
          {
            "condition": [
              "other publishers",
              "other clients",
              "other companies",
              "for a year",
              "one year",
              "whole year"
            ],
            "reply": "Ah, the part about other publishers. You're not the first person to mention it. Tell me a bit more. How would it affect your work?",
            "coachTip": "Explain the effect, not just the feeling: 'In practice, it could mean that I ...'"
          }
        ],
        "recasts": {
          "the contract is not suitable with me": "The contract doesn't really suit me"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "changes",
          "free",
          "year",
          "money",
          "work",
          "income",
          "concern",
          "publishers",
          "mean",
          "risk",
          "unfair",
          "months"
        ],
        "partnerReply": "I see. Let me explain where it comes from. We've had our fingers burned once or twice, so these days we err on the side of caution. What would you suggest instead?",
        "coachTip": "Offer a middle way, not just a no: 'Would you be open to ...?' or 'What if we said ... instead?'",
        "branches": [
          {
            "condition": [
              "income",
              "living",
              "rent",
              "earn",
              "afford",
              "money",
              "paid"
            ],
            "reply": "I understand. You have to make a living. Let me explain where it comes from, though. We've had our fingers burned once or twice, so these days we err on the side of caution. What would you suggest instead?",
            "coachTip": "Offer a middle way, not just a no: 'Would you be open to ...?' or 'What if we said ... instead?'"
          },
          {
            "condition": [
              "endless",
              "no limit",
              "never finish",
              "too many",
              "unlimited",
              "any number"
            ],
            "reply": "I can see why no limit at all sounds alarming. Let me explain where it comes from, though. We've had our fingers burned once or twice, so these days we err on the side of caution. What would you suggest instead?",
            "coachTip": "Offer a middle way, not just a no: 'Would you be open to ...?' or 'What if we said ... instead?'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "open",
          "instead",
          "limit",
          "two",
          "three",
          "months",
          "extra",
          "only",
          "rounds",
          "book",
          "suggest",
          "what"
        ],
        "partnerReply": "Hmm. I can't decide that on my own. My director has to sign off any change, and she'll want to know why we should bend the rules for you. What should I tell her?",
        "coachTip": "Give a reason that helps them too: 'It would also mean that you ...'",
        "branches": [
          {
            "condition": [
              "rounds",
              "two sets",
              "three sets",
              "twice",
              "three times",
              "limit"
            ],
            "reply": "A clear number is easy to explain, at least. I can't decide it on my own, though. My director has to sign off any change, and she'll want to know why we should bend the rules for you. What should I tell her?",
            "coachTip": "Give a reason that helps them too: 'It would also mean that you ...'"
          },
          {
            "condition": [
              "months",
              "shorter",
              "until the book",
              "while i",
              "during the project"
            ],
            "reply": "A shorter time is something we could look at. I can't decide it on my own, though. My director has to sign off any change, and she'll want to know why we should bend the rules for you. What should I tell her?",
            "coachTip": "Give a reason that helps them too: 'It would also mean that you ...'"
          },
          {
            "condition": [
              "pay me",
              "extra pay",
              "extra fee",
              "fee",
              "charge",
              "hourly"
            ],
            "reply": "Extra money is always the harder conversation here, but I can ask. I can't decide it on my own. My director has to sign off any change, and she'll want to know why we should bend the rules for you. What should I tell her?",
            "coachTip": "Give a reason that helps them too: 'It would also mean that you ...'"
          },
          {
            "condition": [
              "no, i",
              "no, there",
              "not really",
              "won't sign",
              "not sign",
              "don't think so",
              "can't accept"
            ],
            "reply": "I'm sorry to hear that, because I don't want to lose you. I can't decide anything on my own, though. My director has to sign off any change, and she'll want to know why we should bend the rules for you. What should I tell her?",
            "coachTip": "Give a reason that helps them too: 'It would also mean that you ...'"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "tell",
          "better",
          "quality",
          "fair",
          "both",
          "time",
          "mean",
          "deliver",
          "experience",
          "clear",
          "also",
          "work"
        ],
        "partnerReply": "Okay, I'll take that to her. Between you and me, I doubt she'll agree to everything. If she'll only give way on one point, what should it be?",
        "coachTip": "Choose clearly and keep the door open: 'If I had to choose, it would be ... I'd still like to talk about the other one later.'",
        "branches": [
          {
            "condition": [
              "fair",
              "both sides",
              "both of us",
              "everyone"
            ],
            "reply": "She does like to hear that something works for both sides. Between you and me, I doubt she'll agree to everything. If she'll only give way on one point, what should it be?",
            "coachTip": "Choose clearly and keep the door open: 'If I had to choose, it would be ... I'd still like to talk about the other one later.'"
          },
          {
            "condition": [
              "experience",
              "on time",
              "deliver",
              "quality",
              "reliable",
              "good work",
              "better work"
            ],
            "reply": "That will help. She cares about getting good work on time. Between you and me, I doubt she'll agree to everything. If she'll only give way on one point, what should it be?",
            "coachTip": "Choose clearly and keep the door open: 'If I had to choose, it would be ... I'd still like to talk about the other one later.'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "choose",
          "changes",
          "year",
          "limit",
          "one",
          "publishers",
          "most",
          "important",
          "would",
          "other",
          "first",
          "later"
        ],
        "partnerReply": "Okay, I've made a note of that. I can't promise anything, but I'll do my best. Suppose I can get her to agree. Would you be ready to start on Monday?",
        "coachTip": "Say yes with a condition, politely: 'I'd be happy to, as long as we have the new version in writing.'",
        "branches": [
          {
            "condition": [
              "can't choose",
              "cannot choose",
              "both of them",
              "need both",
              "couldn't choose"
            ],
            "reply": "I hear you, and I'll ask for both. I just can't promise it. Suppose I can get her to agree. Would you be ready to start on Monday?",
            "coachTip": "Say yes with a condition, politely: 'I'd be happy to, as long as we have the new version in writing.'"
          },
          {
            "condition": [
              "publishers",
              "the year",
              "one year",
              "other clients",
              "other work"
            ],
            "reply": "That's the harder of the two, because she feels strongly about it. I'll do my best. Suppose I can get her to agree. Would you be ready to start on Monday?",
            "coachTip": "Say yes with a condition, politely: 'I'd be happy to, as long as we have the new version in writing.'"
          },
          {
            "condition": [
              "changes",
              "rounds",
              "revisions"
            ],
            "reply": "I thought you might say that, and it's probably the easier of the two. I'll do my best. Suppose I can get her to agree. Would you be ready to start on Monday?",
            "coachTip": "Say yes with a condition, politely: 'I'd be happy to, as long as we have the new version in writing.'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "happy",
          "long",
          "writing",
          "start",
          "monday",
          "yes",
          "new",
          "version",
          "signed",
          "ready",
          "contract",
          "thank"
        ],
        "partnerReply": "All right. I'll speak to her this afternoon and send you a new version as soon as I can. Please read it carefully before you sign. And thank you for telling me directly, I much prefer that.",
        "coachTip": "After the call, write down what was said: 'Thanks for your time today. As we discussed, ...'",
        "branches": [
          {
            "condition": [
              "can't start",
              "not monday",
              "need more time",
              "a week later",
              "later than",
              "not ready",
              "not on monday",
              "not sure"
            ],
            "reply": "That's all right, we can move the start date a little. I'll speak to her this afternoon and send you a new version. Thank you for telling me directly, I much prefer that.",
            "coachTip": "After the call, write down what was said: 'Thanks for your time today. As we discussed, ...'"
          },
          {
            "condition": [
              "in writing",
              "new version",
              "new contract",
              "signed",
              "written"
            ],
            "reply": "Of course. I'd want the same in your place, so nobody starts until we've both signed. I'll speak to her this afternoon. Thank you for telling me directly, I much prefer that.",
            "coachTip": "After the call, write down what was said: 'Thanks for your time today. As we discussed, ...'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c2-contract-surprise-1",
        "question": "Is there a version you'd be comfortable with?",
        "coachTip": "Show that you want a deal: 'Yes, I think there is. What if we said ... instead?'",
        "contextHint": "The manager asks you to make an offer"
      }
    ]
  },
  {
    "id": "c2-ethics",
    "cefrLevel": "C2",
    "title": "Should We Publish This?",
    "setting": "You and two friends run a student magazine. You've learned that Alex, the head of the student council, forgot to send the summer fair money to a charity for three months. It has all been paid now. You're deciding whether to publish the story.",
    "partnerRole": "Fellow Editor",
    "learnerRole": "Editor",
    "learnerGoal": "Weigh the public interest against the harm to one person, and help the group reach a decision everyone can defend.",
    "phraseBox": [
      "To me the bigger issue is ...",
      "I can see both sides but ...",
      "We'd have to be able to show that ...",
      "What if we focused on ...?",
      "People need to know that ...",
      "I could live with that if ..."
    ],
    "maxTurns": 6,
    "openingPartnerLine": "Okay, we need to decide tonight. It's true, we've checked it, and Alex doesn't deny it. I'm leaning towards publishing it, but I'd like to hear from you first. What do you think?",
    "dialogueScript": [
      {
        "turnIndex": 0,
        "expectedKeywords": [
          "publish",
          "think",
          "true",
          "alex",
          "money",
          "charity",
          "people",
          "mistake",
          "know",
          "hurt",
          "embarrassing",
          "sure"
        ],
        "partnerReply": "Okay. I keep going back and forth on it myself. People gave that money in good faith, so perhaps they have a right to know what became of it. How much weight should Alex's feelings carry against that?",
        "coachTip": "Weigh the two things against each other: 'It matters, but does it matter more than ...?' or 'To me, the bigger issue is ...'",
        "branches": [
          {
            "condition": [
              "shouldn't",
              "should not",
              "don't think we should",
              "don't agree",
              "disagree",
              "not publish",
              "wouldn't publish",
              "against",
              "don't publish",
              "do not publish",
              "don't print",
              "keep it quiet",
              "keep it private"
            ],
            "reply": "I thought you might say that, and I'm not trying to be cruel. People gave that money in good faith, so perhaps they have a right to know what became of it. How much weight should Alex's feelings carry against that?",
            "coachTip": "Weigh the two things against each other: 'It matters, but does it matter more than ...?' or 'To me, the bigger issue is ...'"
          },
          {
            "condition": [
              "should publish",
              "i agree with you",
              "should print",
              "let's publish",
              "have a right",
              "right to know"
            ],
            "reply": "So we both lean the same way. That makes me want to be extra careful. People gave that money in good faith, so perhaps they have a right to know what became of it. How much weight should Alex's feelings carry against that?",
            "coachTip": "Weigh the two things against each other: 'It matters, but does it matter more than ...?' or 'To me, the bigger issue is ...'"
          }
        ],
        "recasts": {
          "i am not agree": "I don't agree"
        }
      },
      {
        "turnIndex": 1,
        "expectedKeywords": [
          "feelings",
          "count",
          "matter",
          "mistake",
          "bigger",
          "issue",
          "money",
          "harm",
          "people",
          "trust",
          "both",
          "know"
        ],
        "partnerReply": "Mm. I don't think there's an easy answer. Suppose we sat on it and it came out later. People would say we'd closed ranks to protect a friend. How would we answer them?",
        "coachTip": "Admit the risk, then answer it: 'They might say that, and we'd have to be able to show that ...'",
        "branches": [
          {
            "condition": [
              "mistake",
              "forgot",
              "forget",
              "accident",
              "on purpose",
              "human"
            ],
            "reply": "I agree there's a difference between forgetting and stealing. But not everyone will see it that way. Suppose we sat on it and it came out later. People would say we'd closed ranks to protect a friend. How would we answer them?",
            "coachTip": "Admit the risk, then answer it: 'They might say that, and we'd have to be able to show that ...'"
          },
          {
            "condition": [
              "bully",
              "bullied",
              "online",
              "comments",
              "hurt",
              "ashamed",
              "feelings",
              "harm"
            ],
            "reply": "That worries me as well. A story like this can follow someone around for years. But there's another side to it. Suppose we sat on it and it came out later. People would say we'd closed ranks to protect a friend. How would we answer them?",
            "coachTip": "Admit the risk, then answer it: 'They might say that, and we'd have to be able to show that ...'"
          }
        ]
      },
      {
        "turnIndex": 2,
        "expectedKeywords": [
          "say",
          "show",
          "fair",
          "same",
          "friend",
          "explain",
          "reason",
          "decided",
          "honest",
          "answer",
          "truth",
          "treat"
        ],
        "partnerReply": "All right. I'd be a bit nervous either way, to be honest. Maybe it isn't a simple yes or no. How could we tell this story without making it all about Alex?",
        "coachTip": "Suggest instead of insisting: 'What if we focused on ... rather than ...?'",
        "branches": [
          {
            "condition": [
              "no, we",
              "no, i",
              "no, not",
              "couldn't",
              "could not",
              "not really",
              "not completely",
              "don't think so"
            ],
            "reply": "Then perhaps that tells us something. Maybe it isn't a simple yes or no. How could we tell this story without making it all about Alex?",
            "coachTip": "Suggest instead of insisting: 'What if we focused on ... rather than ...?'"
          },
          {
            "condition": [
              "same",
              "anyone",
              "anybody else",
              "another student",
              "someone else"
            ],
            "reply": "That's a good test, whether we'd do the same for someone we didn't know. Maybe it isn't a simple yes or no. How could we tell this story without making it all about Alex?",
            "coachTip": "Suggest instead of insisting: 'What if we focused on ... rather than ...?'"
          },
          {
            "condition": [
              "honest",
              "truth",
              "explain",
              "our reasons",
              "open about"
            ],
            "reply": "Being open about it is probably the only answer that works. Maybe it isn't a simple yes or no. How could we tell this story without making it all about Alex?",
            "coachTip": "Suggest instead of insisting: 'What if we focused on ... rather than ...?'"
          }
        ]
      },
      {
        "turnIndex": 3,
        "expectedKeywords": [
          "focus",
          "name",
          "money",
          "council",
          "system",
          "rule",
          "process",
          "without",
          "checks",
          "future",
          "story",
          "happened"
        ],
        "partnerReply": "Okay. Let's say we try to write it like that and see how it looks. What I don't want is something so watered down that nobody can tell what happened. Which facts would we have to keep?",
        "coachTip": "Separate what readers need from what is only interesting: 'People need to know that ..., but they don't need to know ...'",
        "branches": [
          {
            "condition": [
              "shouldn't publish",
              "don't publish",
              "not publish",
              "don't think we can",
              "can't be done",
              "impossible"
            ],
            "reply": "You may be right that it can't be done well. Let's at least try it on paper before we give up. What I don't want is something so watered down that nobody can tell what happened. Which facts would we have to keep?",
            "coachTip": "Separate what readers need from what is only interesting: 'People need to know that ..., but they don't need to know ...'"
          },
          {
            "condition": [
              "system",
              "rule",
              "rules",
              "process",
              "checks",
              "council",
              "how the money"
            ],
            "reply": "So the story is how the money is looked after, not who forgot. I like that more than I expected to. What I don't want is something so watered down that nobody can tell what happened. Which facts would we have to keep?",
            "coachTip": "Separate what readers need from what is only interesting: 'People need to know that ..., but they don't need to know ...'"
          },
          {
            "condition": [
              "name",
              "names",
              "anonymous"
            ],
            "reply": "The name's the hard part. Even if we left it out, people would guess in about five minutes. What I don't want is something so watered down that nobody can tell what happened. Which facts would we have to keep?",
            "coachTip": "Separate what readers need from what is only interesting: 'People need to know that ..., but they don't need to know ...'"
          }
        ]
      },
      {
        "turnIndex": 4,
        "expectedKeywords": [
          "money",
          "charity",
          "paid",
          "late",
          "long",
          "months",
          "know",
          "need",
          "facts",
          "name",
          "council",
          "people"
        ],
        "partnerReply": "Okay, let me write that down. There's one more thing to decide. Do we show it to Alex before it goes out?",
        "coachTip": "Give your answer and its limit: 'I think we should, but only so that Alex can ...'",
        "branches": [
          {
            "condition": [
              "apolog",
              "admit",
              "explained",
              "is sorry",
              "was sorry",
              "said sorry",
              "say sorry",
              "he's sorry",
              "she's sorry"
            ],
            "reply": "Yes, if Alex has owned up to it, readers should hear that too. There's one more thing to decide. Do we show it to Alex before it goes out?",
            "coachTip": "Give your answer and its limit: 'I think we should, but only so that Alex can ...'"
          },
          {
            "condition": [
              "paid",
              "has the money",
              "got the money",
              "received",
              "all the money"
            ],
            "reply": "Yes, nobody should be left thinking the charity lost out. There's one more thing to decide. Do we show it to Alex before it goes out?",
            "coachTip": "Give your answer and its limit: 'I think we should, but only so that Alex can ...'"
          }
        ]
      },
      {
        "turnIndex": 5,
        "expectedKeywords": [
          "yes",
          "show",
          "read",
          "chance",
          "reply",
          "change",
          "before",
          "fair",
          "facts",
          "tell",
          "should",
          "only"
        ],
        "partnerReply": "All right, here's what I suggest. You write a short version tonight, I'll check every fact, and all three of us read it tomorrow. If one of us can't defend it, we don't print it. Thanks, this was a better talk than I expected.",
        "coachTip": "To close a group decision, say it back in one sentence: 'So we've agreed to ..., and we'll decide ... tomorrow.'",
        "branches": [
          {
            "condition": [
              "yes",
              "of course",
              "definitely"
            ],
            "reply": "Good. Alex can correct a fact or add a comment, but the decision stays with us. We'll write a short version tonight, and all three of us will read it tomorrow before we decide.",
            "coachTip": "To close a group decision, say it back in one sentence: 'So we've agreed to ..., and we'll decide ... tomorrow.'"
          },
          {
            "condition": [
              "shouldn't",
              "don't think so",
              "don't think we should",
              "not show",
              "wouldn't show",
              "no"
            ],
            "reply": "I see the risk. People do try to change their own story. Then let's at least warn Alex that it might be coming. We'll write a short version tonight, and all three of us will read it tomorrow before we decide.",
            "coachTip": "To close a group decision, say it back in one sentence: 'So we've agreed to ..., and we'll decide ... tomorrow.'"
          },
          {
            "condition": [
              "yes",
              "should",
              "of course",
              "chance",
              "reply",
              "respond",
              "comment"
            ],
            "reply": "Good. Alex can correct a fact or add a comment, but the decision stays with us. We'll write a short version tonight, and all three of us will read it tomorrow before we decide.",
            "coachTip": "To close a group decision, say it back in one sentence: 'So we've agreed to ..., and we'll decide ... tomorrow.'"
          }
        ]
      }
    ],
    "surpriseFollowUps": [
      {
        "id": "c2-ethics-surprise-1",
        "question": "Could we honestly say we'd been fair?",
        "coachTip": "You can be unsure and still be clear: 'I think so, as long as we ...' or 'Not completely, because ...'",
        "contextHint": "A question about being fair to everyone"
      }
    ]
  }
];
