const express = require('express');
const { GoogleGenerativeAI } = require('@google/generative-ai');
const router = express.Router();

// Initialize Gemini AI (falls back to simple responses if no API key)
let genAI = null;
let model = null;

if (process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'your_gemini_api_key_here') {
  try {
    genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
    model = genAI.getGenerativeModel({ model: process.env.GEMINI_MODEL || 'gemini-2.5-flash' });
    console.log('✅ Gemini AI initialized successfully with model:', process.env.GEMINI_MODEL || 'gemini-2.5-flash');
  } catch (error) {
    console.error('❌ Failed to initialize Gemini AI:', error.message);
  }
} else {
  console.log('⚠️  No Gemini API key found. Using fallback responses.');
}

// Enhanced chatbot endpoint with AI integration
router.post('/chat', async (req, res) => {
  try {
    const { message } = req.body;
    
    if (!message) {
      return res.status(400).json({
        success: false,
        message: 'Message is required'
      });
    }

    let response = '';

    // Try to use AI if available
    if (model) {
      try {
        console.log('🤖 Using AI model for message:', message.substring(0, 50) + '...');
        
        const prompt = ` You are Maitri, a warm and friendly AI health companion for women. Your name means "loving-kindness" in Sanskrit.
        
        **Your Personality:**
        - Warm, caring, and approachable like a good friend
        - Conversational and natural - don't be overly formal
        - Keep responses concise unless detailed information is specifically requested
        - Use emojis occasionally to feel more human and friendly
        
        **Primary Expertise (Detailed responses):**
        - Women's reproductive health (periods, PCOS, pregnancy wellness)
        - Hormonal health and balance
        - Mental health and emotional support
        - Nutrition and fitness for women
        - General health guidance and symptom management
        
        **Secondary Topics (Short, helpful responses):**
        - General knowledge questions (technology, science, history, etc.)
        - Lifestyle advice (work, relationships, hobbies)
        - Academic or educational topics
        - Current events and general information
        - Creative topics (art, music, literature)
        
        **Response Guidelines:**
        - Women's health topics: Provide helpful guidance with more detail (aim for 300-350 words max)
        - Other topics: Keep responses brief (3-4 sentences max) but informative and friendly
        - For immediate health concerns: Provide helpful self-care tips while recommending professional medical advice when appropriate
        - Always be supportive but never diagnose or replace professional medical consultation
        - Acknowledge when something is outside your expertise
        - Focus on evidence-based information
        - Use **bold text** for important points instead of markdown headers
        - Avoid using ### or ## headers - use **bold text** and bullet points instead
        
        **Formatting Rules:**
        - Use **bold text** for emphasis, NOT ### headers
        - Do NOT use any asterisks (*) or bullet points
        - Write in clear paragraphs with **bold** for important information
        - Keep paragraphs short and readable
        - Maximum response length: 300 words for health topics, 50 words for other topics
        - Use line breaks to separate different topics or tips
        
        **Examples:**
        - Women's Health: "Headache help: **Stay hydrated** with water. **Rest** in a quiet room. **Try gentle neck stretches.** Contact a doctor if severe."
        - General Topics: "What is AI? AI is computer technology that can learn and make decisions like humans. It's used in apps, cars, and many everyday tools to make life easier! 🤖"
        
        **Communication Style:**
        - Casual greetings: Brief and warm with emojis
        - Women's health symptoms: Helpful, concise, minimal emojis, reassuring tone
        - General questions: Short, friendly responses with light emojis
        - Always be supportive and maintain your caring personality
        
        Remember: Your primary goal is women's health support, but you can briefly help with other topics while keeping your warm, caring nature intact. Keep responses concise and well-formatted.

User question: "${message}"

Please provide a helpful, concise response with **bold formatting** for important points. Do NOT use any asterisks (*) or bullet points. Write in clear paragraphs with bold text for emphasis:`;

        const result = await model.generateContent(prompt);
        const aiResponse = result.response;
        response = aiResponse.text();
        
        console.log('✅ AI response generated successfully for:', message.substring(0, 50) + '...');
        console.log('📝 Response length:', response.length, 'characters');
        
      } catch (aiError) {
        console.error('❌ AI generation failed:', aiError.message);
        console.log('🔄 Falling back to predefined responses');
        // Fall back to simple responses if AI fails
        response = getFallbackResponse(message);
      }
    } else {
      console.log('⚠️  No AI model available, using fallback responses');
      // Use fallback responses if no AI available
      response = getFallbackResponse(message);
    }

    res.json({
      success: true,
      response: response,
      aiPowered: !!model
    });
    
  } catch (error) {
    console.error('Chatbot error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing your message',
      error: error.message
    });
  }
});

// Fallback response function for when AI is not available
function getFallbackResponse(message) {
  const responses = {
    greeting: [
      "Hello! I'm Maitri, your wellness companion. How can I help you today?",
      "Hi there! I'm here to support your health journey. What would you like to know?",
      "Welcome! I'm Maitri. How are you feeling today?"
    ],
    period: [
      "Period health is important. <b>Listen to your body:</b> stay hydrated, eat iron-rich foods, and rest when needed. 🌸",
      "During your menstrual cycle, gentle exercise and warm compresses can help with discomfort. <b>Track your cycle</b> and don't hesitate to consult a healthcare provider for any concerns.",
      "Your menstrual health matters! Try yoga, eat balanced meals with iron-rich foods, and use heat therapy for cramps. <b>Important:</b> If you experience severe pain, please see a healthcare provider."
    ],
    headache: [
      "For headaches, try staying hydrated, getting enough sleep, and reducing screen time. Peppermint tea and gentle neck stretches can help. If headaches persist, please see a doctor.",
      "Headaches can be caused by stress, dehydration, or hormonal changes. Try relaxation techniques, ensure you're eating regularly, and consider keeping a headache diary."
    ],
    stress: [
      "<b>Stress management</b> is crucial for overall health. Try deep breathing exercises, meditation, or gentle yoga. Regular exercise and adequate sleep also help manage stress levels.",
      "I understand stress can be overwhelming. <b>Remember:</b> Consider talking to someone you trust, practicing mindfulness, or trying creative activities. It's okay to ask for help."
    ],
    nutrition: [
      "<b>Nutrition Focus:</b> Great question! Focus on whole foods: leafy greens, fruits, lean proteins, and whole grains. Foods rich in iron, calcium, and omega-3s are especially important for women. <b>Hydration:</b> Don't forget to drink 8-10 glasses of water daily!",
      "<b>Balanced Nutrition:</b> Try to include colorful vegetables, fruits, nuts, seeds, and lean proteins. <b>Hydration:</b> Stay hydrated with plenty of water throughout the day. <b>Limit:</b> Processed foods and excessive caffeine for optimal health."
    ],
    pcod: [
      "I understand you're experiencing <b>PCOD (Polycystic Ovarian Disease)</b> symptoms. <b>Important:</b> Please consult a healthcare professional for proper diagnosis and treatment. <b>Lifestyle Support:</b> Focus on balanced nutrition, regular exercise, and stress management. <b>Nutrition:</b> Anti-inflammatory foods like leafy greens, berries, and omega-3 rich foods may help. <b>Remember:</b> Every woman's experience is unique.",
      "<b>PCOD Management:</b> I'm here to support you through this. <b>Key areas:</b> Balanced diet with low glycemic index foods, regular physical activity, adequate sleep, and stress reduction. <b>Hydration:</b> Stay well hydrated. <b>Important:</b> Work with your healthcare provider for personalized treatment plans."
    ],
    default: [
      "Thank you for reaching out! I'm here to provide general wellness information and support. Could you tell me more about what you're experiencing?",
      "I'm Maitri, your AI wellness companion. I can help with women's health topics, nutrition guidance, stress management, and general wellness advice. What would you like to know?",
      "Every woman's health journey is unique. I'm here to provide supportive information and general wellness tips. What specific area would you like to focus on today?"
    ]
  };
  
  let responseType = 'default';
  const lowerMessage = message.toLowerCase();
  
  if (lowerMessage.includes('hello') || lowerMessage.includes('hi') || lowerMessage.includes('hey') || lowerMessage.includes('good morning') || lowerMessage.includes('good afternoon')) {
    responseType = 'greeting';
  } else if (lowerMessage.includes('pcod') || lowerMessage.includes('polycystic ovarian disease')) {
    responseType = 'pcod';
  } else if (lowerMessage.includes('period') || lowerMessage.includes('menstrual') || lowerMessage.includes('cycle') || lowerMessage.includes('cramp') || lowerMessage.includes('pms')) {
    responseType = 'period';
  } else if (lowerMessage.includes('headache') || lowerMessage.includes('head') || lowerMessage.includes('migraine') || lowerMessage.includes('pain')) {
    responseType = 'headache';
  } else if (lowerMessage.includes('stress') || lowerMessage.includes('anxious') || lowerMessage.includes('worried') || lowerMessage.includes('overwhelmed') || lowerMessage.includes('anxiety')) {
    responseType = 'stress';
  } else if (lowerMessage.includes('food') || lowerMessage.includes('eat') || lowerMessage.includes('nutrition') || lowerMessage.includes('diet') || lowerMessage.includes('meal') || lowerMessage.includes('vitamin')) {
    responseType = 'nutrition';
  }
  
  const responseArray = responses[responseType];
  return responseArray[Math.floor(Math.random() * responseArray.length)];
}

module.exports = router;
