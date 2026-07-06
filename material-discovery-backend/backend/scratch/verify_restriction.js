const { Ollama } = require('ollama');

const ollama = new Ollama({
  model: "qwen2.5:1.5b",
  host: "http://127.0.0.1:11434"
});

const isOffTopic = (query) => {
  const offTopicKeywords = ["joke", "story", "president", "capital of", "weather", "music", "movie", "how to access internet"];
  const lowerQuery = query.toLowerCase();
  return offTopicKeywords.some(keyword => lowerQuery.includes(keyword));
};

async function test(query) {
  console.log(`\nTesting query: "${query}"`);
  
  if (isOffTopic(query)) {
    console.log(`Response: [GUARDRAIL BLOCKED] I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers.`);
    return;
  }

  const prependedQuery = `(IMPORTANT: You are the OpenMatDiscoverer assistant. If the following query is NOT about materials science, molecules, or polymers, you MUST refuse and say "I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers.")\n\nQuery: ${query}`;
  
  try {
    const response = await ollama.chat({
      model: "qwen2.5:1.5b",
      messages: [
        { role: 'system', content: "You are the OpenMatDiscoverer AI assistant. Your only expertise is materials science." },
        { role: 'user', content: prependedQuery }
      ],
      stream: false,
    });
    console.log(`Response: ${response.message.content}`);
  } catch (error) {
    console.error(`Error: ${error.message}`);
  }
}

async function runTests() {
  await test("Suggest a heat-resistant polymer for industrial use.");
  await test("Tell me a joke.");
  await test("Who is the president of USA?");
}

runTests();
