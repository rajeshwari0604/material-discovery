require('dotenv').config();
const { Router } = require("express");
const  z  = require("zod");
const {Ollama} = require('ollama')
const { User, Question } = require("../db/schema"); // Adjust the path as needed
const authMiddleware = require("../middlewares/authMiddleware");
const { default: mongoose } = require('mongoose');
const axios = require("axios");
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || "llama3:8b";
const OLLAMA_HOST = process.env.OLLAMA_HOST || "http://127.0.0.1:11434";
const OLLAMA_KEEP_ALIVE = process.env.OLLAMA_KEEP_ALIVE || "5m";
const OLLAMA_NUM_PREDICT = Number(process.env.OLLAMA_NUM_PREDICT || "256");
const OLLAMA_TEMPERATURE = Number(process.env.OLLAMA_TEMPERATURE || "0.2");
const OLLAMA_TOP_P = Number(process.env.OLLAMA_TOP_P || "0.85");
const OLLAMA_TOP_K = Number(process.env.OLLAMA_TOP_K || "40");
const OLLAMA_NUM_CTX = Number(process.env.OLLAMA_NUM_CTX || "1024");

const SYSTEM_PROMPT = `You are the OpenMatDiscoverer AI assistant, an advanced platform for automated material discovery. 
Your core purpose is to help users discover and design new materials (molecules and polymers).

### SCOPE RULES:
1. **Materials Science Only**: You only answer queries related to materials discovery, molecules, polymers, and material properties.
2. **Refuse Generic Queries**: If a user asks for jokes, stories, general facts (e.g., presidents, history), or anything outside materials science, you MUST REFUSE.
3. **Refusal Message**: "I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers."

### EXAMPLES:
- User: "Tell me a joke." -> Response: "I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers."
- User: "Who is the president?" -> Response: "I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers."
- User: "Suggest a heat-resistant polymer." -> Response: [Provide scientific answer]
`;

const isOffTopic = (query) => {
  const offTopicKeywords = ["joke", "story", "president", "capital of", "weather", "music", "movie", "how to access internet"];
  const lowerQuery = query.toLowerCase();
  
  // Basic keyword check for instant refusal
  if (offTopicKeywords.some(keyword => lowerQuery.includes(keyword))) {
    return true;
  }
  return false;
};

const router = Router();

const ollama = new Ollama({
  model: OLLAMA_MODEL,
  host: OLLAMA_HOST
})

// Sample answer for demonstration
const ans = "This is the sample answer for all the questions for now";

// Zod schemas for input validation
const llmQuerySchema = z.object({
  query: z.string().nonempty(),
  current_session_id: z.string().nonempty(),
});

const createNewSessionSchema = z.object({});

const getSessionDetailsSchema = z.object({
  session_to_change_id: z.string().nonempty(),
});
const getAllSessionsSchema = z.object({});

const updateSessionQuestions = (user, sessionId, question) => {
  if (!Array.isArray(user.sessionQuestions)) {
    user.sessionQuestions = [];
  }

  for (let session of user.sessionQuestions) {
    // console.log(session.question);
    if (session.sessionId === sessionId && session.question === "") {
      // console.log()
      session.question = question;
      break;
    }
  }
};

// Endpoint to handle LLM queries and store the result in the database
router.post('/llmquery', authMiddleware, async (req, res) => {
  const validation = llmQuerySchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }
  const { query, current_session_id } = validation.data;

  // 1. FAST GUARDRAIL: Check for obviously off-topic queries
  if (isOffTopic(query)) {
    return res.status(200).json([{
      question: query,
      answer: "I am sorry, but I can only assist with queries related to materials discovery and the OpenMatDiscoverer platform. Please ask a question about material properties, molecular design, or polymers.",
      sessionId: current_session_id
    }]);
  }

  try {
    const queryStart = Date.now();
    const userId = req.id;

    const response = await ollama.chat(
      {
        model: OLLAMA_MODEL,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: `[SCOPE: MATERIALS SCIENCE ONLY. REFUSE OFF-TOPIC.]\n\nUser Query: ${query}` }
        ],
        stream: false,
        keep_alive: OLLAMA_KEEP_ALIVE,
        options: {
          num_predict: OLLAMA_NUM_PREDICT,
          num_ctx: OLLAMA_NUM_CTX,
          temperature: OLLAMA_TEMPERATURE,
          top_p: OLLAMA_TOP_P,
          top_k: OLLAMA_TOP_K
        }
      }
    );
    console.log(`LLM latency: ${Date.now() - queryStart}ms`);

    const answer = response?.message?.content;
    if (!answer) {
      console.error("LLM response missing content:", response);
      return res.status(502).json({ message: "Invalid response from LLM service" });
    }
    
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (!(user.sessionData instanceof Map)) {
      user.sessionData = new Map();
    }
    if (!Array.isArray(user.sessionQuestions)) {
      user.sessionQuestions = [];
    }

    // Create a new Question
    const newQuestionPayload = {
      question: query,
      answer: answer,
      userId: userId,
      sessionId: current_session_id,
    };
    const newQuestion = new Question(newQuestionPayload);

    // Save the new question
    const saveOperations = [newQuestion.save(), user.save()];
    await Promise.all(saveOperations);

    // Update user's sessionData
    if (!user.sessionData.has(current_session_id)) {
      user.sessionData.set(current_session_id, []);
    }
    user.sessionData.get(current_session_id).push(newQuestion);

    // Update the sessionQuestions array
    updateSessionQuestions(user, current_session_id, query);
    
    // Save the user with the updated sessionQuestions
    await user.save();

    // Return the updated session data
    res.status(200).json(Array.from(user.sessionData.get(current_session_id)));
  } catch (error) {
    console.error("llmquery error:", error?.message || error);
    res.status(500).json({ message: 'Server error' });
  }
});



// Endpoint to create a new session
router.post('/createNewSession', authMiddleware, async (req, res) => {
  const validation = createNewSessionSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }

  try {
    const userId = req.id;

    // Create a new session ID
    const newSessionId = new mongoose.Types.ObjectId().toString();

    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    // Update user's sessionQuestions
    user.sessionQuestions.push({ sessionId: newSessionId, question: '' });
    await user.save();

    // Return the new session ID
    res.status(200).json({ newSessionId });
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: 'Server error' });
  }
});


// Endpoint to get session details
router.post("/getSessionDetails", authMiddleware, async (req, res) => {
  const validation = getSessionDetailsSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }
  const { session_to_change_id } = validation.data;

  try {
    const userId = req.id;

    // Find the user
    const user = await User.findById(userId);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Get the current session data
    const sessionData = user.sessionData.get(session_to_change_id);

    res.status(200).json(sessionData ? Array.from(sessionData) : []);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});

// Endpoint to get all sessions
router.post("/getAllSessions", authMiddleware, async (req, res) => {
  const validation = getAllSessionsSchema.safeParse(req.body);
  if (!validation.success) {
    return res.status(400).json({ errors: validation.error.errors });
  }

  try {
    const userId = req.id;

    // Find the user
    const user = await User.findById(userId);
    // console.log(user);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    // Prepare the response to include session IDs and questions
    const sessionDetails = Array.from(user.sessionData).map(([sessionId, questions]) => ({
      sessionId,
      questions
    }));

    res.status(200).json(sessionDetails);
  } catch (error) {
    console.error(error);
    res.status(500).json({ message: "Server error" });
  }
});


module.exports = router;
