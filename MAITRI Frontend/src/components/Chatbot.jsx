import { useState, useEffect, useRef } from 'react'
import { useUser } from '../context/UserContext'
import { useError } from '../context/ErrorContext'

const Chatbot = () => {
  const { user } = useUser()
  const { showError } = useError()
  const [messages, setMessages] = useState([
    {
      id: 1,
      text: "Hi there! I'm Maitri, your personal wellness companion. 🌸\n\nI'm here to help you with:\n• Health and wellness advice\n• Symptom guidance\n• Nutrition recommendations\n• Mental health support\n\nHow can I assist you today?",
      sender: 'bot',
      timestamp: new Date()
    }
  ])
  const [inputMessage, setInputMessage] = useState('')
  const [isTyping, setIsTyping] = useState(false)
  const messagesEndRef = useRef(null)

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  useEffect(() => {
    // Only scroll to bottom when new messages are added, not on initial load
    if (messages.length > 1) {
      scrollToBottom()
    }
  }, [messages])

  // Function to process text with bold formatting
  const formatText = (text) => {
    // First, convert markdown-style bold (**text**) to HTML tags
    let processedText = text.replace(/\*\*(.*?)\*\*/g, '<b>$1</b>');
    
    // Then process HTML-style bold tags
    const parts = processedText.split(/(<b>.*?<\/b>)/g);
    return parts.map((part, index) => {
      if (part.startsWith('<b>') && part.endsWith('</b>')) {
        const boldText = part.slice(3, -4); // Remove <b> and </b>
        return <strong key={index}>{boldText}</strong>;
      }
      return part;
    });
  };

  const generateAIResponse = (userMessage) => {
    const responses = {
      'period': [
        "During your menstrual cycle, your body goes through significant hormonal changes that can affect your energy, mood, and physical comfort. Here's comprehensive guidance:\n\n🩸 <b>Nutrition</b>: Focus on iron-rich foods like spinach, lentils, lean red meat, and fortified cereals to replenish what you lose. Include calcium from dairy or plant-based alternatives, and magnesium from nuts and seeds to help with cramps.\n\n💧 <b>Hydration</b>: Drink 8-10 glasses of water daily. This helps reduce bloating and can ease headaches. Herbal teas like chamomile or ginger can provide additional comfort.\n\n🧘‍♀️ <b>Pain Management</b>: Heat therapy (heating pad, warm bath) increases blood flow and relaxes muscles. Gentle yoga, walking, or stretching can release endorphins. Over-the-counter anti-inflammatories can help if needed.\n\n📱 <b>Tracking</b>: Monitor your cycle to understand patterns and prepare better. Note symptoms, flow, and how you feel to discuss with healthcare providers if needed.",
        
        "Menstrual health is an important aspect of overall wellness, and understanding your cycle empowers you to take better care of yourself:\n\n⏰ <b>Cycle Phases</b>: Your 28-day cycle (can range 21-35 days) includes menstruation, follicular phase, ovulation, and luteal phase. Each affects your energy and mood differently.\n\n🚨 <b>When to Seek Help</b>: Severe pain that interferes with daily activities, periods lasting >7 days, bleeding between periods, or sudden changes in your cycle pattern warrant medical attention.\n\n🌱 <b>Natural Relief</b>: Try yoga poses like child's pose or cat-cow stretch. Essential oils like lavender can help with relaxation. Dark chocolate (in moderation) can boost mood due to endorphins.\n\n💪 <b>Exercise</b>: Light to moderate exercise actually helps with cramps by improving circulation. Swimming, walking, or gentle cycling are excellent options. Listen to your body and rest when needed.\n\n🛡️ <b>Hygiene</b>: Change pads/tampons every 4-6 hours, wash hands before and after, and choose breathable cotton underwear to prevent infections.",
        
        "Your period is a natural process that reflects your reproductive health. Here's how to make it more manageable:\n\n🍎 <b>Foods to Embrace</b>: Complex carbohydrates (quinoa, oats) stabilize blood sugar and mood. Omega-3 rich foods (salmon, walnuts, flaxseeds) reduce inflammation. Avoid excessive caffeine, sugar, and processed foods that can worsen symptoms.\n\n😴 <b>Sleep & Rest</b>: Aim for 7-9 hours of quality sleep. Your body works harder during menstruation, so adequate rest is crucial. Create a relaxing bedtime routine and keep your room cool.\n\n🧠 <b>Emotional Support</b>: Hormonal fluctuations can affect mood. Practice stress-reduction techniques, talk to supportive friends/family, and remember that feeling different during your period is completely normal.\n\n🌡️ <b>Temperature Therapy</b>: Alternate between warm and cold therapy. Warm baths relax muscles, while cold packs can reduce inflammation. Find what works best for your body.\n\n💊 <b>Supplements</b>: Consider magnesium, vitamin B6, or omega-3 supplements (consult your doctor first). These may help with mood and cramping when used regularly."
      ],
      
      'headache': [
        "Headaches can significantly impact your daily life, and as a woman, you may experience them more frequently due to hormonal fluctuations. Here's a comprehensive approach to relief:\n\n🧠 <b>Immediate Relief Strategies</b>:\n• <b>Hydration</b>: Dehydration is a common trigger. Drink 16-20oz of water immediately, then continue sipping throughout the day\n• <b>Environment</b>: Rest in a dark, quiet, cool room. Bright lights and noise can worsen headaches\n• <b>Cold/Heat Therapy</b>: Try a cold compress on your forehead or warm compress on neck/shoulders for 15-20 minutes\n• <b>Gentle Massage</b>: Use circular motions on temples, neck, and scalp to improve circulation\n\n💊 <b>Natural Remedies</b>: Peppermint or lavender essential oils (diluted) on temples can provide relief. Ginger tea helps with nausea-associated headaches.\n\n⚠️ <b>When to See a Doctor</b>: Sudden severe headaches, headaches with fever, vision changes, or patterns that worsen over time need medical evaluation.",
        
        "Understanding your headaches better can help prevent them and manage them more effectively:\n\n📝 <b>Keep a Headache Diary</b>: Track triggers like:\n• Food (chocolate, aged cheese, alcohol, caffeine withdrawal)\n• Hormonal changes (before/during periods, ovulation)\n• Sleep patterns (too little/too much sleep)\n• Stress levels and emotional state\n• Weather changes and screen time\n\n🍽️ <b>Dietary Considerations</b>: Eat regular, balanced meals to maintain stable blood sugar. Skip meals can trigger headaches. Stay hydrated but avoid excessive caffeine which can cause rebound headaches.\n\n💤 <b>Sleep Hygiene</b>: Maintain consistent sleep schedule, even on weekends. Poor sleep quality or changes in sleep patterns are major headache triggers.\n\n🧘‍♀️ <b>Stress Management</b>: Practice deep breathing, progressive muscle relaxation, or meditation. Chronic stress is a significant headache contributor.\n\n💻 <b>Screen Time</b>: Follow the 20-20-20 rule: every 20 minutes, look at something 20 feet away for 20 seconds. Adjust screen brightness and use blue light filters.",
        
        "Headaches in women often have unique patterns and triggers that we can address holistically:\n\n🌸 <b>Hormonal Headaches</b>: Many women experience headaches related to menstrual cycles, pregnancy, or menopause. Track your cycle to identify patterns. Birth control changes can also trigger headaches.\n\n🏃‍♀️ <b>Exercise as Medicine</b>: Regular cardiovascular exercise (30 minutes, 3-4 times weekly) can reduce headache frequency and intensity. Start slowly if you're not active and avoid sudden intense workouts.\n\n🥗 <b>Nutrition Therapy</b>: Magnesium deficiency is linked to headaches - include nuts, seeds, leafy greens. Riboflavin (B2) found in eggs, dairy, and leafy greens may help prevent migraines. Avoid skipping meals.\n\n🌿 <b>Herbal Support</b>: Feverfew and butterbur have shown promise for headache prevention (consult healthcare provider first). Chamomile tea can help with tension headaches.\n\n🔄 <b>Posture & Ergonomics</b>: Poor posture, especially during desk work, contributes to tension headaches. Ensure your workspace is ergonomically correct and take frequent breaks to stretch."
      ],
      
      'food': [
        "Nutrition is foundational to women's health, and your dietary needs change throughout your life stages. Here's comprehensive guidance for optimal wellness:\n\n🌈 <b>Essential Nutrients for Women</b>:\n• <b>Iron</b>: Women need 18mg daily (ages 19-50) due to menstrual losses. Include lean red meat, poultry, fish, beans, spinach, and fortified cereals. Pair with vitamin C foods for better absorption\n• <b>Calcium</b>: 1000mg daily for bone health. Sources include dairy, fortified plant milks, leafy greens, sardines, and almonds\n• <b>Folate</b>: Critical for reproductive health - 400mcg daily. Find in leafy greens, legumes, fortified grains, and citrus fruits\n• <b>Omega-3s</b>: Support heart and brain health. Include fatty fish twice weekly, walnuts, flaxseeds, and chia seeds\n\n🍎 <b>Daily Meal Structure</b>: Aim for balanced meals with protein, complex carbs, healthy fats, and plenty of vegetables. Eat every 3-4 hours to maintain stable energy and blood sugar.\n\n💧 <b>Hydration</b>: 8-10 cups daily, more if active. Water supports metabolism, skin health, and helps prevent UTIs.",
        
        "Creating a sustainable, nourishing relationship with food is key to long-term health and energy:\n\n🥘 <b>Meal Planning Strategies</b>:\n• <b>Prep in batches</b>: Cook grains, proteins, and chopped vegetables in advance\n• <b>Balance your plate</b>: Fill half with vegetables, quarter with lean protein, quarter with whole grains\n• <b>Include healthy fats</b>: Avocados, nuts, seeds, olive oil support hormone production and nutrient absorption\n• <b>Mindful eating</b>: Eat without distractions, chew thoroughly, and listen to hunger/fullness cues\n\n🌱 <b>Foods for Specific Concerns</b>:\n• <b>Energy</b>: Complex carbs like quinoa, oats, sweet potatoes provide sustained energy\n• <b>Mood</b>: Dark chocolate, fatty fish, and fermented foods support mental health\n• <b>Skin</b>: Colorful fruits/vegetables provide antioxidants, healthy fats maintain skin barrier\n• <b>Digestive Health</b>: Fiber from fruits, vegetables, whole grains plus probiotic foods like yogurt and kefir\n\n⚖️ <b>Portion Awareness</b>: Use your hand as a guide - palm-sized protein, fist-sized vegetables, cupped hand of carbs, thumb-sized healthy fats.",
        
        "Understanding how different foods affect your body can help you make informed choices for optimal health:\n\n🔄 <b>Eating for Your Cycle</b>: Your nutritional needs fluctuate with your menstrual cycle:\n• <b>Menstrual Phase</b>: Focus on iron-rich foods, anti-inflammatory options like berries and leafy greens\n• <b>Follicular Phase</b>: Support estrogen production with healthy fats and B-vitamins\n• <b>Ovulation</b>: Include antioxidant-rich foods for egg quality\n• <b>Luteal Phase</b>: Complex carbs and magnesium-rich foods help with PMS symptoms\n\n🏃‍♀️ <b>Fueling Active Lifestyles</b>: If you exercise regularly, ensure adequate protein (0.8-1.2g per kg body weight), eat carbs before workouts for energy, and include protein post-workout for recovery.\n\n🛍️ <b>Smart Shopping Tips</b>: Shop the perimeter of the store first (fresh foods), read nutrition labels, choose whole foods over processed when possible, and don't shop hungry.\n\n🍳 <b>Cooking Methods</b>: Steaming, grilling, baking, and sautéing preserve nutrients better than deep frying. Use herbs and spices liberally for flavor and additional health benefits."
      ],
      
      'stress': [
        "Stress management is crucial for women's overall health, as chronic stress can affect hormones, immunity, and mental well-being. Here's a comprehensive approach:\n\n🧠 <b>Understanding Stress Response</b>: Your body releases cortisol and adrenaline during stress. While helpful short-term, chronic elevation affects sleep, digestion, immunity, and reproductive health.\n\n🌬️ <b>Immediate Stress Relief Techniques</b>:\n• <b>4-7-8 Breathing</b>: Inhale for 4, hold for 7, exhale for 8. Repeat 4 times to activate relaxation response\n• <b>Progressive Muscle Relaxation</b>: Tense and release each muscle group from toes to head\n• <b>Grounding Technique</b>: Name 5 things you see, 4 you can touch, 3 you hear, 2 you smell, 1 you taste\n\n💪 <b>Long-term Stress Management</b>:\n• <b>Regular Exercise</b>: 30 minutes daily reduces cortisol and increases endorphins\n• <b>Sleep Hygiene</b>: 7-9 hours nightly; create calming bedtime routine\n• <b>Mindfulness Practice</b>: Even 10 minutes daily meditation shows benefits\n• <b>Social Support</b>: Connect with friends, family, or support groups regularly",
        
        "Managing stress effectively requires understanding your unique triggers and developing personalized coping strategies:\n\n📝 <b>Stress Awareness</b>:\n• <b>Identify Triggers</b>: Work deadlines, relationship conflicts, financial concerns, health worries, or perfectionism\n• <b>Physical Symptoms</b>: Headaches, muscle tension, digestive issues, sleep problems, or changes in appetite\n• <b>Emotional Signs</b>: Irritability, anxiety, feeling overwhelmed, mood swings, or difficulty concentrating\n• <b>Behavioral Changes</b>: Increased caffeine/alcohol use, social withdrawal, or procrastination\n\n🎯 <b>Targeted Interventions</b>:\n• <b>Time Management</b>: Use prioritization techniques, break large tasks into smaller steps, and learn to say no to non-essential commitments\n• <b>Cognitive Strategies</b>: Challenge negative thought patterns, practice gratitude, and reframe stressful situations\n• <b>Physical Release</b>: Yoga, dancing, gardening, or other activities that engage your body and mind\n\n🌿 <b>Natural Stress Reducers</b>: Spend time in nature, listen to calming music, practice aromatherapy with lavender or chamomile, or engage in creative activities like drawing or crafting.",
        
        "Stress affects women uniquely due to hormonal fluctuations and societal pressures. Here's how to build resilience:\n\n⚖️ <b>Work-Life Balance</b>: Set boundaries between work and personal time, take regular breaks during the day, and use vacation time for actual rest and rejuvenation.\n\n👩‍👩‍👧‍👧 <b>Managing Multiple Roles</b>: Many women juggle career, family, and personal responsibilities. Practice self-compassion, delegate when possible, and remember that asking for help is a strength, not weakness.\n\n🧘‍♀️ <b>Mind-Body Practices</b>:\n• <b>Yoga</b>: Combines physical movement, breathing, and mindfulness\n• <b>Tai Chi</b>: Gentle movements that promote calm focus\n• <b>Meditation</b>: Start with 5 minutes daily using apps like Headspace or Calm\n• <b>Journaling</b>: Write about thoughts and feelings to process stress\n\n🍎 <b>Stress-Fighting Nutrition</b>: Limit caffeine and sugar which can worsen anxiety. Include magnesium-rich foods (nuts, seeds, dark chocolate), B-vitamins (whole grains, leafy greens), and omega-3s (fish, walnuts) that support stress recovery.\n\n💔 <b>When to Seek Help</b>: If stress feels unmanageable, affects your ability to function, or you're experiencing symptoms of anxiety or depression, reach out to a mental health professional. Therapy can provide valuable tools for stress management."
      ],
      
      'default': [
        "Thank you for reaching out to me! As Maitri, your AI wellness companion, I'm designed to provide supportive, evidence-based information to help you on your health journey.\n\n🌟 <b>What I Can Help With</b>:\n• <b>Women's Health Topics</b>: Menstrual health, reproductive wellness, hormonal concerns\n• <b>Nutrition Guidance</b>: Meal planning, dietary needs, healthy eating strategies\n• <b>Lifestyle Wellness</b>: Sleep hygiene, stress management, exercise recommendations\n• <b>Symptom Information</b>: General guidance on common health concerns\n• <b>Preventive Care</b>: Information about screenings, self-care practices\n\n💡 <b>How I Work</b>: I provide general health information based on current wellness practices. I can help you understand symptoms, suggest lifestyle modifications, and guide you on when to seek professional care.\n\n⚠️ <b>Important Note</b>: While I strive to provide helpful information, I'm not a replacement for professional medical advice. For serious concerns, persistent symptoms, or specific medical conditions, please consult with a healthcare provider.\n\nWhat specific area of your health and wellness would you like to explore today?",
        
        "I'm here to support your wellness journey with personalized, compassionate guidance! Every woman's health experience is unique, and I'm designed to meet you where you are.\n\n🎯 <b>My Approach</b>:\n• <b>Holistic Wellness</b>: I consider how nutrition, exercise, sleep, stress, and emotional health interconnect\n• <b>Evidence-Based</b>: My recommendations are grounded in current health research and best practices\n• <b>Personalized</b>: I aim to provide relevant information based on your specific questions and concerns\n• <b>Empowering</b>: My goal is to help you make informed decisions about your health\n\n📚 <b>Topics I Cover</b>:\n• <b>Reproductive Health</b>: Menstrual cycles, fertility, pregnancy preparation, menopause\n• <b>Mental Wellness</b>: Stress management, mood support, work-life balance\n• <b>Physical Health</b>: Exercise, nutrition, sleep, common symptoms and concerns\n• <b>Preventive Care</b>: Health screenings, self-examinations, lifestyle modifications\n\n🤝 <b>Partnership in Health</b>: Think of me as a knowledgeable friend who can provide reliable health information, suggest resources, and help you prepare questions for healthcare appointments.\n\nI'm curious - what aspects of your health and wellness are you most interested in discussing or improving?",
        
        "Welcome! I'm delighted you've chosen me as your wellness companion. My purpose is to provide you with reliable, comprehensive health information tailored specifically for women.\n\n🌸 <b>Understanding Women's Unique Health Needs</b>: Women face distinct health challenges throughout different life stages - from adolescence through reproductive years to menopause and beyond. Hormonal fluctuations, pregnancy considerations, and societal pressures all impact our health differently than men's.\n\n💪 <b>Empowering Your Health Decisions</b>: My role is to help you:\n• <b>Understand Your Body</b>: Learn about normal vs. concerning symptoms\n• <b>Make Informed Choices</b>: Get reliable information to discuss with healthcare providers\n• <b>Develop Healthy Habits</b>: Create sustainable lifestyle practices\n• <b>Navigate Health Concerns</b>: Know when to seek professional help\n• <b>Optimize Wellness</b>: Enhance your physical, mental, and emotional health\n\n🔍 <b>Getting the Most from Our Conversation</b>: Feel free to ask specific questions, describe symptoms you're experiencing, or request guidance on health topics. The more details you share, the more tailored my responses can be.\n\n🤗 <b>Safe Space</b>: This is a judgment-free zone where you can discuss any health concern, no matter how personal or seemingly minor.\n\nWhat would you like to focus on today? Whether it's a specific symptom, general wellness question, or lifestyle concern, I'm here to help!"
      ]
    }

    const lowerMessage = userMessage.toLowerCase()
    let category = 'default'
    
    if (lowerMessage.includes('period') || lowerMessage.includes('menstrual') || lowerMessage.includes('cycle') || lowerMessage.includes('cramp') || lowerMessage.includes('pms')) {
      category = 'period'
    } else if (lowerMessage.includes('headache') || lowerMessage.includes('head') || lowerMessage.includes('migraine') || lowerMessage.includes('pain')) {
      category = 'headache'
    } else if (lowerMessage.includes('food') || lowerMessage.includes('eat') || lowerMessage.includes('nutrition') || lowerMessage.includes('diet') || lowerMessage.includes('meal') || lowerMessage.includes('hungry')) {
      category = 'food'
    } else if (lowerMessage.includes('stress') || lowerMessage.includes('anxious') || lowerMessage.includes('worried') || lowerMessage.includes('overwhelmed') || lowerMessage.includes('anxiety') || lowerMessage.includes('pressure')) {
      category = 'stress'
    }

    const categoryResponses = responses[category]
    return categoryResponses[Math.floor(Math.random() * categoryResponses.length)]
  }

  const sendMessage = async () => {
    if (inputMessage.trim() === '') return

    // Check if user is logged in
    if (!user) {
      showError('Please log in to chat with Maitri AI', 'warning');
      return;
    }

    const userMessage = {
      id: messages.length + 1,
      text: inputMessage,
      sender: 'user',
      timestamp: new Date()
    }

    setMessages(prev => [...prev, userMessage])
    const currentInput = inputMessage
    setInputMessage('')
    setIsTyping(true)

    try {
      // Call the backend API
      const response = await fetch('http://localhost:8080/api/chatbot/chat', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ message: currentInput }),
      })

      const data = await response.json()
      
      if (data.success) {
        const botResponse = {
          id: messages.length + 2,
          text: data.response,
          sender: 'bot',
          timestamp: new Date(),
          aiPowered: data.aiPowered
        }
        setMessages(prev => [...prev, botResponse])
      } else {
        // Fallback response if API fails
        const errorResponse = {
          id: messages.length + 2,
          text: "I'm sorry, I'm having trouble processing your message right now. Please try again in a moment.",
          sender: 'bot',
          timestamp: new Date()
        }
        setMessages(prev => [...prev, errorResponse])
      }
    } catch (error) {
      console.error('Error calling chatbot API:', error)
      // Fallback to local response if API is unavailable
      const fallbackResponse = {
        id: messages.length + 2,
        text: generateAIResponse(currentInput),
        sender: 'bot',
        timestamp: new Date()
      }
      setMessages(prev => [...prev, fallbackResponse])
    } finally {
      setIsTyping(false)
    }
  }

  const sendQuickMessage = (message) => {
    setInputMessage(message)
    setTimeout(() => sendMessage(), 100)
  }

  const clearChat = () => {
    if (window.confirm('Are you sure you want to clear the chat? This action cannot be undone.')) {
      setMessages([{
        id: 1,
        text: "Hi there! I'm Maitri, your personal wellness companion. 🌸\n\nHow can I assist you today?",
        sender: 'bot',
        timestamp: new Date()
      }])
    }
  }

  const handleKeyPress = (e) => {
    if (e.key === 'Enter') {
      sendMessage()
    }
  }

  return (
    <div className="chat-container" style={{width: '100vw', margin: 0, padding: 0}}>
      <div className="row h-100" style={{margin: 0}}>
        {/* Chat Sidebar */}
        <div className="col-md-3 chat-sidebar" style={{backgroundColor: '#ffc0cb', padding: '20px', margin: 0}}>
          <div className="sidebar-header">
            <div className="ai-avatar">
              <i className="fas fa-robot fa-2x text-pink"></i>
            </div>
            <h5>Maitri</h5>
            <p className="text-muted">Your AI Wellness Companion</p>
          </div>
          
          <div className="quick-actions">
            <h6>Quick Actions</h6>
            <div className="action-buttons">
              <button 
                className="btn btn-outline-primary btn-sm mb-2 w-100" 
                onClick={() => sendQuickMessage('Tell me about period health')}
              >
                <i className="fas fa-calendar-alt me-2"></i>Period Health
              </button>
              <button 
                className="btn btn-outline-primary btn-sm mb-2 w-100" 
                onClick={() => sendQuickMessage('I have a headache, what should I do?')}
              >
                <i className="fas fa-head-side-virus me-2"></i>Headache Relief
              </button>
              <button 
                className="btn btn-outline-primary btn-sm mb-2 w-100" 
                onClick={() => sendQuickMessage('Suggest some healthy foods')}
              >
                <i className="fas fa-apple-alt me-2"></i>Nutrition Tips
              </button>
              <button 
                className="btn btn-outline-primary btn-sm mb-2 w-100" 
                onClick={() => sendQuickMessage('I feel stressed, help me')}
              >
                <i className="fas fa-leaf me-2"></i>Stress Management
              </button>
            </div>
          </div>
        </div>

        {/* Chat Main Area */}
        <div className="col-md-9 chat-main" style={{padding: 0, margin: 0}}>
          <div className="chat-header d-flex justify-content-between align-items-center">
            <div className="d-flex align-items-center">
              <div className="status-indicator online"></div>
              <h5 className="mb-0 ms-2">Chat with Maitri</h5>
            </div>
            <button className="btn btn-outline-secondary btn-sm" onClick={clearChat}>
              <i className="fas fa-trash me-2"></i>Clear Chat
            </button>
          </div>

          <div className="chat-messages" id="chatMessages" style={{
            height: 'calc(100vh - 200px)', 
            overflowY: 'auto', 
            padding: '15px',
            border: '1px solid #e0e0e0',
            borderRadius: '8px',
            backgroundColor: '#f9f9f9',
            marginBottom: '80px'
          }}>
            {messages.map((message) => (
              <div key={message.id} className={`message ${message.sender}-message`}>
                <div className="message-avatar">
                  {message.sender === 'user' ? (
                    <div className="user-logo" style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#ffc0cb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: 'white',
                      fontWeight: 'bold',
                      fontSize: '16px'
                    }}>
                      {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                    </div>
                  ) : (
                    <div className="bot-logo" style={{
                      width: '40px',
                      height: '40px',
                      borderRadius: '50%',
                      backgroundColor: '#ffc0cb',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'center',
                      color: '#333',
                      fontWeight: 'bold',
                      fontSize: '16px'
                    }}>
                      M
                    </div>
                  )}
                </div>
                <div className="message-content">
                  <div className="message-bubble">
                    {message.text.split('\n').map((line, index) => (
                      <div key={index}>{formatText(line)}</div>
                    ))}
                  </div>
                  <span className="message-time">
                    {message.timestamp.toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                  </span>
                </div>
              </div>
            ))}
            {isTyping && (
              <div className="message bot-message">
                <div className="message-avatar">
                  <div className="bot-logo" style={{
                    width: '40px',
                    height: '40px',
                    borderRadius: '50%',
                    backgroundColor: '#ffc0cb',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    color: '#333',
                    fontWeight: 'bold',
                    fontSize: '16px'
                  }}>
                    M
                  </div>
                </div>
                <div className="message-content">
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <span></span>
                      <span></span>
                      <span></span>
                    </div>
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          <div className="chat-input-container" style={{
            position: 'fixed',
            bottom: 0,
            right: 0,
            left: '25%',
            backgroundColor: 'white',
            padding: '15px',
            borderTop: '1px solid #e0e0e0',
            zIndex: 1000
          }}>
            <div className="input-group">
              <input 
                type="text" 
                className="form-control" 
                value={inputMessage}
                onChange={(e) => setInputMessage(e.target.value)}
                onKeyPress={handleKeyPress}
                placeholder={user ? "Type your message to Maitri..." : "Please log in to chat with Maitri..."}
                disabled={!user}
              />
              <button 
                className="btn btn-primary" 
                type="button" 
                onClick={sendMessage}
                disabled={!user || inputMessage.trim() === ''}
              >
                <i className="fas fa-paper-plane"></i>
              </button>
            </div>
            {isTyping && (
              <div className="typing-indicator-text">
                <small className="text-muted">
                  <i className="fas fa-robot me-1"></i>Maitri is typing...
                </small>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}

export default Chatbot
