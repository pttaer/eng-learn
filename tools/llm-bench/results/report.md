# Model scores

|  | gemma-4-E2B-it-qat-UD-Q4_K_XL | gemma-4-E4B-it-qat-UD-Q4_K_XL |
| --- | ---: | ---: |
| Fixes a sentence with one mistake | 59/60 | 59/60 |
| Fixes a sentence with several mistakes | 10/10 | 10/10 |
| Leaves a correct sentence alone | 34/40 | 36/40 |
| Explains gently: Vietnamese, 2 sentences at most | 6/6 | 6/6 |
| Explains teasingly: same rules | 6/6 | 6/6 |
| Answers a question: key points present | 9/10 | 10/10 |
| Talk: short English, one question | 6/10 | 9/10 |
| Writing speed on this computer, tokens/s | 14.1 | 6.6 |
| Reading speed on this computer, tokens/s | 134 | 44 |
| Peak memory on this computer, GB | 2.8 | 4.0 |

The explanation, question and talk rows only check form and key words. Whether the text is true and natural: read answers.md.

## Failed sentence cases

### gemma-4-E2B-it-qat-UD-Q4_K_XL

- fix-one: "I had cut my hair at the salon yesterday." gave "I cut my hair at the salon yesterday.", expected "I had my hair cut at the salon yesterday."
- keep-right: "My family are all doctors." gave "My family is all doctors."
- keep-right: "He is in hospital." gave "He is in the hospital."
- keep-right: "I have few friends, but they are good ones." gave "I have a few good friends."
- keep-right: "He is taller than me." gave "He is taller than I am."
- keep-right: "Because I was sick, I stayed at home." gave "Because I was sick, I stayed home."
- keep-right: "He is one of the best players in the team." gave "He is one of the best players on the team."

### gemma-4-E4B-it-qat-UD-Q4_K_XL

- fix-one: "I had cut my hair at the salon yesterday." gave "I cut my hair at the salon yesterday.", expected "I had my hair cut at the salon yesterday."
- keep-right: "He is in hospital." gave "He is in the hospital."
- keep-right: "I have few friends, but they are good ones." gave "I have a few friends, but they are good ones."
- keep-right: "Because I was sick, I stayed at home." gave "Because I was sick, I stayed home."
- keep-right: "He is one of the best players in the team." gave "He is one of the best players on the team."
