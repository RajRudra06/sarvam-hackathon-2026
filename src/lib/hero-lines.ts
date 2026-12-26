/**
 * The few lines the app says itself (not written by 105B per page), in every language the hero speaks.
 *
 * Why a table: these lines are the same for every book, so they are translated once instead of on every
 * page. Translated with Sarvam Translate (sarvam-translate:v1) on 26 Dec and checked by translating each
 * line back to English. Hindi and Marathi were then edited by hand: the quiz and teach lines use the
 * informal "you" a parent uses with a child, and the Marathi and Odia "ask your child" lines had come back
 * as "ask your daughter" (the same gender guess the translator makes on story pages).
 * The three "teach the hero" lines (26 Dec) avoid gendered verbs for the hero and the child: Hindi and
 * Punjabi were rephrased by hand for that, and the Tamil question was fixed to "who will you teach it to".
 */
export interface HeroLines {
  /** The hero offers the quiz; the buttons say "Easy" and "Tricky". */
  quiz: string;
  /** The hero hands over to the child, after the child's name. */
  teach: string;
  /** The hero asks whom the child will teach: the hero, or the family. */
  teachWho: string;
  /** The hero, as the student: it can't remember its own story. No gendered verbs about the hero or the child. */
  teachHero: string;
  /** The hero, after being taught, before the questions about the parts left out. */
  heroWonders: string;
  /** For the parent, above the questions about the parts the child left out. */
  askMissed: string;
  /** For the parent: the heading of the talk-about-it card. */
  grownUps: string;
  whatHappened: string;
  dinner: string;
}

export const ENGLISH_LINES: HeroLines = {
  quiz: "Shall I ask you some questions? Easy ones or tricky ones?",
  teach: "Now it's your turn! Tell your family what happened in the story, in your own words.",
  teachWho: "Who will you teach the story to? Me, or your family?",
  teachHero: "Oh no, I can't remember my own story! Can you teach it to me, in your own words?",
  heroWonders: "Thank you! But I still don't know this:",
  askMissed: "Ask your child about the parts not told yet:",
  grownUps: "For parents: talk about the story",
  whatHappened: "What happened on this page:",
  dinner: "Questions to ask at dinner:",
};

const LINES: Record<string, HeroLines> = {
  "en-IN": ENGLISH_LINES,
  "hi-IN": {
    quiz: "क्या मैं तुमसे कुछ सवाल पूछूँ? आसान वाले या मुश्किल वाले?",
    teach: "अब तुम्हारी बारी! अपने घरवालों को अपने शब्दों में बताओ कि कहानी में क्या हुआ।",
    teachWho: "कहानी किसे सिखानी है? मुझे, या अपने घरवालों को?",
    teachHero: "अरे! मुझे तो अपनी ही कहानी याद नहीं रही! अपने शब्दों में मुझे सिखा दो!",
    heroWonders: "शुक्रिया! पर मुझे ये अभी भी नहीं पता:",
    askMissed: "अपने बच्चे से उन हिस्सों के बारे में पूछें जो अभी तक नहीं बताए गए हैं:",
    grownUps: "माता-पिता के लिए: कहानी के बारे में बात करें",
    whatHappened: "इस पन्ने पर क्या हुआ:",
    dinner: "रात के खाने पर पूछने के लिए सवाल:",
  },
  "bn-IN": {
    quiz: "আমি কি তোমাকে কিছু প্রশ্ন করব? সহজ প্রশ্ন নাকি কঠিন?",
    teach: "এবার তোমার পালা! তোমার পরিবারকে গল্পে কী ঘটেছে, নিজের ভাষায় বলো।",
    teachWho: "তুমি কাকে গল্পটি শেখাবে? আমাকে, নাকি তোমার পরিবারকে?",
    teachHero: "ওহ, না, আমি তো নিজের গল্পই মনে করতে পারছি না! তুমি কি তোমার নিজের ভাষায় আমাকে শেখাতে পারবে?",
    heroWonders: "ধন্যবাদ! কিন্তু আমি এখনও এটা জানি না:",
    askMissed: "তোমার সন্তানকে এখনও বলা হয়নি এমন অংশ সম্পর্কে জিজ্ঞাসা করুন:",
    grownUps: "বাবা-মায়ের জন্য: গল্পটি সম্পর্কে কথা বলুন",
    whatHappened: "এই পৃষ্ঠায় কী ঘটেছে:",
    dinner: "রাতের খাবারের সময় জিজ্ঞাসা করার প্রশ্ন:",
  },
  "ta-IN": {
    quiz: "சில கேள்விகள் கேட்கட்டுமா? சுலபமானவையா? கஷ்டமானவையா?",
    teach: "இனி உங்க முறை! கதையில் என்ன நடந்தது என்பதை உங்கள் குடும்பத்தினரிடம் உங்கள் சொந்த வார்த்தைகளில் சொல்லுங்கள்.",
    teachWho: "கதையை யாருக்குச் சொல்லித் தரப் போகிறாய்? எனக்கா, உன் குடும்பத்துக்கா?",
    teachHero: "ஐயோ, எனக்கு என் கதையே நினைவில்லையே! உன் வார்த்தைகளில் எனக்குக் கற்றுத் தர முடியுமா?",
    heroWonders: "நன்றி! ஆனால் எனக்கு இது இன்னும் தெரியவில்லை:",
    askMissed: "உங்கள் குழந்தையிடம் இன்னும் சொல்லப்படாத பகுதிகளைப் பற்றி கேளுங்கள்:",
    grownUps: "பெற்றோர்களுக்கு: கதையைப் பற்றி பேசுங்கள்",
    whatHappened: "இந்த பக்கத்தில் என்ன நடந்தது:",
    dinner: "இரவு உணவின் போது கேட்க வேண்டிய கேள்விகள்:",
  },
  "te-IN": {
    quiz: "నేను మిమ్మల్ని కొన్ని ప్రశ్నలు అడగనా? సులభమైనవా లేదా కష్టమైనవా?",
    teach: "ఇప్పుడు మీ వంతు! కథలో ఏమి జరిగిందో మీ కుటుంబ సభ్యులకు మీ స్వంత మాటల్లో చెప్పండి.",
    teachWho: "నీవు ఈ కథను ఎవరికి నేర్పుతావు? నాకా, లేక నీ కుటుంబ సభ్యులకునా?",
    teachHero: "అయ్యో, నాకైతే నా కథ గుర్తులేదు! నీ స్వంత మాటల్లో నాకు నేర్పగలవా?",
    heroWonders: "ధన్యవాదాలు! కానీ నాకు ఇది ఇంకా తెలియదు:",
    askMissed: "ఇంకా చెప్పని భాగాల గురించి మీ పిల్లలను అడగండి:",
    grownUps: "తల్లిదండ్రుల కోసం: కథ గురించి మాట్లాడండి",
    whatHappened: "ఈ పేజీలో ఏమి జరిగింది:",
    dinner: "రాత్రి భోజనంలో అడగవలసిన ప్రశ్నలు:",
  },
  "kn-IN": {
    quiz: "ನಾನು ನಿಮಗೆ ಕೆಲವು ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಬೇಕೆ? ಸುಲಭವಾದವುಗಳೋ ಅಥವಾ ಕಷ್ಟಕರವಾದವುಗಳೋ?",
    teach: "ಈಗ ನಿಮ್ಮ ಸರದಿ! ಕಥೆಯಲ್ಲಿ ಏನಾಯಿತು ಎಂಬುದನ್ನು ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ನಿಮ್ಮ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ಹೇಳಿ.",
    teachWho: "ನೀನು ಯಾರಿಗೆ ಕಥೆ ಹೇಳುವೆ? ನನಗಾ, ಅಥವಾ ನಿನ್ನ ಕುಟುಂಬದವರಿಗಾ?",
    teachHero: "ಓಹ್, ಇಲ್ಲ, ನನಗೆ ನನ್ನ ಸ್ವಂತ ಕಥೆ ನೆನಪಿಲ್ಲ! ನಿನ್ನ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ನನಗೆ ಹೇಳಬಲ್ಲೆಯಾ?",
    heroWonders: "ಧನ್ಯವಾದಗಳು! ಆದರೆ ನನಗೆ ಇನ್ನೂ ಇದು ತಿಳಿದಿಲ್ಲ:",
    askMissed: "ನಿಮ್ಮ ಮಗುವಿಗೆ ಇನ್ನೂ ಹೇಳದ ಭಾಗಗಳ ಬಗ್ಗೆ ಕೇಳಿ:",
    grownUps: "ಪೋಷಕರಿಗೆ: ಕಥೆಯ ಬಗ್ಗೆ ಮಾತನಾಡಿ",
    whatHappened: "ಈ ಪುಟದಲ್ಲಿ ಏನಾಯಿತು:",
    dinner: "ಊಟದ ಸಮಯದಲ್ಲಿ ಕೇಳಬೇಕಾದ ಪ್ರಶ್ನೆಗಳು:",
  },
  "ml-IN": {
    quiz: "ഞാൻ നിങ്ങളോട് ചില ചോദ്യങ്ങൾ ചോദിക്കട്ടെ? എളുപ്പമുള്ളതോ ബുദ്ധിമുട്ടുള്ളതോ?",
    teach: "ഇനി നിങ്ങളുടെ ഊഴമാണ്! കഥയിൽ സംഭവിച്ചത് നിങ്ങളുടെ സ്വന്തം വാക്കുകളിൽ കുടുംബത്തോട് പറയുക.",
    teachWho: "ആർക്കാണ് നീ ഈ കഥ പഠിപ്പിക്കുക? എനിക്കോ, നിന്റെ കുടുംബത്തിനോ?",
    teachHero: "ഓഹ്, എനിക്ക് എന്റെ സ്വന്തം കഥ ഓർമ്മയില്ല! നിനക്ക് ഇത് നിന്റെ വാക്കുകളിൽ എനിക്ക് പഠിപ്പിക്കാമോ?",
    heroWonders: "നന്ദി! പക്ഷേ എനിക്കിപ്പോഴും ഇത് അറിയില്ല:",
    askMissed: "ഇതുവരെ പറയാത്ത ഭാഗങ്ങളെക്കുറിച്ച് നിങ്ങളുടെ കുട്ടിയോട് ചോദിക്കുക:",
    grownUps: "മാതാപിതാക്കൾക്ക്: കഥയെക്കുറിച്ച് സംസാരിക്കുക",
    whatHappened: "ഈ പേജിൽ സംഭവിച്ചത്:",
    dinner: "അത്താഴ സമയത്ത് ചോദിക്കേണ്ട ചോദ്യങ്ങൾ:",
  },
  "mr-IN": {
    quiz: "मी तुला काही प्रश्न विचारू का? सोपे की अवघड?",
    teach: "आता तुझी पाळी आहे! तुझ्या कुटुंबाला गोष्टीत काय घडले ते तुझ्याच शब्दांत सांग.",
    teachWho: "गोष्ट कोणाला शिकवणार? मला, की घरच्यांना?",
    teachHero: "अरे! मला तर माझीच गोष्ट आठवत नाहीये! तुझ्या शब्दांत मला शिकवशील?",
    heroWonders: "धन्यवाद! पण मला हे अजून माहीत नाही:",
    askMissed: "मुलांनी जे भाग अजून सांगितले नाहीत, त्यांबद्दल विचारा:",
    grownUps: "पालकांसाठी: गोष्टीबद्दल बोला",
    whatHappened: "या पानावर काय घडले:",
    dinner: "रात्रीच्या जेवणात विचारायचे प्रश्न:",
  },
  "gu-IN": {
    quiz: "હું તમને કેટલાક પ્રશ્નો પૂછું? સરળ કે મુશ્કેલ?",
    teach: "હવે તમારો વારો છે! તમારા પરિવારને કહો કે વાર્તામાં શું થયું, તમારા પોતાના શબ્દોમાં.",
    teachWho: "તું કોને વાર્તા શીખવીશ? મને, કે તારા પરિવારને?",
    teachHero: "ઓહ ના, મને મારી પોતાની વાર્તા યાદ નથી! શું તું મને તારા પોતાના શબ્દોમાં શીખવી શકે છે?",
    heroWonders: "આભાર! પણ મને હજી પણ આ ખબર નથી:",
    askMissed: "તમારા બાળકને હજી સુધી ન કહેવાયેલા ભાગો વિશે પૂછો:",
    grownUps: "માતાપિતા માટે: વાર્તા વિશે વાત કરો",
    whatHappened: "આ પૃષ્ઠ પર શું થયું:",
    dinner: "રાત્રિભોજન વખતે પૂછવાના પ્રશ્નો:",
  },
  "pa-IN": {
    quiz: "ਕੀ ਮੈਂ ਤੁਹਾਨੂੰ ਕੁਝ ਸਵਾਲ ਪੁੱਛਾਂ? ਸੌਖੇ ਜਾਂ ਔਖੇ?",
    teach: "ਹੁਣ ਤੁਹਾਡੀ ਵਾਰੀ ਹੈ! ਆਪਣੇ ਪਰਿਵਾਰ ਨੂੰ ਦੱਸੋ ਕਿ ਕਹਾਣੀ ਵਿੱਚ ਕੀ ਹੋਇਆ, ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ।",
    teachWho: "ਕਹਾਣੀ ਕਿਸਨੂੰ ਸਿਖਾਉਣੀ ਹੈ? ਮੈਨੂੰ, ਜਾਂ ਆਪਣੇ ਪਰਿਵਾਰ ਨੂੰ?",
    teachHero: "ਓਹ ਨਹੀਂ, ਮੈਨੂੰ ਆਪਣੀ ਕਹਾਣੀ ਵੀ ਯਾਦ ਨਹੀਂ! ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ ਮੈਨੂੰ ਸਿਖਾ ਦੇ!",
    heroWonders: "ਧੰਨਵਾਦ! ਪਰ ਮੈਨੂੰ ਅਜੇ ਵੀ ਇਹ ਨਹੀਂ ਪਤਾ:",
    askMissed: "ਆਪਣੇ ਬੱਚੇ ਨੂੰ ਉਨ੍ਹਾਂ ਹਿੱਸਿਆਂ ਬਾਰੇ ਪੁੱਛੋ ਜੋ ਅਜੇ ਤੱਕ ਨਹੀਂ ਦੱਸੇ ਗਏ:",
    grownUps: "ਮਾਪਿਆਂ ਲਈ: ਕਹਾਣੀ ਬਾਰੇ ਗੱਲ ਕਰੋ",
    whatHappened: "ਇਸ ਪੰਨੇ 'ਤੇ ਕੀ ਹੋਇਆ:",
    dinner: "ਰਾਤ ਦੇ ਖਾਣੇ 'ਤੇ ਪੁੱਛਣ ਲਈ ਸਵਾਲ:",
  },
  "od-IN": {
    quiz: "ମୁଁ ତୁମକୁ କିଛି ପ୍ରଶ୍ନ ପଚାରିବି କି? ସହଜ ପ୍ରଶ୍ନ ନା କଷ୍ଟ ପ୍ରଶ୍ନ?",
    teach: "ବର୍ତ୍ତମାନ ତୁମର ପାଳି! ତୁମେ ତୁମର ପରିବାରକୁ କାହାଣୀରେ କ'ଣ ଘଟିଥିଲା ତାହା ନିଜ ଶବ୍ଦରେ କୁହ।",
    teachWho: "ତୁମେ କାହାକୁ କାହାଣୀ ଶିଖାଇବ? ମୋତେ, ନା ତୁମ ପରିବାରକୁ?",
    teachHero: "ଓହୋ ନା, ମୁଁ ନିଜ କାହାଣୀ ମନେ ରଖିପାରୁନାହିଁ! ତୁମେ କ'ଣ ଏହାକୁ ମୋତେ ତୁମ ନିଜ ଶବ୍ଦରେ ଶିଖାଇ ପାରିବ?",
    heroWonders: "ଧନ୍ୟବାଦ! କିନ୍ତୁ ମୁଁ ଏବେ ବି ଏହା ଜାଣିନାହିଁ:",
    askMissed: "ଆପଣଙ୍କ ପିଲାକୁ ଏପର୍ଯ୍ୟନ୍ତ କୁହାଯାଇ ନଥିବା ଅଂଶ ବିଷୟରେ ପଚାରନ୍ତୁ:",
    grownUps: "ଅଭିଭାବକମାନଙ୍କ ପାଇଁ: କାହାଣୀ ବିଷୟରେ କଥା ହୁଅନ୍ତୁ",
    whatHappened: "ଏହି ପୃଷ୍ଠାରେ କ'ଣ ଘଟିଥିଲା:",
    dinner: "ରାତ୍ରି ଭୋଜନରେ ପଚାରିବାକୁ ଥିବା ପ୍ରଶ୍ନ:",
  },
};

/** The app's own lines in `language` (a code like "mr-IN"); English for anything unknown. */
export function heroLines(language: string): HeroLines {
  return LINES[language] ?? ENGLISH_LINES;
}

export const HERO_LINE_LANGUAGES = Object.keys(LINES);
