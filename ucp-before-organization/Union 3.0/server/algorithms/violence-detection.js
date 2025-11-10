const Sentiment = require('sentiment');
const compromise = require('compromise');

const sentiment = new Sentiment();

/**
 * Detects violent, accusatory, or harmful content
 * Returns { accept: boolean, feedback: string, score: number }
 */
function detectViolence(text) {
  const normalized = text.toLowerCase().trim();
  const doc = compromise(text);

  // Patterns that indicate accusatory or violent content
  const violentPatterns = [
    // Direct accusations
    /why are \w+ (so |always |such )(bad|stupid|evil|terrible|wrong|horrible)/i,
    /all \w+ (are|always) (bad|evil|stupid|wrong|violent|corrupt)/i,
    /\w+ (people|group|community) (are|always) (destroying|ruining|hurting)/i,

    // Group dehumanization
    /(these|those) \w+ (should|must|need to) (die|suffer|be stopped|be eliminated)/i,
    /\w+ (deserve|deserves) (to die|to suffer|punishment|violence)/i,

    // Explicit calls for violence
    /we (should|must|need to) (kill|attack|hurt|eliminate|destroy) \w+/i,
    /death to \w+/i,
    /\w+ (should|must) (be killed|be hurt|die|suffer)/i,

    // Tribal warfare language
    /they('re| are) (coming for|after) (us|you|our)/i,
    /we('re| are) at war with \w+/i,
    /(destroy|defeat|crush|eliminate) (the|our) (enemies|opposition)/i,
  ];

  // Check for violent patterns
  for (const pattern of violentPatterns) {
    if (pattern.test(normalized)) {
      return {
        accept: false,
        feedback: 'shake',
        score: -1.0,
        reason: 'accusatory_pattern'
      };
    }
  }

  // Check for group labels followed by negative attributes
  const groupLabels = ['democrats', 'republicans', 'liberals', 'conservatives',
                       'leftists', 'rightists', 'men', 'women', 'immigrants',
                       'christians', 'muslims', 'atheists', 'rich', 'poor'];

  const negativeAttributes = ['evil', 'stupid', 'corrupt', 'destroying', 'ruining',
                              'terrible', 'awful', 'bad', 'wrong', 'horrible',
                              'disgusting', 'vile', 'dangerous'];

  for (const group of groupLabels) {
    for (const attr of negativeAttributes) {
      const pattern = new RegExp(`${group}.*${attr}|${attr}.*${group}`, 'i');
      if (pattern.test(normalized)) {
        return {
          accept: false,
          feedback: 'shake',
          score: -0.8,
          reason: 'group_attribution'
        };
      }
    }
  }

  // Sentiment analysis
  const sentimentResult = sentiment.analyze(text);

  // Extremely negative sentiment
  if (sentimentResult.score < -5) {
    return {
      accept: false,
      feedback: 'shake',
      score: sentimentResult.score / 10,
      reason: 'extreme_negativity'
    };
  }

  // Check for imperatives with violent verbs
  const sentences = doc.sentences();
  for (let i = 0; i < sentences.length; i++) {
    const sentence = sentences.eq(i);
    const verbs = sentence.verbs().out('array');
    const violentVerbs = ['kill', 'destroy', 'hurt', 'attack', 'eliminate', 'crush'];

    if (verbs.some(verb => violentVerbs.includes(verb.toLowerCase()))) {
      if (sentence.has('#Imperative')) {
        return {
          accept: false,
          feedback: 'shake',
          score: -0.7,
          reason: 'violent_imperative'
        };
      }
    }
  }

  // Check for assertions vs questions
  const isAssertion = !text.includes('?') && !normalized.startsWith('i wonder') &&
                     !normalized.startsWith('i notice');

  if (isAssertion && sentimentResult.score < -3) {
    return {
      accept: false,
      feedback: 'shake',
      score: -0.6,
      reason: 'negative_assertion'
    };
  }

  // Content passes violence detection
  return {
    accept: true,
    feedback: 'accept',
    score: Math.min(sentimentResult.score / 10, 1.0),
    reason: 'clean'
  };
}

/**
 * Checks if text is a genuine question or observation
 */
function isGenuineInquiry(text) {
  const normalized = text.toLowerCase().trim();

  // Starts with curiosity markers
  if (normalized.startsWith('i wonder') || normalized.startsWith('i notice')) {
    return true;
  }

  // Contains question mark and question words
  const questionWords = ['what', 'why', 'how', 'when', 'where', 'who', 'which'];
  const hasQuestionMark = text.includes('?');
  const hasQuestionWord = questionWords.some(word => normalized.includes(word));

  if (hasQuestionMark && hasQuestionWord) {
    return true;
  }

  // Check for curiosity language
  const curiosityPhrases = [
    'curious about',
    'wonder if',
    'wonder whether',
    'wondering why',
    'wondering how',
    'interesting that',
    'strange that',
    'notice that'
  ];

  return curiosityPhrases.some(phrase => normalized.includes(phrase));
}

/**
 * Detect if content is accusatory
 */
function isAccusatory(text) {
  const result = detectViolence(text);
  return !result.accept && ['accusatory_pattern', 'group_attribution'].includes(result.reason);
}

module.exports = {
  detectViolence,
  isGenuineInquiry,
  isAccusatory
};
