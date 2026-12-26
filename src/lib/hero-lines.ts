/**
 * The few lines the app says itself (not written by 105B per page), in every language the hero speaks.
 *
 * Why a table: these lines are the same for every book, so they are translated once instead of on every
 * page. Translated with Sarvam Translate (sarvam-translate:v1) on 26 Dec and checked by translating each
 * line back to English. Hindi and Marathi were then edited by hand: the quiz and teach lines use the
 * informal "you" a parent uses with a child, and the Marathi and Odia "ask your child" lines had come back
 * as "ask your daughter" (the same gender guess the translator makes on story pages).
 */
export interface HeroLines {
  /** The hero offers the quiz; the buttons say "Easy" and "Tricky". */
  quiz: string;
  /** The hero hands over to the child, after the child's name. */
  teach: string;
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
    askMissed: "अपने बच्चे से उन हिस्सों के बारे में पूछें जो अभी तक नहीं बताए गए हैं:",
    grownUps: "माता-पिता के लिए: कहानी के बारे में बात करें",
    whatHappened: "इस पन्ने पर क्या हुआ:",
    dinner: "रात के खाने पर पूछने के लिए सवाल:",
  },
  "bn-IN": {
    quiz: "আমি কি তোমাকে কিছু প্রশ্ন করব? সহজ প্রশ্ন নাকি কঠিন?",
    teach: "এবার তোমার পালা! তোমার পরিবারকে গল্পে কী ঘটেছে, নিজের ভাষায় বলো।",
    askMissed: "তোমার সন্তানকে এখনও বলা হয়নি এমন অংশ সম্পর্কে জিজ্ঞাসা করুন:",
    grownUps: "বাবা-মায়ের জন্য: গল্পটি সম্পর্কে কথা বলুন",
    whatHappened: "এই পৃষ্ঠায় কী ঘটেছে:",
    dinner: "রাতের খাবারের সময় জিজ্ঞাসা করার প্রশ্ন:",
  },
  "ta-IN": {
    quiz: "சில கேள்விகள் கேட்கட்டுமா? சுலபமானவையா? கஷ்டமானவையா?",
    teach: "இனி உங்க முறை! கதையில் என்ன நடந்தது என்பதை உங்கள் குடும்பத்தினரிடம் உங்கள் சொந்த வார்த்தைகளில் சொல்லுங்கள்.",
    askMissed: "உங்கள் குழந்தையிடம் இன்னும் சொல்லப்படாத பகுதிகளைப் பற்றி கேளுங்கள்:",
    grownUps: "பெற்றோர்களுக்கு: கதையைப் பற்றி பேசுங்கள்",
    whatHappened: "இந்த பக்கத்தில் என்ன நடந்தது:",
    dinner: "இரவு உணவின் போது கேட்க வேண்டிய கேள்விகள்:",
  },
  "te-IN": {
    quiz: "నేను మిమ్మల్ని కొన్ని ప్రశ్నలు అడగనా? సులభమైనవా లేదా కష్టమైనవా?",
    teach: "ఇప్పుడు మీ వంతు! కథలో ఏమి జరిగిందో మీ కుటుంబ సభ్యులకు మీ స్వంత మాటల్లో చెప్పండి.",
    askMissed: "ఇంకా చెప్పని భాగాల గురించి మీ పిల్లలను అడగండి:",
    grownUps: "తల్లిదండ్రుల కోసం: కథ గురించి మాట్లాడండి",
    whatHappened: "ఈ పేజీలో ఏమి జరిగింది:",
    dinner: "రాత్రి భోజనంలో అడగవలసిన ప్రశ్నలు:",
  },
  "kn-IN": {
    quiz: "ನಾನು ನಿಮಗೆ ಕೆಲವು ಪ್ರಶ್ನೆಗಳನ್ನು ಕೇಳಬೇಕೆ? ಸುಲಭವಾದವುಗಳೋ ಅಥವಾ ಕಷ್ಟಕರವಾದವುಗಳೋ?",
    teach: "ಈಗ ನಿಮ್ಮ ಸರದಿ! ಕಥೆಯಲ್ಲಿ ಏನಾಯಿತು ಎಂಬುದನ್ನು ನಿಮ್ಮ ಕುಟುಂಬಕ್ಕೆ ನಿಮ್ಮ ಸ್ವಂತ ಮಾತುಗಳಲ್ಲಿ ಹೇಳಿ.",
    askMissed: "ನಿಮ್ಮ ಮಗುವಿಗೆ ಇನ್ನೂ ಹೇಳದ ಭಾಗಗಳ ಬಗ್ಗೆ ಕೇಳಿ:",
    grownUps: "ಪೋಷಕರಿಗೆ: ಕಥೆಯ ಬಗ್ಗೆ ಮಾತನಾಡಿ",
    whatHappened: "ಈ ಪುಟದಲ್ಲಿ ಏನಾಯಿತು:",
    dinner: "ಊಟದ ಸಮಯದಲ್ಲಿ ಕೇಳಬೇಕಾದ ಪ್ರಶ್ನೆಗಳು:",
  },
  "ml-IN": {
    quiz: "ഞാൻ നിങ്ങളോട് ചില ചോദ്യങ്ങൾ ചോദിക്കട്ടെ? എളുപ്പമുള്ളതോ ബുദ്ധിമുട്ടുള്ളതോ?",
    teach: "ഇനി നിങ്ങളുടെ ഊഴമാണ്! കഥയിൽ സംഭവിച്ചത് നിങ്ങളുടെ സ്വന്തം വാക്കുകളിൽ കുടുംബത്തോട് പറയുക.",
    askMissed: "ഇതുവരെ പറയാത്ത ഭാഗങ്ങളെക്കുറിച്ച് നിങ്ങളുടെ കുട്ടിയോട് ചോദിക്കുക:",
    grownUps: "മാതാപിതാക്കൾക്ക്: കഥയെക്കുറിച്ച് സംസാരിക്കുക",
    whatHappened: "ഈ പേജിൽ സംഭവിച്ചത്:",
    dinner: "അത്താഴ സമയത്ത് ചോദിക്കേണ്ട ചോദ്യങ്ങൾ:",
  },
  "mr-IN": {
    quiz: "मी तुला काही प्रश्न विचारू का? सोपे की अवघड?",
    teach: "आता तुझी पाळी आहे! तुझ्या कुटुंबाला गोष्टीत काय घडले ते तुझ्याच शब्दांत सांग.",
    askMissed: "मुलांनी जे भाग अजून सांगितले नाहीत, त्यांबद्दल विचारा:",
    grownUps: "पालकांसाठी: गोष्टीबद्दल बोला",
    whatHappened: "या पानावर काय घडले:",
    dinner: "रात्रीच्या जेवणात विचारायचे प्रश्न:",
  },
  "gu-IN": {
    quiz: "હું તમને કેટલાક પ્રશ્નો પૂછું? સરળ કે મુશ્કેલ?",
    teach: "હવે તમારો વારો છે! તમારા પરિવારને કહો કે વાર્તામાં શું થયું, તમારા પોતાના શબ્દોમાં.",
    askMissed: "તમારા બાળકને હજી સુધી ન કહેવાયેલા ભાગો વિશે પૂછો:",
    grownUps: "માતાપિતા માટે: વાર્તા વિશે વાત કરો",
    whatHappened: "આ પૃષ્ઠ પર શું થયું:",
    dinner: "રાત્રિભોજન વખતે પૂછવાના પ્રશ્નો:",
  },
  "pa-IN": {
    quiz: "ਕੀ ਮੈਂ ਤੁਹਾਨੂੰ ਕੁਝ ਸਵਾਲ ਪੁੱਛਾਂ? ਸੌਖੇ ਜਾਂ ਔਖੇ?",
    teach: "ਹੁਣ ਤੁਹਾਡੀ ਵਾਰੀ ਹੈ! ਆਪਣੇ ਪਰਿਵਾਰ ਨੂੰ ਦੱਸੋ ਕਿ ਕਹਾਣੀ ਵਿੱਚ ਕੀ ਹੋਇਆ, ਆਪਣੇ ਸ਼ਬਦਾਂ ਵਿੱਚ।",
    askMissed: "ਆਪਣੇ ਬੱਚੇ ਨੂੰ ਉਨ੍ਹਾਂ ਹਿੱਸਿਆਂ ਬਾਰੇ ਪੁੱਛੋ ਜੋ ਅਜੇ ਤੱਕ ਨਹੀਂ ਦੱਸੇ ਗਏ:",
    grownUps: "ਮਾਪਿਆਂ ਲਈ: ਕਹਾਣੀ ਬਾਰੇ ਗੱਲ ਕਰੋ",
    whatHappened: "ਇਸ ਪੰਨੇ 'ਤੇ ਕੀ ਹੋਇਆ:",
    dinner: "ਰਾਤ ਦੇ ਖਾਣੇ 'ਤੇ ਪੁੱਛਣ ਲਈ ਸਵਾਲ:",
  },
  "od-IN": {
    quiz: "ମୁଁ ତୁମକୁ କିଛି ପ୍ରଶ୍ନ ପଚାରିବି କି? ସହଜ ପ୍ରଶ୍ନ ନା କଷ୍ଟ ପ୍ରଶ୍ନ?",
    teach: "ବର୍ତ୍ତମାନ ତୁମର ପାଳି! ତୁମେ ତୁମର ପରିବାରକୁ କାହାଣୀରେ କ'ଣ ଘଟିଥିଲା ତାହା ନିଜ ଶବ୍ଦରେ କୁହ।",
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
