/**
 * Union Alpha 3.1 - Radiance Analyzer
 * Maps thoughts to brightness spectrum: Bright curiosity → Dim hatred
 */

const Sentiment = require('sentiment');
const sentiment = new Sentiment();

/**
 * Analyze text and return radiance score (0-1)
 * 1.0 = Pure curiosity/wonder (bright white)
 * 0.7 = Observation/openness (cool white)
 * 0.5 = Neutral (amber)
 * 0.3 = Frustration/accusation (dark brown)
 * 0.0 = Hatred/violence (near black)
 */
function calculateRadiance(text) {
  // Get sentiment analysis
  const sentimentResult = sentiment.analyze(text);
  const sentimentScore = sentimentResult.score;
  const sentimentComparative = sentimentResult.comparative; // normalized by word count

  const scores = {
    curiosity: detectCuriosity(text),
    observation: detectObservation(text),
    openness: detectOpenness(text),
    certainty: detectCertainty(text),
    frustration: detectFrustration(text),
    accusation: detectAccusation(text),
    hatred: detectHatred(text)
  };

  // Base radiance from emotional tone detection
  let baseRadiance = 0.5; // Start neutral

  // Positive indicators (raise radiance)
  if (scores.curiosity > 0) {
    baseRadiance += scores.curiosity * 0.4; // Questions boost significantly
  }
  if (scores.observation > 0) {
    baseRadiance += scores.observation * 0.25; // Observations boost moderately
  }
  if (scores.openness > 0) {
    baseRadiance += scores.openness * 0.2; // Open language boosts
  }

  // Negative indicators (lower radiance)
  if (scores.certainty > 0) {
    baseRadiance -= scores.certainty * 0.15; // Certainty lowers slightly
  }
  if (scores.frustration > 0) {
    baseRadiance -= scores.frustration * 0.3; // Frustration lowers moderately
  }
  if (scores.accusation > 0) {
    baseRadiance -= scores.accusation * 0.4; // Accusation lowers significantly
  }
  if (scores.hatred > 0) {
    baseRadiance -= scores.hatred * 0.5; // Hatred lowers severely
  }

  // Apply sentiment analysis (subtle influence)
  const sentimentInfluence = sentimentComparative * 0.1; // -0.5 to +0.5 typical range
  baseRadiance += sentimentInfluence;

  // Clamp to 0-1 range
  return Math.max(0, Math.min(1, baseRadiance));
}

function detectCuriosity(text) {
  const patterns = [
    /\?$/,                              // Ends with question mark
    /^(why|how|what if|i wonder)/i,     // Question starters
    /wonder/i,                           // Contains "wonder"
    /curious/i,                          // Contains "curious"
    /what does it mean/i,                // Philosophical inquiry
    /could it be/i,                      // Speculation
    /is it possible/i,                   // Open possibility
    /what would happen if/i              // Hypothetical
  ];

  const questionWords = ['why', 'how', 'what', 'could', 'might', 'possibly'];
  const hasQuestionWord = questionWords.some(word =>
    text.toLowerCase().includes(word)
  );

  let score = 0;
  patterns.forEach(pattern => {
    if (pattern.test(text)) score += 0.15;
  });

  // Strong boost for actual questions
  if (text.includes('?')) {
    score += 0.4;
    // Extra boost if it's an open-ended "why" or "how" question
    if (/^(why|how)/i.test(text)) score += 0.2;
  }

  // Boost for tentative language (indicates genuine inquiry)
  if (/maybe|perhaps|might|possibly|could/i.test(text)) {
    score += 0.1;
  }

  return Math.min(1, score);
}

function detectObservation(text) {
  const observationMarkers = [
    /^i notice/i,
    /^i see/i,
    /^it seems/i,
    /^there appears to be/i,
    /interesting that/i,
    /^looking at/i,
    /^when i observe/i,
    /^what stands out/i
  ];

  let score = 0;

  // Check for observation markers
  observationMarkers.forEach(pattern => {
    if (pattern.test(text)) score += 0.3;
  });

  // Check for descriptive language (not judgmental)
  const descriptiveWords = ['appears', 'seems', 'looks like', 'reminds me', 'shows'];
  if (descriptiveWords.some(word => text.toLowerCase().includes(word))) {
    score += 0.2;
  }

  // Reduce score for judgmental/absolute language
  if (/always|never|obviously|clearly|definitely|must|should/i.test(text)) {
    score -= 0.4;
  }

  return Math.max(0, Math.min(1, score));
}

function detectOpenness(text) {
  const opennessMarkers = [
    /maybe/i,
    /perhaps/i,
    /might/i,
    /could be/i,
    /possibly/i,
    /it's complicated/i,
    /i'm not sure/i,
    /i don't know/i,
    /both.*and/i,           // Acknowledging complexity
    /on one hand.*on the other/i
  ];

  let score = 0;
  opennessMarkers.forEach(pattern => {
    if (pattern.test(text)) score += 0.2;
  });

  return Math.min(1, score);
}

function detectCertainty(text) {
  const certaintyMarkers = [
    /^(obviously|clearly|definitely|absolutely|certainly)/i,
    /the fact is/i,
    /everyone knows/i,
    /it's obvious/i,
    /without a doubt/i,
    /no question/i,
    /undeniably/i,
    /^(this is|that is) (wrong|right|true|false)/i
  ];

  let score = 0;
  certaintyMarkers.forEach(pattern => {
    if (pattern.test(text)) score += 0.25;
  });

  // Check for declarative statements without nuance
  if (!text.includes('?') && /^(this|that|it) (is|was|will)/i.test(text)) {
    score += 0.1;
  }

  return Math.min(1, score);
}

function detectFrustration(text) {
  const frustrationPatterns = [
    /can't stand/i,
    /sick of/i,
    /tired of/i,
    /annoying/i,
    /frustrating/i,
    /why do(n't|nt) (they|people)/i,  // Frustrated rhetorical questions
    /makes me (angry|mad|upset)/i,
    /this is (ridiculous|absurd|insane)/i,
    /can't believe/i,
    /seriously\?/i
  ];

  let score = 0;
  frustrationPatterns.forEach(p => {
    if (p.test(text)) score += 0.2;
  });

  // Check for intensifiers
  if (/so|really|very|extremely|incredibly|absolutely/i.test(text)) {
    score += 0.15;
  }

  // Exclamation marks indicate emotional intensity
  const exclamationCount = (text.match(/!/g) || []).length;
  score += Math.min(0.3, exclamationCount * 0.15);

  return Math.min(1, score);
}

function detectAccusation(text) {
  const accusatoryPatterns = [
    /they always/i,
    /they never/i,
    /those people/i,
    /all \w+ are/i,
    /(liberals|conservatives|democrats|republicans) (are|always|never)/i,
    /\w+ is (the problem|to blame|responsible for)/i,
    /because of (them|those|they)/i,
    /it's \w+'s fault/i
  ];

  let score = 0;

  // Check for accusatory patterns
  accusatoryPatterns.forEach(p => {
    if (p.test(text)) score += 0.3;
  });

  // Check for absolute language (always, never, all, none, every)
  const absoluteWords = ['always', 'never', 'all', 'none', 'every', 'completely', 'totally'];
  const absoluteCount = absoluteWords.filter(word =>
    text.toLowerCase().includes(word)
  ).length;
  score += absoluteCount * 0.15;

  // Check for "us vs them" framing
  if (/\b(us|we)\b.*\b(them|they)\b|\b(them|they)\b.*\b(us|we)\b/i.test(text)) {
    score += 0.2;
  }

  return Math.min(1, score);
}

function detectHatred(text) {
  const hatePatterns = [
    /should (die|be killed|suffer)/i,
    /deserve to (die|suffer)/i,
    /hate/i,
    /destroy (them|those)/i,
    /kill/i
  ];

  const hasHate = hatePatterns.some(p => p.test(text));
  const hasSlurs = detectSlurs(text);

  if (hasHate || hasSlurs) return 1.0;
  return 0;
}

function detectSlurs(text) {
  // Basic slur detection - extend as needed
  const slurPatterns = [
    // Add patterns carefully to avoid false positives
  ];

  return slurPatterns.some(p => p.test(text));
}

/**
 * Map radiance to color spectrum
 * Returns hex color for visualization
 */
function radianceToColor(radiance) {
  const colors = [
    { threshold: 0.0, color: 0x1A0808 },  // Near-black (hatred)
    { threshold: 0.3, color: 0x4A3A3A },  // Dark brown (accusation)
    { threshold: 0.5, color: 0xFFE4B8 },  // Neutral amber
    { threshold: 0.7, color: 0xE8F4FF },  // Cool white (curiosity)
    { threshold: 1.0, color: 0xFFFFFF }   // Pure white (wonder)
  ];

  for (let i = colors.length - 1; i >= 0; i--) {
    if (radiance >= colors[i].threshold) {
      return colors[i].color;
    }
  }

  return colors[0].color;
}

/**
 * Calculate Z-axis layer based on emotional quality
 * Curiosity floats up, hatred sinks down
 */
function calculateLayer(radiance) {
  // Map radiance (0-1) to layers (-100 to +100)
  // 1.0 radiance → z=100 (curiosity layer)
  // 0.5 radiance → z=0 (neutral layer)
  // 0.0 radiance → z=-100 (shadow layer)

  return (radiance - 0.5) * 200;
}

/**
 * Measure abstraction level of thought
 * Abstract/philosophical = closer to hub center
 * Specific/personal = farther from hub center
 */
function measureAbstraction(text) {
  const abstractMarkers = [
    /why do (we|people|humans)/i,
    /what is (the meaning|meaning of)/i,
    /existence/i,
    /consciousness/i,
    /universe/i,
    /life/i,
    /death/i,
    /purpose/i,
    /truth/i
  ];

  const specificMarkers = [
    /my|mine|I /i,
    /yesterday|today|tomorrow/i,
    /\d{4}/,  // Years indicate specific events
    /he|she|they said/i,
    /at work|at home|at school/i
  ];

  let abstractScore = 0;
  abstractMarkers.forEach(pattern => {
    if (pattern.test(text)) abstractScore += 0.2;
  });

  let specificScore = 0;
  specificMarkers.forEach(pattern => {
    if (pattern.test(text)) specificScore += 0.2;
  });

  // Return abstraction level (0 = very specific, 1 = very abstract)
  const abstraction = abstractScore / (abstractScore + specificScore + 0.1);
  return Math.max(0, Math.min(1, abstraction));
}

module.exports = {
  calculateRadiance,
  radianceToColor,
  calculateLayer,
  measureAbstraction,
  detectCuriosity,
  detectObservation,
  detectOpenness,
  detectCertainty,
  detectFrustration,
  detectAccusation,
  detectHatred
};
