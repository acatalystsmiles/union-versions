const { calculateRadiance } = require('./server/algorithms/radiance');

// Test cases across the emotional spectrum
const testCases = [
  { text: "Why do we exist?", expected: "High (curiosity)" },
  { text: "I wonder what happens when we die?", expected: "High (curiosity + wonder)" },
  { text: "How does music affect our emotions?", expected: "High (question)" },
  { text: "I notice that people smile more when it's sunny", expected: "Medium-High (observation)" },
  { text: "It seems like technology changes how we connect", expected: "Medium (observation, neutral)" },
  { text: "the connection between sleep and creativity", expected: "Medium (neutral statement)" },
  { text: "Obviously, this is the only way to do it", expected: "Medium-Low (certainty)" },
  { text: "I'm so tired of people not listening!", expected: "Low (frustration)" },
  { text: "They always do this. They never care about us.", expected: "Very Low (accusation)" },
  { text: "Those people are the problem. All of them.", expected: "Very Low (accusation + absolutes)" },
];

console.log('🧪 Testing New Radiance Algorithm\n');
console.log('='.repeat(70));

testCases.forEach(({ text, expected }) => {
  const radiance = calculateRadiance(text);
  const percentage = (radiance * 100).toFixed(1);

  // Visual representation
  const barLength = Math.round(radiance * 50);
  const bar = '█'.repeat(barLength) + '░'.repeat(50 - barLength);

  // Color classification
  let layer;
  if (radiance >= 0.85) layer = '✨ Pure Curiosity';
  else if (radiance >= 0.7) layer = '💡 Observation';
  else if (radiance >= 0.5) layer = '⚖️  Neutral';
  else if (radiance >= 0.3) layer = '😤 Frustration';
  else layer = '🌑 Shadow';

  console.log(`\n"${text}"`);
  console.log(`Expected: ${expected}`);
  console.log(`Radiance: ${percentage}% ${bar}`);
  console.log(`Layer: ${layer}`);
});

console.log('\n' + '='.repeat(70));
console.log('\n📊 Distribution Summary:');

const scores = testCases.map(t => calculateRadiance(t.text));
const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
const min = Math.min(...scores);
const max = Math.max(...scores);

console.log(`Average: ${(avg * 100).toFixed(1)}%`);
console.log(`Range: ${(min * 100).toFixed(1)}% - ${(max * 100).toFixed(1)}%`);
console.log(`\nThis should show good spread across emotional layers! ✅\n`);
