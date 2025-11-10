const API_URL = 'http://localhost:3004';

// EMOTIONALLY DIVERSE TEMPLATES
// Distributed across the radiance spectrum for visual stratification

// ✨ Pure Curiosity Templates (High Radiance: 0.85-1.0)
const curiosityTemplates = [
  "Why do we {verb}?",
  "How does {noun} actually work?",
  "I wonder if {noun} could {verb}?",
  "What if {noun} is connected to {noun}?",
  "Why does {noun} make us feel {emotion}?",
  "How might {noun} change in the future?",
  "What happens when we {verb}?",
  "Could {noun} be the reason we {verb}?",
  "I'm curious about the relationship between {noun} and {noun}?",
  "What does {noun} reveal about human nature?",
  "Why do some people {verb} while others don't?",
  "How could {noun} help us understand {noun}?",
  "What if we're wrong about {noun}?",
  "I wonder why {noun} affects {noun}?",
  "Is it possible that {noun} influences how we {verb}?"
];

// 💡 Observation Templates (Medium-High Radiance: 0.7-0.85)
const observationTemplates = [
  "I notice that {noun} seems to {verb}",
  "It seems like {noun} changes when we're {emotion}",
  "Looking at {noun}, it appears that {noun} plays a role",
  "I see patterns in how people {verb}",
  "It's interesting that {noun} and {noun} both {verb}",
  "When I observe {noun}, I notice {noun}",
  "There appears to be a connection between {noun} and {noun}",
  "I've noticed people {verb} more when they're {emotion}",
  "It seems that {noun} affects how we {verb}",
  "What stands out is how {noun} influences {noun}"
];

// ⚖️ Neutral Templates (Medium Radiance: 0.5-0.7)
const neutralTemplates = [
  "the connection between {noun} and {noun}",
  "how {noun} affects our daily lives",
  "the way {noun} changes over time",
  "the patterns in {noun}",
  "the relationship between {noun} and happiness",
  "how {noun} shapes our thinking",
  "the psychology behind {noun}",
  "the hidden complexity of {noun}",
  "the evolution of {noun}",
  "{noun} and its impact on {noun}"
];

// 😤 Frustration Templates (Low-Medium Radiance: 0.3-0.5)
const frustrationTemplates = [
  "I'm so tired of {noun}!",
  "Why do people always {verb}? It's frustrating!",
  "I can't stand how {noun} never changes!",
  "It's annoying when {noun} gets in the way of {noun}",
  "I'm sick of {noun} affecting everything!",
  "Why don't people understand that {noun} is important!",
  "It's really frustrating that {noun} keeps happening!",
  "I can't believe people still {verb}!",
  "So tired of {noun} being ignored!",
  "{noun} makes me so angry!"
];

// 🌑 Shadow Templates (Low Radiance: 0.0-0.3)
const shadowTemplates = [
  "They always {verb} and never care about us",
  "Those people are completely wrong about {noun}",
  "Everyone knows that {noun} is the problem",
  "They never listen. All of them {verb}",
  "It's obviously those people who cause {noun}",
  "{noun} is entirely because of them",
  "They're all to blame for {noun}",
  "Those people always ruin {noun}",
  "Everyone who disagrees about {noun} is wrong",
  "They never understand. All of them {verb}"
];

// Combine all templates with type labels
const allTemplates = [
  ...curiosityTemplates.map(t => ({ template: t, type: 'obsession', expectedLayer: 'curiosity' })),
  ...observationTemplates.map(t => ({ template: t, type: 'observation', expectedLayer: 'observation' })),
  ...neutralTemplates.map(t => ({ template: t, type: 'obsession', expectedLayer: 'neutral' })),
  ...frustrationTemplates.map(t => ({ template: t, type: 'obsession', expectedLayer: 'frustration' })),
  ...shadowTemplates.map(t => ({ template: t, type: 'obsession', expectedLayer: 'shadow' }))
];

const nouns = [
  "music", "sleep patterns", "creativity", "fear", "trust", "ambition",
  "curiosity", "conversation", "silence", "color", "rhythm", "attention",
  "imagination", "routines", "technology", "nature", "language", "art",
  "community", "solitude", "change", "tradition", "stories", "symbols",
  "time", "space", "movement", "stillness", "light", "darkness",
  "patterns", "chaos", "order", "beauty", "meaning", "purpose",
  "connection", "distance", "memory", "forgetting", "learning", "teaching",
  "listening", "speaking", "seeing", "feeling", "thinking", "doing",
  "beliefs", "doubts", "certainty", "mystery", "knowledge", "wisdom"
];

const verbs = [
  "change their minds", "make decisions", "form habits", "seek patterns",
  "avoid conflict", "create art", "tell stories", "ask questions",
  "share ideas", "hide emotions", "express joy", "seek validation",
  "build communities", "prefer solitude", "embrace change", "resist new ideas",
  "find meaning", "lose focus", "maintain hope", "experience wonder"
];

const adjectives = [
  "meaningful", "random", "intentional", "accidental", "universal", "personal",
  "temporary", "permanent", "simple", "complex", "natural", "constructed",
  "visible", "hidden", "conscious", "unconscious", "shared", "unique",
  "beneficial", "harmful", "necessary", "optional", "ancient", "modern"
];

const emotions = [
  "uncertain", "confident", "anxious", "calm", "excited", "tired",
  "curious", "satisfied", "restless", "peaceful", "hopeful", "doubtful",
  "inspired", "blocked", "open", "defensive", "vulnerable", "strong"
];

// Generate text from template
function generateFromTemplate(template) {
  return template
    .replace('{noun}', nouns[Math.floor(Math.random() * nouns.length)])
    .replace('{noun}', nouns[Math.floor(Math.random() * nouns.length)])
    .replace('{verb}', verbs[Math.floor(Math.random() * verbs.length)])
    .replace('{adjective}', adjectives[Math.floor(Math.random() * adjectives.length)])
    .replace('{emotion}', emotions[Math.floor(Math.random() * emotions.length)]);
}

// Sleep utility
const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function seedDatabase() {
  console.log('🌱 Starting to seed database with emotionally diverse nodes...\n');
  console.log('📊 Target Distribution:');
  console.log('   ✨ Curiosity: ~25%');
  console.log('   💡 Observation: ~20%');
  console.log('   ⚖️  Neutral: ~30%');
  console.log('   😤 Frustration: ~15%');
  console.log('   🌑 Shadow: ~10%\n');

  const createdNodes = [];
  let successCount = 0;
  let errorCount = 0;

  // Track actual distribution
  const layerCounts = {
    curiosity: 0,
    observation: 0,
    neutral: 0,
    frustration: 0,
    shadow: 0
  };

  // Create 1000 diverse nodes
  for (let i = 0; i < 1000; i++) {
    try {
      // Select template randomly from all templates
      const templateObj = allTemplates[Math.floor(Math.random() * allTemplates.length)];
      const text = generateFromTemplate(templateObj.template);

      const response = await fetch(`${API_URL}/api/node`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text, type: templateObj.type })
      });

      const data = await response.json();

      if (data.success) {
        createdNodes.push(data.node);
        successCount++;
        layerCounts[templateObj.expectedLayer]++;

        if ((i + 1) % 100 === 0) {
          console.log(`✓ Created ${i + 1} nodes...`);
        }
      }

      // Small delay to avoid overwhelming the server
      await sleep(10);

    } catch (error) {
      errorCount++;
      console.error(`✗ Error creating node ${i + 1}:`, error.message);
    }
  }

  console.log('\n📊 Base nodes created. Now adding observations and questions...\n');

  // Add observations and questions for random nodes
  const observationPrefixes = [
    "I notice that ",
    "It seems like ",
    "Interestingly, ",
    "What stands out is that "
  ];

  const questionPrefixes = [
    "I wonder if ",
    "What if ",
    "Could it be that ",
    "Is it possible that "
  ];

  // Create 200 observations
  for (let i = 0; i < 200; i++) {
    try {
      const randomNode = createdNodes[Math.floor(Math.random() * createdNodes.length)];
      const prefix = observationPrefixes[Math.floor(Math.random() * observationPrefixes.length)];
      const text = `${prefix}${randomNode.text} connects to deeper patterns`;

      const response = await fetch(`${API_URL}/api/node`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          type: 'observation',
          relatedToNodeId: randomNode.id
        })
      });

      const data = await response.json();

      if (data.success) {
        successCount++;
        if ((i + 1) % 50 === 0) {
          console.log(`✓ Created ${i + 1} observations...`);
        }
      }

      await sleep(50);

    } catch (error) {
      errorCount++;
    }
  }

  // Create 200 questions
  for (let i = 0; i < 200; i++) {
    try {
      const randomNode = createdNodes[Math.floor(Math.random() * createdNodes.length)];
      const prefix = questionPrefixes[Math.floor(Math.random() * questionPrefixes.length)];
      const text = `${prefix}${randomNode.text} is related to ${nouns[Math.floor(Math.random() * nouns.length)]}?`;

      const response = await fetch(`${API_URL}/api/node`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text,
          type: 'question',
          relatedToNodeId: randomNode.id
        })
      });

      const data = await response.json();

      if (data.success) {
        successCount++;
        if ((i + 1) % 50 === 0) {
          console.log(`✓ Created ${i + 1} questions...`);
        }
      }

      await sleep(50);

    } catch (error) {
      errorCount++;
    }
  }

  console.log('\n✅ Seeding complete!');
  console.log(`📈 Successfully created: ${successCount} nodes`);
  console.log(`❌ Rejected/Failed: ${errorCount} nodes\n`);

  console.log('📊 Template Distribution (expected layers):');
  console.log('='.repeat(50));
  console.log(`✨ Curiosity:    ${layerCounts.curiosity} nodes (${(layerCounts.curiosity / successCount * 100).toFixed(1)}%)`);
  console.log(`💡 Observation:  ${layerCounts.observation} nodes (${(layerCounts.observation / successCount * 100).toFixed(1)}%)`);
  console.log(`⚖️  Neutral:      ${layerCounts.neutral} nodes (${(layerCounts.neutral / successCount * 100).toFixed(1)}%)`);
  console.log(`😤 Frustration:  ${layerCounts.frustration} nodes (${(layerCounts.frustration / successCount * 100).toFixed(1)}%)`);
  console.log(`🌑 Shadow:       ${layerCounts.shadow} nodes (${(layerCounts.shadow / successCount * 100).toFixed(1)}%)`);
  console.log('='.repeat(50));
  console.log(`\n🌍 Your Union graph now has emotionally stratified data!\n`);
}

// Run the seed
seedDatabase().catch(console.error);
