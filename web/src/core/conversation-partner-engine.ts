/**
 * STARK // English Singularity - CEFR Spoken Conversational Partner Engine
 * Multi-Turn Communicative Spoken Roleplay Engine with CEFR Turn-Length Constraints,
 * In-Flow Gentle Recasting, Coach Notes Scaffolding, and Can-Do Diagnostics.
 * Aligned strictly with Council of Europe CEFR Companion Volume 2020 and Lingua Franca Core.
 */

import { Cefr, CEFR_ORDER } from './cefr';
import { IntonationContour } from './audio-synthesizer';
import { EXTRA_ROLEPLAY_SCENARIOS } from './conversation-scenarios-extra';

export interface DialogueBranch {
  condition: 'affirmative' | 'negative' | 'inquiry' | 'elaboration' | string[];
  reply: string;
  coachTip?: string;
}

export interface SurpriseFollowUp {
  id: string;
  question: string;
  coachTip: string;
  contextHint: string;
}

export interface DialogueScriptStep {
  turnIndex: number;
  expectedKeywords: string[];
  partnerReply: string;
  coachTip?: string;
  recasts?: Record<string, string>;
  branches?: DialogueBranch[];
}

export interface RoleplayScenario {
  id: string;
  cefrLevel: Cefr;
  title: string;
  setting: string;
  partnerRole: string;
  learnerRole: string;
  learnerGoal: string;
  phraseBox: string[];
  maxTurns: number;
  openingPartnerLine: string;
  dialogueScript: DialogueScriptStep[];
  surpriseFollowUps?: SurpriseFollowUp[];
}

export interface RoleplayMessage {
  id: string;
  sender: 'partner' | 'learner' | 'coach';
  text: string;
  recast?: { original: string; recast: string };
  timestamp: number;
  prosody?: {
    contour: IntonationContour;
    tonicProminent: boolean;
    npvi: number;
    symbol: string;
  };
  isSurpriseChallenge?: boolean;
  branchTaken?: string;
}

export interface RoleplaySummary {
  scenarioId: string;
  title: string;
  cefrLevel: Cefr;
  completedTurns: number;
  maxTurns: number;
  recastsCount: number;
  prosodyScore: number;
  averageNpvi: number;
  whatWentWell: string[];
  keyErrors: Array<{ original: string; better: string; reason: string }>;
  usefulPhrases: string[];
  canDoAchieved: boolean;
  /** Turns in which the learner's reply actually fitted the conversation. */
  onTopicTurns: number;
  /** Phrases from the phrase box the learner used. */
  phrasesUsed: string[];
}

const CORE_SCENARIOS: RoleplayScenario[] = [
  {
    id: 'a1-cafe',
    cefrLevel: 'A1',
    title: 'At the Downtown Café',
    setting: 'A cozy coffee shop during morning rush hour.',
    partnerRole: 'Barista',
    learnerRole: 'Customer',
    learnerGoal: 'Order a coffee and snack, ask the price, and pay.',
    phraseBox: [
      'Can I have a coffee, please?',
      'How much is it?',
      'I would like a croissant, please.'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Good morning! Welcome to Star Coffee. What can I get for you today: tea or coffee?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['coffee', 'tea', 'latte', 'cappuccino', 'like', 'have', 'please'],
        partnerReply: 'Great choice! Would you like a fresh croissant or a blueberry muffin with that?',
        coachTip: 'At A1, use either/or answers and polite formulas: "A coffee, please."',
        branches: [
          {
            condition: ['tea', 'earl grey', 'green'],
            reply: 'Splendid tea choice! We brew fresh loose-leaf tea. Would you like honey, lemon, or milk with that?',
            coachTip: 'State preference with "With milk, please."'
          },
          {
            condition: ['latte', 'cappuccino'],
            reply: 'One freshly steamed espresso drink coming up! Would you like a pastry on the side?',
            coachTip: 'Answer simply: "Yes, a croissant" or "No, thank you."'
          }
        ],
        recasts: {
          'i want coffee': 'I would like a coffee, please'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['croissant', 'muffin', 'no', 'yes', 'neither', 'snack', 'please'],
        partnerReply: 'Perfect! That comes to five dollars and fifty cents. Will you be paying by cash or card?',
        coachTip: 'Ask the price directly if needed: "How much is that?"',
        branches: [
          {
            condition: 'negative',
            reply: 'No problem at all, just the drink then. That will be three dollars. Cash or card today?',
            coachTip: 'Indicate your payment preference: "By card, please."'
          }
        ],
        recasts: {
          'how much cost': 'How much is it?'
        }
      },
      {
        turnIndex: 2,
        expectedKeywords: ['card', 'cash', 'pay', 'here'],
        partnerReply: 'Here is your receipt and your warm coffee. Have a wonderful day!',
        coachTip: 'Complete the exchange with a friendly parting: "Thank you, you too!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'cafe-surprise-1',
        question: 'Oh, we just ran out of regular dairy milk! Is oat milk or soy milk alright for you?',
        coachTip: 'React spontaneously to unexpected ingredient changes: "Oat milk is fine, thanks."',
        contextHint: 'Unexpected supply constraint'
      }
    ]
  },
  {
    id: 'a2-hotel',
    cefrLevel: 'A2',
    title: 'Hotel Check-In Desk',
    setting: 'The front desk of an international hotel in London.',
    partnerRole: 'Receptionist',
    learnerRole: 'Guest',
    learnerGoal: 'Check in with booking name, ask about breakfast and Wi-Fi code.',
    phraseBox: [
      'I have a reservation under...',
      'What time is breakfast served?',
      'Could you give me the Wi-Fi password?'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Good evening, sir. Welcome to the Grand Palace. How may I assist you tonight?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['reservation', 'booking', 'check in', 'name', 'room'],
        partnerReply: 'Ah yes, I found your reservation! May I see your passport or ID card, please?',
        coachTip: 'State your name and stay details clearly: "I have a reservation under Smith for three nights."',
        branches: [
          {
            condition: ['suite', 'upgrade', 'executive'],
            reply: 'We actually have an upgraded river-view suite open tonight if you are interested! May I see your passport first?',
            coachTip: 'Inquire on rates or hand over ID: "Here is my passport. How much is the upgrade?"'
          }
        ],
        recasts: {
          'i book room': 'I have a reservation under my name'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['passport', 'id', 'here', 'take', 'card'],
        partnerReply: 'Thank you! You are in room 402 on the fourth floor. Do you have any questions about our hotel facilities?',
        coachTip: 'Ask about essential amenities: "What time is breakfast?" or "Is Wi-Fi free?"'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['breakfast', 'wifi', 'wi-fi', 'gym', 'elevator', 'lift', 'time'],
        partnerReply: 'Breakfast is served from 7:00 to 10:00 AM in the atrium, and the Wi-Fi password is on your keycard. Enjoy your stay!',
        coachTip: 'Express appreciation: "Thank you very much for your help."'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'hotel-surprise-1',
        question: 'Our main elevator is undergoing a quick 5-minute safety check. Would you prefer to wait in our lounge or take the scenic staircase?',
        coachTip: 'Handle sudden logistical constraints smoothly: "I do not mind taking the stairs, thank you."',
        contextHint: 'Unexpected elevator delay'
      }
    ]
  },
  {
    id: 'b1-luggage',
    cefrLevel: 'B1',
    title: 'Airline Lost Luggage Office',
    setting: 'The baggage services counter at a busy international airport.',
    partnerRole: 'Baggage Services Agent',
    learnerRole: 'Arriving Passenger',
    learnerGoal: 'Report missing suitcase, provide physical description, and arrange delivery.',
    phraseBox: [
      'My luggage didn’t arrive on flight 204.',
      'It’s a medium-sized navy blue suitcase with wheels.',
      'When can I expect it to be delivered?'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Hello, Baggage Claims service. I understand your bag has not appeared on the carousel?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['flight', 'luggage', 'bag', 'suitcase', 'carousel', 'missing', 'lost'],
        partnerReply: 'I am so sorry to hear that. Could you describe the size, color, and any identifying marks on the bag?',
        coachTip: 'Give concrete descriptive adjectives: "It is a medium navy hard-shell suitcase with two wheels."',
        branches: [
          {
            condition: ['fragile', 'electronics', 'laptop', 'medicine'],
            reply: 'Since your bag contains fragile items or medication, I will flag this for expedited tarmac verification right away.',
            coachTip: 'State priority items politely: "There is essential medication in the side pouch."'
          },
          {
            condition: ['blue', 'black', 'navy', 'hard', 'samsonite'],
            reply: 'Thank you for the specific description. We have entered the tag into our visual identification system.',
            coachTip: 'Mention any luggage tags or ribbon markers.'
          }
        ],
        recasts: {
          'my bag not come': 'My luggage did not arrive on carousel three'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['blue', 'black', 'navy', 'hard', 'soft', 'wheels', 'tag', 'label', 'size'],
        partnerReply: 'Thank you. Our database indicates the bag was delayed in Frankfurt and will arrive on tomorrow morning’s flight. What is your local delivery address?',
        coachTip: 'Provide full hotel/residence address and phone contact clearly.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['street', 'hotel', 'address', 'road', 'avenue', 'stay', 'number'],
        partnerReply: 'Understood. We will dispatch a courier as soon as it clears customs. Can I provide you an emergency toiletries kit?',
        coachTip: 'Inquire politely about compensation or emergency kits: "Would that be complimentary?"'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['yes', 'thank', 'appreciate', 'kit', 'claim', 'help'],
        partnerReply: 'Here is your kit and claim reference number: LH-8821. We will text you tracking updates. Safe travels!',
        coachTip: 'Acknowledge reference and close: "Thank you for sorting this out so promptly."'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'luggage-surprise-1',
        question: 'Did the check-in agent attach a barcode routing slip to your boarding pass, or do you have a digital receipt?',
        coachTip: 'Confirm documentation calmly: "Yes, I have the barcode claim slip right here."',
        contextHint: 'Verification of claim receipt'
      }
    ]
  },
  {
    id: 'b2-service',
    cefrLevel: 'B2',
    title: 'Customer Service Defective Item Return',
    setting: 'The customer service counter at an electronics flagship store.',
    partnerRole: 'Department Store Manager',
    learnerRole: 'Dissatisfied Customer',
    learnerGoal: 'Explain headphone hardware defect, insist politely on a refund over store credit.',
    phraseBox: [
      'I’m afraid there is a persistent defect with these headphones.',
      'That is not acceptable given the manufacturer warranty.',
      'I would insist on a full refund to my original payment card.'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Good afternoon. How can I help you today with your purchase?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['problem', 'faulty', 'defect', 'broken', 'headphones', 'sound', 'bought'],
        partnerReply: 'I see. Store policy normally only permits exchanges within fourteen days. Do you have your purchase receipt with you?',
        coachTip: 'Frame the issue diplomatically using tentative language: "I am afraid there is a recurring fault..."',
        branches: [
          {
            condition: ['warranty', 'statutory', 'rights', 'consumer'],
            reply: 'I respect your reference to consumer statutory rights. If the unit suffers an inherent hardware defect, we can waive standard exchange limits.',
            coachTip: 'Anchor your argument on the manufacturer warranty clause.'
          },
          {
            condition: ['box', 'receipt', 'card', 'proof'],
            reply: 'Having the original packaging and transaction proof will expedite this significantly. Let me inspect the purchase record.',
            coachTip: 'Offer the receipt smoothly: "Here is the transaction slip from three weeks ago."'
          }
        ],
        recasts: {
          'i want that you give me money': 'I would like to request a full refund'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['receipt', 'card', 'box', 'statement', 'warranty', 'here', 'proof'],
        partnerReply: 'Looking at the receipt, you bought these three weeks ago. I can offer you a store credit voucher for the full amount.',
        coachTip: 'Politely reject store credit by citing statutory rights: "Store credit is unfortunately not acceptable in this case."'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['refund', 'credit', 'voucher', 'acceptable', 'consumer', 'rights', 'cash', 'card'],
        partnerReply: 'I appreciate your frustration. Since the device shows an internal audio driver failure, I can approve a manager override for a direct refund.',
        coachTip: 'Acknowledge the manager’s decision positively while confirming transaction details.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['thank', 'appreciate', 'card', 'account', 'help', 'manager'],
        partnerReply: 'The refund has been credited back to your Visa card and should appear in three business days. Have a good afternoon!',
        coachTip: 'Conclude with professional courtesy.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'service-surprise-1',
        question: 'Before processing the refund override, did you register the headphones on our warranty portal online?',
        coachTip: 'Answer accurately: "I registered the serial number on the manufacturer website last week."',
        contextHint: 'Unexpected warranty verification query'
      }
    ]
  },
  {
    id: 'c1-deadline',
    cefrLevel: 'C1',
    title: 'Strategic Project Scope & Deadline Negotiation',
    setting: 'A high-level video conference with the principal client sponsor.',
    partnerRole: 'Executive Client Sponsor',
    learnerRole: 'Lead Software Architect',
    learnerGoal: 'Propose a two-week architectural phase-out to safeguard reliability against database concurrency bottlenecks.',
    phraseBox: [
      'What I would like to propose is decoupling the batch ingestion module.',
      'If we rush the rollout, we risk data corruption under concurrency peaks.',
      'By phasing the release, we guarantee 99.99% operational continuity.'
    ],
    maxTurns: 4,
    openingPartnerLine: 'We have thirty minutes on the calendar. I was expecting the final sign-off for Friday’s release. Are we still on track?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['propose', 'bottleneck', 'concurrency', 'risk', 'staging', 'decouple', 'stability'],
        partnerReply: 'A delay is deeply problematic for our marketing campaign. Why was this architectural bottleneck not surfaced during the initial sprint review?',
        coachTip: 'Avoid defensive justifications; frame the discovery as rigorous preemptive risk management.',
        branches: [
          {
            condition: ['decouple', 'pipeline', 'staging', 'module'],
            reply: 'Decoupling the ingestion module sounds technically viable, provided core analytics reporting remains unaffected on Friday.',
            coachTip: 'Reassure that customer-facing dashboards will remain fully operational.'
          },
          {
            condition: ['stress', 'load', 'concurrency', 'deadlock'],
            reply: 'Data corruption under peak load would indeed jeopardize customer trust. Walk me through your staging mitigation.',
            coachTip: 'Contrast catastrophic rollback risk with orderly phased rollout.'
          }
        ],
        recasts: {
          'we have bad bug in database': 'We uncovered a severe distributed transaction bottleneck during stress testing'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['stress', 'load', 'testing', 'scale', 'integrity', 'simulate', 'safeguard', 'data'],
        partnerReply: 'I see. If we push the deadline by two weeks, what concrete mitigation can you deliver on Friday to keep our stakeholders satisfied?',
        coachTip: 'Propose a staggered rollout (Phase 1 core analytics on Friday, Phase 2 heavy ingestion later).'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['phase', 'staged', 'core', 'milestone', 'decouple', 'deliver', 'demo', 'sandbox'],
        partnerReply: 'That is a sensible compromise. If you can provide a functioning sandbox demo on Friday and guarantee zero regressions, I will back the extension.',
        coachTip: 'Solidify the agreement with clear success criteria and transparent monitoring metrics.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['guarantee', 'metrics', 'monitoring', 'sandbox', 'agree', 'confirm', 'thank'],
        partnerReply: 'Agreed. Send through the updated milestone roadmap by end-of-day, and let’s reconvene on Monday. Excellent stewardship.',
        coachTip: 'Summarize actionable next steps crisply.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'c1-surprise-1',
        question: 'What automated fallback or circuit breaker is activated if the Friday sandbox experiences anomalous transaction latency?',
        coachTip: 'Describe redundant read replicas and instant automated failover with executive composure.',
        contextHint: 'High-stakes contingency probe'
      }
    ]
  },
  {
    id: 'c2-symposium',
    cefrLevel: 'C2',
    title: 'Academic Symposium on Algorithmic Autonomy',
    setting: 'A plenary debate hall at the International Forum on Autonomous Systems and Law.',
    partnerRole: 'Symposium Panel Moderator',
    learnerRole: 'Distinguished Research Fellow',
    learnerGoal: 'Defend the moral and legal imperative of an international non-proliferation treaty on autonomous lethal targeting.',
    phraseBox: [
      'The argument conflates tactical autonomy with strategic moral accountability.',
      'One must distinguish between automated defensive countermeasures and offensive targeting.',
      'Without an enforceable verification protocol, deterrence collapses into stochastic escalation.'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Doctor, critics argue that banning lethal autonomous targeting puts democratic nations at a strategic disadvantage against rogue actors. How do you reconcile moral ideals with geopolitical reality?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['conflate', 'accountability', 'deterrence', 'moral', 'imperative', 'treaty', 'vacuum', 'strategic'],
        partnerReply: 'A compelling opening. However, realpolitik suggests treaties without intrusive verification regimes are disregarded during existential conflict. Is verification technically feasible?',
        coachTip: 'Steelman the interlocutor’s skepticism before deconstructing the empirical verification hurdles.',
        branches: [
          {
            condition: ['humanitarian', 'treaty', 'convention', 'geneva', 'norm'],
            reply: 'Your grounding in customary international humanitarian law is formidable. Yet how do we compel non-signatory state compliance?',
            coachTip: 'Articulate multilateral export controls and strict liability sanctions.'
          },
          {
            condition: ['deterrence', 'equilibrium', 'escalation', 'game'],
            reply: 'The game-theoretic dilemma you articulate is compelling: unilateral restraint without verifiable inspection destabilizes equilibrium.',
            coachTip: 'Propose zero-knowledge cryptographic hardware attestation.'
          }
        ],
        recasts: {
          'we must stop bad weapons': 'The moral vacuum of delegating life-and-death targeting to non-human heuristics violates international humanitarian law'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['verification', 'firmware', 'cryptographic', 'audit', 'telemetry', 'inspect', 'protocol', 'feasibility'],
        partnerReply: 'If software models can be updated over-the-air, cryptographic audits can be circumvented. Does that not render the legal apparatus obsolete?',
        coachTip: 'Emphasize hardware root-of-trust, supply-chain non-proliferation, and strict liability frameworks.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['hardware', 'silicon', 'liability', 'strict', 'governance', 'enforcement', 'consensus', 'norm'],
        partnerReply: 'Remarkable argument. You have shifted the discourse from speculative ethics to concrete geopolitical architecture. Let us give the floor to the delegates.',
        coachTip: 'Deliver a commanding closing synthesis uniting normative ethics with strategic realism.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['synthesis', 'human', 'normative', 'stewardship', 'delegates', 'thank', 'floor'],
        partnerReply: 'A tour de force of forensic argumentation. We thank the distinguished fellow for setting an exemplary standard of discourse today.',
        coachTip: 'Acknowledge the chair with refined academic decorum.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'c2-surprise-1',
        question: 'If sovereign powers insist on classified neural architectures, how does your protocol verify weights without compromising national intelligence secrets?',
        coachTip: 'Invoke zero-knowledge functional cryptography to prove moral alignment without leaking model weights.',
        contextHint: 'Epistemic verification challenge'
      }
    ]
  },
  {
    id: 'a1-directions',
    cefrLevel: 'A1',
    title: 'Asking for Directions',
    setting: 'A sunny street corner near a busy bus stop.',
    partnerRole: 'Friendly Local',
    learnerRole: 'Visitor',
    learnerGoal: 'Ask how to get to the train station and confirm the distance.',
    phraseBox: [
      'Excuse me, where is the train station?',
      'Is it far from here?',
      'Thank you so much for your help!'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Hi there! You look a little lost. Do you need some help finding a place?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['station', 'train', 'where', 'excuse', 'find', 'go', 'looking'],
        partnerReply: 'The train station is easy to find. Go straight down this street and turn left at the big bank.',
        coachTip: 'Keep your question short and polite: "Excuse me, where is the train station?"',
        branches: [
          {
            condition: ['bus', 'stop', 'metro', 'subway'],
            reply: 'The main bus stop is right behind that bakery. Turn right at the corner and you will see it.',
            coachTip: 'Repeat the direction back to check you heard it right.'
          },
          {
            condition: ['pharmacy', 'bank', 'hospital', 'supermarket'],
            reply: 'That place is on Park Street, about two blocks away. Walk straight past the traffic light.',
            coachTip: 'Ask "Is it far?" to check the walking time.'
          }
        ],
        recasts: {
          'where train station': 'Excuse me, where is the train station?'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['far', 'walk', 'minutes', 'long', 'left', 'right', 'straight'],
        partnerReply: 'No, it is not far at all—about a five-minute walk. You will see a big clock above the door.',
        coachTip: 'Confirm the landmark: "A big clock. Got it!"'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['thank', 'thanks', 'got', 'great', 'bye', 'day'],
        partnerReply: 'You are welcome! Have a safe trip and enjoy your day.',
        coachTip: 'Close warmly with "Thanks! You too!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'directions-surprise-1',
        question: 'Oh, wait—do you need to buy a ticket before you get on the train?',
        coachTip: 'Reply simply: "Yes, I do. Is there a ticket machine inside?"',
        contextHint: 'Quick follow-up question'
      }
    ]
  },
  {
    id: 'a1-grocery',
    cefrLevel: 'A1',
    title: 'At the Corner Market',
    setting: 'A neighborhood fruit and grocery shop in the afternoon.',
    partnerRole: 'Shopkeeper',
    learnerRole: 'Shopper',
    learnerGoal: 'Buy apples and milk, ask for the total, and ask for a bag.',
    phraseBox: [
      'Do you have fresh apples?',
      'How much are they?',
      'Can I have a bag, please?'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Hello! Welcome in. What can I help you find today?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['apple', 'apples', 'milk', 'bread', 'egg', 'eggs', 'have', 'need', 'buy'],
        partnerReply: 'Yes, we have very fresh red apples right here. How many would you like?',
        coachTip: 'Give a simple quantity: "Six apples, please" or "One bottle of milk, please."',
        recasts: {
          'give me apple': 'Can I have some apples, please?'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['six', 'four', 'two', 'three', 'kilo', 'much', 'milk', 'price', 'dollar'],
        partnerReply: 'Sure, here you go. That is four dollars in total. Would you like a bag?',
        coachTip: 'Say "Yes, please" or "No, thank you, I have my own bag."'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['yes', 'no', 'bag', 'here', 'cash', 'card', 'thank', 'thanks'],
        partnerReply: 'Here is your receipt and your change. Thanks for shopping with us!',
        coachTip: 'Smile and reply: "Thank you, have a nice day!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'grocery-surprise-1',
        question: 'Would you prefer the sweet green apples or the red ones today?',
        coachTip: 'Pick one simply: "The red ones, please."',
        contextHint: 'Choice clarification'
      }
    ]
  },
  {
    id: 'a1-meet-neighbor',
    cefrLevel: 'A1',
    title: 'Meeting a New Neighbor',
    setting: 'The hallway of a small apartment building.',
    partnerRole: 'Neighbor',
    learnerRole: 'New Tenant',
    learnerGoal: 'Introduce yourself, say where you are from, and greet your neighbor politely.',
    phraseBox: [
      'Hi, I am your new neighbor.',
      'Nice to meet you!',
      'I live in apartment 3B.'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Oh, hello! Did you just move into the building? I am Sam from downstairs.',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['yes', 'hi', 'hello', 'name', 'am', 'moved', 'nice', 'meet', 'neighbor'],
        partnerReply: 'Nice to meet you! Which floor are you on, and where are you from?',
        coachTip: 'Share two short facts: "I am on the third floor. I am from Vietnam."',
        recasts: {
          'i live three floor': 'I live on the third floor.'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['floor', 'apartment', 'from', 'vietnam', 'city', 'hanoi', 'saigon', 'live', 'work', 'study'],
        partnerReply: 'Oh, wonderful! Welcome to the neighborhood. It is very quiet here, and there is a great café next door.',
        coachTip: 'React positively: "That sounds great! Thank you."'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['great', 'nice', 'thank', 'thanks', 'cafe', 'coffee', 'see', 'soon', 'good'],
        partnerReply: 'If you ever need anything, just knock on door 2A. See you around!',
        coachTip: 'End with "See you around, Sam! Thanks!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'neighbor-surprise-1',
        question: 'Do you know where the recycling bins are behind the building?',
        coachTip: 'Say honestly: "No, not yet. Could you tell me?"',
        contextHint: 'Helpful neighbor tip'
      }
    ]
  },
  {
    id: 'a2-restaurant',
    cefrLevel: 'A2',
    title: 'Ordering Dinner at a Bistro',
    setting: 'A relaxed neighborhood restaurant on a Friday evening.',
    partnerRole: 'Server',
    learnerRole: 'Diner',
    learnerGoal: 'Order a main dish and drink, ask about ingredients, and request the bill.',
    phraseBox: [
      'Could I ask what is in this dish?',
      'I will have the grilled chicken, please.',
      'Could we get the bill when you have a moment?'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Good evening! Welcome to Maple Bistro. Can I start you off with something to drink while you look at the menu?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['water', 'juice', 'tea', 'soda', 'menu', 'drink', 'please', 'have', 'glass'],
        partnerReply: 'I will bring that right out. Are you ready to order your main course, or would you like a few more minutes?',
        coachTip: 'Either order now or say "Could I have a couple more minutes, please?"',
        branches: [
          {
            condition: ['allergy', 'allergic', 'spicy', 'peanut', 'vegetarian', 'gluten'],
            reply: 'Good question! Our grilled chicken has no peanuts and is mild. Would you like rice or roasted potatoes with it?',
            coachTip: 'Always double-check food preferences clearly with "Does it contain...?"'
          },
          {
            condition: ['minutes', 'wait', 'look', 'more time'],
            reply: 'Of course, take your time! I will check back in two minutes. Ready now, or any questions about the specials?',
            coachTip: 'Ask about today’s special: "What do you recommend tonight?"'
          }
        ],
        recasts: {
          'i want water no ice': 'Could I have water with no ice, please?'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['chicken', 'pasta', 'fish', 'salad', 'soup', 'rice', 'order', 'recommend', 'dish', 'have'],
        partnerReply: 'Great choice! How would you like your side—steamed rice, mashed potatoes, or a side salad?',
        coachTip: 'State your side preference politely: "A side salad, please."'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['rice', 'potato', 'potatoes', 'salad', 'bill', 'check', 'delicious', 'good', 'thank'],
        partnerReply: 'I hope you enjoyed your meal! Would you like dessert, or should I bring the bill?',
        coachTip: 'Use "Could I have the bill, please?" to wrap up.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['bill', 'check', 'card', 'cash', 'dessert', 'pay', 'thank', 'thanks', 'no'],
        partnerReply: 'No problem, I will bring the card reader right over. Thank you for dining with us tonight!',
        coachTip: 'Thank the server warmly before leaving.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'restaurant-surprise-1',
        question: 'Sorry, we just ran out of the salmon special. Would you like the grilled chicken instead?',
        coachTip: 'Stay flexible: "No problem, the grilled chicken sounds good."',
        contextHint: 'Sold-out dish adaptation'
      }
    ]
  },
  {
    id: 'a2-doctor',
    cefrLevel: 'A2',
    title: 'At the Walk-In Clinic',
    setting: 'A calm neighborhood medical clinic reception and check-in.',
    partnerRole: 'Nurse',
    learnerRole: 'Patient',
    learnerGoal: 'Describe simple symptoms, say how long they lasted, and confirm advice.',
    phraseBox: [
      'I have had a sore throat since yesterday.',
      'I also have a slight fever.',
      'How often should I take this medicine?'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Hello, please have a seat. What brings you in to see the doctor today?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['headache', 'fever', 'cough', 'cold', 'throat', 'stomach', 'hurt', 'pain', 'sick', 'feel'],
        partnerReply: 'I am sorry to hear that. How long have you had these symptoms, and do you have a fever?',
        coachTip: 'Use "since + starting point" or "for + length of time" (e.g., "for two days").',
        recasts: {
          'i have headache two days': 'I have had a headache for two days.'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['since', 'for', 'day', 'days', 'yesterday', 'morning', 'night', 'fever', 'yes', 'no'],
        partnerReply: 'Okay, I will note that down. Are you taking any medicine right now, or do you have any allergies?',
        coachTip: 'Answer clearly: "No allergies" or name the medicine you took.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['no', 'allergy', 'allergies', 'medicine', 'took', 'water', 'rest', 'doctor', 'none'],
        partnerReply: 'Great. The doctor will see you in ten minutes. Remember to drink plenty of water and rest at home.',
        coachTip: 'Ask a clarifying question if you want: "Do I need to wear a mask?"'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['thank', 'thanks', 'okay', 'ok', 'mask', 'wait', 'medicine', 'often', 'sure'],
        partnerReply: 'Yes, please keep your mask on in the waiting room. I will call your name shortly!',
        coachTip: 'Acknowledge clearly with "Okay, thank you very much."'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'doctor-surprise-1',
        question: 'Would you like a medical note for your school or workplace today?',
        coachTip: 'Answer directly: "Yes, please, that would be very helpful."',
        contextHint: 'Practical clinic follow-up'
      }
    ]
  },
  {
    id: 'a2-weekend-plans',
    cefrLevel: 'A2',
    title: 'Making Weekend Plans',
    setting: 'Chatting with a friend after work about Saturday afternoon.',
    partnerRole: 'Friend',
    learnerRole: 'Friend',
    learnerGoal: 'Suggest an activity, agree on a time and place, and confirm the plan.',
    phraseBox: [
      'Are you free this Saturday?',
      'How about grabbing lunch around noon?',
      'Let us meet in front of the park.'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Hey! The weekend is almost here. Do you have any plans for Saturday yet?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['free', 'no', 'coffee', 'lunch', 'movie', 'park', 'want', 'saturday', 'meet', 'hang'],
        partnerReply: 'That sounds fun! I am free in the afternoon, maybe after one o’clock. What time works best for you?',
        coachTip: 'Suggest a specific time: "Two o’clock works for me."'
      },
      {
        turnIndex: 1,
        expectedKeywords: ['two', 'three', 'one', 'noon', 'afternoon', 'pm', 'works', 'good', 'great', 'meet'],
        partnerReply: 'Two o’clock is perfect. Where should we meet? Near the river park or at the mall?',
        coachTip: 'Choose a clear meeting point and suggest texting when you arrive.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['park', 'mall', 'station', 'cafe', 'text', 'message', 'see', 'saturday', 'sounds', 'great'],
        partnerReply: 'Awesome, see you on Saturday at two! I will text you when I am on my way.',
        coachTip: 'Wrap up casually: "Sounds great, see you then!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'weekend-surprise-1',
        question: 'Wait—the weather app says it might rain on Saturday. Do you have a backup plan?',
        coachTip: 'Suggest an indoor option: "If it rains, we can go to a café or watch a movie."',
        contextHint: 'Weather contingency'
      }
    ]
  },
  {
    id: 'b1-coworker-chat',
    cefrLevel: 'B1',
    title: 'Coffee-Break Small Talk',
    setting: 'The office kitchen during a quick ten-minute break.',
    partnerRole: 'Colleague',
    learnerRole: 'Colleague',
    learnerGoal: 'Keep a natural small-talk conversation going, ask follow-up questions, and transition back to work.',
    phraseBox: [
      'How has your week been going so far?',
      'That sounds exhausting—did everything work out?',
      'I should probably head back to my desk soon.'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Morning! Grabbing a second coffee already? How has your week been going so far?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['busy', 'good', 'tired', 'fine', 'week', 'project', 'meeting', 'going', 'you'],
        partnerReply: 'Tell me about it! We had back-to-back client calls yesterday, so I am trying to catch up today. Do you have much on your plate this afternoon?',
        coachTip: 'Bounce the question back with "How about you?" to keep small talk balanced.',
        recasts: {
          'my week very busy': 'My week has been pretty busy so far.'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['finish', 'deadline', 'report', 'meeting', 'calm', 'quiet', 'busy', 'afternoon', 'weekend', 'plan'],
        partnerReply: 'At least Friday is close. Are you doing anything relaxing this weekend, or just catching up on sleep?',
        coachTip: 'Give a short detail + ask your colleague back to build rapport.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['sleep', 'family', 'friends', 'dinner', 'cook', 'trip', 'read', 'sport', 'movie', 'you'],
        partnerReply: 'Nice, I might finally try that new noodle place downtown. Oh, look at the time—I have a stand-up in five minutes.',
        coachTip: 'Signal a polite exit: "Same here—let us catch up again soon!"'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['stand-up', 'meeting', 'desk', 'back', 'talk', 'later', 'catch', 'good', 'luck', 'see'],
        partnerReply: 'Sounds good! Hope your afternoon goes smoothly. Catch you later!',
        coachTip: 'A warm closing phrase keeps office relationships easy and natural.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'coworker-surprise-1',
        question: 'By the way, have you tried the new espresso beans they put in the machine?',
        coachTip: 'React casually: "Not yet—are they better than the old ones?"',
        contextHint: 'Unexpected office banter'
      }
    ]
  },
  {
    id: 'b1-apartment',
    cefrLevel: 'B1',
    title: 'Reporting a Home Repair',
    setting: 'A phone call with your apartment landlord about a leaking sink.',
    partnerRole: 'Landlord',
    learnerRole: 'Tenant',
    learnerGoal: 'Explain the problem clearly, mention urgency, and schedule a repair visit.',
    phraseBox: [
      'I am calling about a leak under the kitchen sink.',
      'It started last night and I put a bucket under it.',
      'Could someone come by tomorrow morning?'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Hello, this is David speaking. How can I help you with the apartment today?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['leak', 'sink', 'water', 'broken', 'pipe', 'ac', 'air', 'repair', 'fix', 'problem'],
        partnerReply: 'Oh no, I am sorry about that. Is the water leaking constantly, or only when you turn on the tap?',
        coachTip: 'Describe the symptom clearly so the plumber knows what to bring.'
      },
      {
        turnIndex: 1,
        expectedKeywords: ['constant', 'slow', 'tap', 'bucket', 'cabinet', 'wet', 'drip', 'dripping', 'started', 'night'],
        partnerReply: 'Got it. Please keep the valve turned off if you can. I can send our plumber either tomorrow morning or Thursday afternoon. Which works better?',
        coachTip: 'Confirm your availability and ask if they will call before arriving.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['tomorrow', 'morning', 'thursday', 'afternoon', 'home', 'work', 'call', 'text', 'time'],
        partnerReply: 'Okay, I will book tomorrow between nine and eleven, and I will have him text you twenty minutes before he arrives.',
        coachTip: 'Ask whether you need to leave anything ready or confirm the contact number.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['thank', 'thanks', 'appreciate', 'great', 'confirm', 'number', 'okay', 'sure', 'bye'],
        partnerReply: 'Thanks for letting me know right away. Have a good rest of your day!',
        coachTip: 'Wrap up politely by thanking them for responding quickly.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'apartment-surprise-1',
        question: 'If the plumber needs to enter while you are out, is it okay if he uses my spare key?',
        coachTip: 'State your preference clearly and politely.',
        contextHint: 'Access permission question'
      }
    ]
  },
  {
    id: 'b1-decline-invite',
    cefrLevel: 'B1',
    title: 'Politely Declining an Invitation',
    setting: 'A friend invites you to dinner tonight, but you need to decline gently.',
    partnerRole: 'Close Friend',
    learnerRole: 'Friend',
    learnerGoal: 'Thank your friend, decline politely without sounding cold, and suggest another day.',
    phraseBox: [
      'Thank you so much for inviting me, but I cannot make it tonight.',
      'I have already committed to something else.',
      'Can we reschedule for next week instead?'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Hey! A few of us are heading to that new taco place tonight around seven. Want to join us?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['sorry', 'thanks', 'thank', 'cannot', "can't", 'tonight', 'busy', 'already', 'wish', 'make'],
        partnerReply: 'Aww, that is a shame! Is everything okay, or are you just swamped this week?',
        coachTip: 'Soften your "no" with appreciation + a brief honest reason.'
      },
      {
        turnIndex: 1,
        expectedKeywords: ['okay', 'fine', 'swamped', 'family', 'work', 'deadline', 'tired', 'next', 'week', 'reschedule'],
        partnerReply: 'Totally understand—we all get weeks like that. Should we try again next Friday so you can definitely make it?',
        coachTip: 'Proposing an alternative proves you still value the friendship.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['friday', 'next', 'week', 'yes', 'sounds', 'great', 'fun', 'tonight', 'enjoy', 'thanks'],
        partnerReply: 'Deal! I will put next Friday on the calendar. Have a restful evening and tell everyone I said hi!',
        coachTip: 'Wish them fun tonight: "Enjoy tonight, and see you next Friday!"'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'decline-surprise-1',
        question: 'If you finish early, do you want me to text you our table location just in case?',
        coachTip: 'Reply warmly without overpromising.',
        contextHint: 'Flexible backup invite'
      }
    ]
  },
  {
    id: 'b2-job-interview',
    cefrLevel: 'B2',
    title: 'Behavioral Job Interview',
    setting: 'A mid-level team interview over coffee or video call.',
    partnerRole: 'Hiring Manager',
    learnerRole: 'Candidate',
    learnerGoal: 'Describe a past challenge using the STAR method (Situation, Task, Action, Result).',
    phraseBox: [
      'A good example of that was when our team faced a tight deadline.',
      'To handle it, I broke the work into smaller milestones.',
      'As a result, we delivered on time without sacrificing quality.'
    ],
    maxTurns: 4,
    openingPartnerLine: 'Thanks for making the time today. To kick things off, could you tell me about a challenging project you worked on and how you handled it?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['deadline', 'problem', 'challenge', 'team', 'project', 'client', 'situation', 'change', 'last'],
        partnerReply: 'That sounds like a high-pressure situation. What specific role did you play, and how did you decide what to prioritize first?',
        coachTip: 'Shift from "we" to "I" so the interviewer sees your exact contribution.',
        recasts: {
          'we do everything very fast': 'I prioritized the highest-impact tasks first and coordinated daily check-ins'
        }
      },
      {
        turnIndex: 1,
        expectedKeywords: ['prioritize', 'plan', 'list', 'role', 'organized', 'spoke', 'communicated', 'split', 'focus', 'decided'],
        partnerReply: 'I like that approach. How did the project turn out, and is there anything you would do differently next time?',
        coachTip: 'Share a concrete result (metric, feedback, or outcome) plus one lesson learned.'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['result', 'time', 'success', 'learned', 'earlier', 'better', 'feedback', 'client', 'happy', 'next'],
        partnerReply: 'That shows strong self-awareness. Before we wrap up, do you have any questions for me about the team or role?',
        coachTip: 'Always prepare one thoughtful question about team workflow or success metrics.'
      },
      {
        turnIndex: 3,
        expectedKeywords: ['question', 'team', 'culture', 'success', 'first', 'months', 'grow', 'thank', 'work', 'how'],
        partnerReply: 'Great question! We measure success by steady communication and reliable delivery during your first ninety days. We will be in touch soon!',
        coachTip: 'Close confidently by thanking them for the conversation.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'interview-surprise-1',
        question: 'What if a teammate strongly disagreed with your prioritization during that crunch?',
        coachTip: 'Show empathy, data-driven discussion, and alignment on the shared goal.',
        contextHint: 'Conflict resolution probe'
      }
    ]
  },
  {
    id: 'b2-split-bill',
    cefrLevel: 'B2',
    title: 'Handling a Billing Mix-Up',
    setting: 'End of a group dinner where the bill has an extra charge.',
    partnerRole: 'Restaurant Manager',
    learnerRole: 'Group Host',
    learnerGoal: 'Point out the error politely, explain what was ordered, and ask for a corrected receipt.',
    phraseBox: [
      'I think there might be a small mistake on our bill.',
      'We did not order the extra appetizer listed here.',
      'Could you double-check it and issue a revised receipt?'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Good evening, I hope everything was delicious! Is there anything I can help you with regarding the check?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['mistake', 'error', 'extra', 'bill', 'check', 'order', 'charge', 'twice', 'wrong', 'listed'],
        partnerReply: 'Let me take a look right away. I see an extra plate of spring rolls and a second iced tea. Are both of those incorrect?',
        coachTip: 'Stay calm and factual—polite phrasing gets faster resolution.'
      },
      {
        turnIndex: 1,
        expectedKeywords: ['yes', 'only', 'one', 'no', 'did not', "didn't", 'remove', 'take off', 'tea', 'rolls', 'correct'],
        partnerReply: 'You are completely right—that was accidentally transferred from the table next to you. Let me take those off and bring back a corrected bill. Would you like to split the total evenly?',
        coachTip: 'Confirm how your group wants to pay (together or split by card).'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['split', 'together', 'card', 'cash', 'thank', 'thanks', 'appreciate', 'receipt', 'problem', 'even'],
        partnerReply: 'Here is your updated receipt, and again I apologize for the mix-up. Thank you for being so patient with us!',
        coachTip: 'End warmly so the interaction finishes on a positive note.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'bill-surprise-1',
        question: 'Would you like a quick complimentary dessert to make up for the wait?',
        coachTip: 'Accept or decline graciously with a smile.',
        contextHint: 'Service recovery offer'
      }
    ]
  },
  {
    id: 'b2-feedback',
    cefrLevel: 'B2',
    title: 'Giving Constructive Feedback',
    setting: 'A private one-on-one chat with a teammate after a presentation.',
    partnerRole: 'Teammate',
    learnerRole: 'Peer Reviewer',
    learnerGoal: 'Acknowledge strengths first, share one actionable improvement, and offer support.',
    phraseBox: [
      'I really liked how clear your opening story was.',
      'One thing that could make it even stronger is trimming the slide text.',
      'If you want, we can do a quick dry run together tomorrow.'
    ],
    maxTurns: 3,
    openingPartnerLine: 'Hey, thanks for sitting through my practice run! Honestly, how did you think it went?',
    dialogueScript: [
      {
        turnIndex: 0,
        expectedKeywords: ['good', 'clear', 'strong', 'liked', 'great', 'story', 'pacing', 'energy', 'confident', 'however', 'but'],
        partnerReply: 'That is encouraging to hear. Was there any part where I lost your attention or went into too much detail?',
        coachTip: 'Balance genuine praise with one specific, observable suggestion.'
      },
      {
        turnIndex: 1,
        expectedKeywords: ['slide', 'slides', 'text', 'too much', 'fast', 'detail', 'chart', 'short', 'trim', 'focus', 'example'],
        partnerReply: 'Fair point—I worried the stakeholders would ask for all the numbers, so I crowded those slides. How would you handle that?',
        coachTip: 'Offer a concrete fix (e.g., move raw data to an appendix slide).'
      },
      {
        turnIndex: 2,
        expectedKeywords: ['appendix', 'backup', 'headline', 'bullet', 'practice', 'dry run', 'together', 'happy', 'help', 'tomorrow'],
        partnerReply: 'Moving the raw data to an appendix is super smart. I would love to do a ten-minute dry run tomorrow—thanks for the honest feedback!',
        coachTip: 'Confirm the follow-up time and reinforce confidence.'
      }
    ],
    surpriseFollowUps: [
      {
        id: 'feedback-surprise-1',
        question: 'Do you think my closing call-to-action sounded confident enough?',
        coachTip: 'Give a balanced, encouraging note and one phrasing tip.',
        contextHint: 'Follow-up coaching request'
      }
    ]
  }
];

const AFFIRMATIVE_KEYWORDS = ['yes', 'yeah', 'yep', 'sure', 'certainly', 'definitely', 'absolutely', 'of course', 'agree', 'please', 'fine', 'ok', 'okay', 'sounds good', 'why not'];
const NEGATIVE_KEYWORDS = ['no', 'nope', 'nah', 'not', 'disagree', 'neither', 'never', 'cannot', "can't", "don't", "doesn't", "didn't", "isn't", "aren't", "won't", "wouldn't", "haven't", "hasn't"];
/** Contain a negative word but mean yes. */
const FRIENDLY_NEGATIVES = /\b(no problem|no worries|not bad|not at all|why not)\b/g;
const QUESTION_START = /(?:^|[.!?,;]\s*|\b(?:and|but|so)\s+)(?:who|what|when|where|why|how|which|whose|can|could|would|will|do|does|did|is|are|may|should|have you|has)\b/;

/** Every roleplay, easiest level first. */
export const BUILTIN_SCENARIOS: RoleplayScenario[] = [...CORE_SCENARIOS, ...EXTRA_ROLEPLAY_SCENARIOS]
  .sort((a, b) => CEFR_ORDER.indexOf(a.cefrLevel) - CEFR_ORDER.indexOf(b.cefrLevel));

const normaliseSpeech = (text: string): string =>
  text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, ' ').trim();

/**
 * True when the reply uses the keyword as a word, so "ok" is not found in "book" or "no" in "know".
 * Keywords of 4+ letters also match longer forms ("cancel" matches "cancelled").
 */
export function mentions(reply: string, keyword: string): boolean {
  const key = normaliseSpeech(keyword);
  if (!key) return false;
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const end = key.length >= 4 ? '' : "(?![a-z0-9'])";
  return new RegExp(`(?:^|[^a-z0-9'])${escaped}${end}`).test(normaliseSpeech(reply));
}

export class ConversationPartnerEngine {
  private activeScenario: RoleplayScenario;
  private currentTurnIndex: number = 0;
  private messages: RoleplayMessage[] = [];
  private coachNotesEnabled: boolean = true;
  private surpriseFollowUpsEnabled: boolean = true;
  private surpriseTurnTriggered: boolean = false;
  private recastsLogged: Array<{ original: string; better: string; reason: string }> = [];
  private npviSamples: number[] = [];
  private onTopicTurns: number = 0;
  private phrasesUsed: Set<string> = new Set();

  constructor(scenarioId: string = 'a1-cafe') {
    const found = BUILTIN_SCENARIOS.find(s => s.id === scenarioId);
    this.activeScenario = found || BUILTIN_SCENARIOS[0];
  }

  public getScenario(): RoleplayScenario {
    return this.activeScenario;
  }

  public setScenario(scenarioId: string): RoleplayMessage {
    const found = BUILTIN_SCENARIOS.find(s => s.id === scenarioId);
    if (found) {
      this.activeScenario = found;
    }
    return this.reset();
  }

  public reset(): RoleplayMessage {
    this.currentTurnIndex = 0;
    this.messages = [];
    this.recastsLogged = [];
    this.npviSamples = [];
    this.surpriseTurnTriggered = false;
    this.onTopicTurns = 0;
    this.phrasesUsed = new Set();

    const openingMsg: RoleplayMessage = {
      id: `partner-open-${Date.now()}`,
      sender: 'partner',
      text: this.activeScenario.openingPartnerLine,
      timestamp: Date.now()
    };
    this.messages.push(openingMsg);
    return openingMsg;
  }

  public getMessages(): RoleplayMessage[] {
    return [...this.messages];
  }

  public isFinished(): boolean {
    return this.currentTurnIndex >= this.activeScenario.maxTurns;
  }

  public setCoachNotesEnabled(enabled: boolean): void {
    this.coachNotesEnabled = enabled;
  }

  public isCoachNotesEnabled(): boolean {
    return this.coachNotesEnabled;
  }

  public setSurpriseFollowUpsEnabled(enabled: boolean): void {
    this.surpriseFollowUpsEnabled = enabled;
  }

  public isSurpriseFollowUpsEnabled(): boolean {
    return this.surpriseFollowUpsEnabled;
  }

  private resolveBranch(step: DialogueScriptStep, lowerInput: string): DialogueBranch | null {
    if (!step.branches || step.branches.length === 0) return null;

    for (const b of step.branches) {
      const refuses = NEGATIVE_KEYWORDS.some(k => mentions(lowerInput.replace(FRIENDLY_NEGATIVES, ' '), k));
      if (b.condition === 'affirmative' && !refuses && AFFIRMATIVE_KEYWORDS.some(k => mentions(lowerInput, k))) {
        return b;
      }
      if (b.condition === 'negative' && refuses) {
        return b;
      }
      if (b.condition === 'inquiry' && (lowerInput.includes('?') || QUESTION_START.test(lowerInput))) {
        return b;
      }
      if (b.condition === 'elaboration' && lowerInput.split(/\s+/).length >= 8) {
        return b;
      }
      if (Array.isArray(b.condition) && b.condition.some(k => mentions(lowerInput, k))) {
        return b;
      }
    }
    return null;
  }

  /**
   * Processes a learner spoken or typed turn against the current scenario script.
   */
  public processLearnerTurn(
    transcript: string,
    prosody?: {
      contour: IntonationContour;
      tonicProminent: boolean;
      npvi: number;
      symbol: string;
    }
  ): {
    learnerMessage: RoleplayMessage;
    partnerMessage: RoleplayMessage;
    coachMessage?: RoleplayMessage;
    isFinished: boolean;
    summary?: RoleplaySummary;
  } {
    const cleanInput = transcript.trim();
    const lowerInput = normaliseSpeech(cleanInput);

    if (prosody && typeof prosody.npvi === 'number') {
      this.npviSamples.push(prosody.npvi);
    }

    const currentStep = this.activeScenario.dialogueScript[this.currentTurnIndex] ||
      this.activeScenario.dialogueScript[this.activeScenario.dialogueScript.length - 1];

    this.activeScenario.phraseBox.forEach(phrase => {
      // Speech transcripts carry no punctuation, so it is ignored on both sides
      const words = (text: string) => normaliseSpeech(text).replace(/[^a-z0-9' ]+/g, ' ').replace(/\s+/g, ' ').trim();
      const opening = words(phrase.split(/\.\.\.|…/)[0]);
      if (opening && words(lowerInput).includes(opening)) this.phrasesUsed.add(phrase);
    });

    // Check for detectable recasting opportunities
    let matchedRecast: { original: string; recast: string } | undefined = undefined;
    if (currentStep.recasts) {
      for (const [errPattern, corrected] of Object.entries(currentStep.recasts)) {
        if (lowerInput.includes(errPattern.toLowerCase())) {
          matchedRecast = { original: errPattern, recast: corrected };
          this.recastsLogged.push({
            original: cleanInput,
            better: corrected,
            reason: ''
          });
          break;
        }
      }
    }

    // Dynamic branch resolution
    const matchedBranch = this.resolveBranch(currentStep, lowerInput);

    // Length alone says nothing about fit: the reply has to touch what the partner asked about
    if (Array.isArray(matchedBranch?.condition) || currentStep.expectedKeywords.some(k => mentions(lowerInput, k))) {
      this.onTopicTurns += 1;
    }

    const learnerMsg: RoleplayMessage = {
      id: `learner-${this.currentTurnIndex}-${Date.now()}`,
      sender: 'learner',
      text: cleanInput,
      recast: matchedRecast,
      timestamp: Date.now(),
      prosody,
      branchTaken: matchedBranch ? (Array.isArray(matchedBranch.condition) ? matchedBranch.condition.join('/') : matchedBranch.condition) : undefined
    };
    this.messages.push(learnerMsg);

    // Partner spoken response (branched or default)
    let partnerText = matchedBranch ? matchedBranch.reply : currentStep.partnerReply;
    if (matchedRecast) {
      partnerText = `${matchedRecast.recast.replace(/[.?!]*$/, '')}? ${partnerText}`;
    }

    let isSurprise = false;
    let coachTip = matchedBranch?.coachTip || currentStep.coachTip;

    // Trigger unexpected examiner/partner follow-up question
    if (
      this.surpriseFollowUpsEnabled &&
      !this.surpriseTurnTriggered &&
      this.currentTurnIndex === 1 &&
      this.activeScenario.surpriseFollowUps &&
      this.activeScenario.surpriseFollowUps.length > 0
    ) {
      const surprise = this.activeScenario.surpriseFollowUps[0];
      partnerText = `${partnerText} ${surprise.question}`;
      coachTip = surprise.coachTip;
      this.surpriseTurnTriggered = true;
      isSurprise = true;
    }

    const partnerMsg: RoleplayMessage = {
      id: `partner-${this.currentTurnIndex}-${Date.now()}`,
      sender: 'partner',
      text: partnerText,
      timestamp: Date.now(),
      isSurpriseChallenge: isSurprise
    };
    this.messages.push(partnerMsg);

    // Optional Coach Tip
    let coachMsg: RoleplayMessage | undefined = undefined;
    if (this.coachNotesEnabled && coachTip) {
      coachMsg = {
        id: `coach-${this.currentTurnIndex}-${Date.now()}`,
        sender: 'coach',
        text: coachTip,
        timestamp: Date.now()
      };
      this.messages.push(coachMsg);
    }

    this.currentTurnIndex++;
    const finished = this.isFinished();
    let summary: RoleplaySummary | undefined = undefined;

    if (finished) {
      summary = this.generateSummary();
    }

    return {
      learnerMessage: learnerMsg,
      partnerMessage: partnerMsg,
      coachMessage: coachMsg,
      isFinished: finished,
      summary
    };
  }

  public generateSummary(): RoleplaySummary {
    const avgNpvi = this.npviSamples.length > 0
      ? Math.round((this.npviSamples.reduce((a, b) => a + b, 0) / this.npviSamples.length) * 10) / 10
      : 55.0;

    const prosodyScore = Math.min(100, Math.max(65, Math.round(avgNpvi * 1.15)));

    return {
      scenarioId: this.activeScenario.id,
      title: this.activeScenario.title,
      cefrLevel: this.activeScenario.cefrLevel,
      completedTurns: this.currentTurnIndex,
      maxTurns: this.activeScenario.maxTurns,
      recastsCount: this.recastsLogged.length,
      prosodyScore,
      averageNpvi: avgNpvi,
      whatWentWell: [
        `Replies that fitted the conversation: ${this.onTopicTurns} of ${this.currentTurnIndex}.`,
        ...[...this.phrasesUsed].map(p => `Used the phrase "${p}"`)
      ],
      onTopicTurns: this.onTopicTurns,
      phrasesUsed: [...this.phrasesUsed],
      keyErrors: this.recastsLogged.slice(0, 3),
      usefulPhrases: [...this.activeScenario.phraseBox],
      canDoAchieved: this.onTopicTurns >= Math.ceil(this.activeScenario.maxTurns * 0.6)
    };
  }
}
