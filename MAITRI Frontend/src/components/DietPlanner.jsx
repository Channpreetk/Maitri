import { useState, useEffect } from 'react'
import { jsPDF } from 'jspdf'
import DietPlannerApiService, { setTokenExpirationCallback } from '../services/dietPlannerApi'
import { useError } from '../context/ErrorContext'

const DietPlanner = () => {
  const { showTokenExpired, showError, showSuccess } = useError()
  const [formData, setFormData] = useState({
    age: '',
    weight: '',
    height: '',
    activityLevel: '',
    symptoms: [],
    healthGoals: [],
    allergies: '',
    dietaryPreferences: ''
  })
  const [dietPlan, setDietPlan] = useState(null)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState(null)
  const [validationErrors, setValidationErrors] = useState({})
  const [validationWarnings, setValidationWarnings] = useState({})

  // Set up token expiration callback
  useEffect(() => {
    setTokenExpirationCallback((message) => {
      showTokenExpired(message);
    });
  }, [showTokenExpired]);

  const symptoms = [
    { id: 'headaches', label: 'Headaches', icon: 'fa-head-side-virus' },
    { id: 'fatigue', label: 'Fatigue', icon: 'fa-battery-quarter' },
    { id: 'period-issues', label: 'Period Issues', icon: 'fa-calendar-alt' },
    { id: 'mood-swings', label: 'Mood Swings', icon: 'fa-face-frown' },
    { id: 'digestive', label: 'Digestive Issues', icon: 'fa-pills' },
    { id: 'skin-problems', label: 'Skin Problems', icon: 'fa-face-sad-tear' },
    { id: 'sleep-issues', label: 'Sleep Issues', icon: 'fa-bed' },
    { id: 'stress', label: 'Stress/Anxiety', icon: 'fa-brain' },
    { id: 'hair-loss', label: 'Hair Loss', icon: 'fa-user-alt-slash' }
  ]

  const healthGoals = [
    { id: 'weight-loss', label: 'Weight Loss', icon: 'fa-weight-scale' },
    { id: 'weight-gain', label: 'Weight Gain', icon: 'fa-dumbbell' },
    { id: 'energy-boost', label: 'Energy Boost', icon: 'fa-bolt' },
    { id: 'better-skin', label: 'Better Skin', icon: 'fa-face-smile' },
    { id: 'hormonal-balance', label: 'Hormonal Balance', icon: 'fa-balance-scale' },
    { id: 'digestive-health', label: 'Digestive Health', icon: 'fa-leaf' }
  ]

  const handleInputChange = (e) => {
    const { name, value } = e.target
    
    // Age-based validation
    if (name === 'age') {
      const age = parseInt(value)
      let newFormData = { ...formData, [name]: value }
      let newValidationErrors = { ...validationErrors }
      let newValidationWarnings = { ...validationWarnings }
      
      // Remove period issues if age is 55+
      if (age >= 55 && formData.symptoms.includes('period-issues')) {
        newFormData.symptoms = formData.symptoms.filter(symptom => symptom !== 'period-issues')
        newValidationWarnings.periodRemoved = 'Period issues removed - typically not relevant after age 55 due to menopause'
        setTimeout(() => setValidationWarnings(prev => ({ ...prev, periodRemoved: null })), 5000)
      }
      
      // Activity level recommendations based on age
      if (age >= 60) {
        newValidationWarnings.ageActivity = 'Consider choosing moderate or light activity levels for optimal health at your age'
        setTimeout(() => setValidationWarnings(prev => ({ ...prev, ageActivity: null })), 6000)
      }
      
      setFormData(newFormData)
      setValidationErrors(newValidationErrors)
      setValidationWarnings(newValidationWarnings)
    } else {
      setFormData(prev => ({
        ...prev,
        [name]: value
      }))
    }
  }

  const handleCheckboxChange = (type, id) => {
    let newData = { ...formData }
    
    if (type === 'healthGoals') {
      // Weight loss/gain constraint
      if (id === 'weight-loss' && formData.healthGoals.includes('weight-gain')) {
        newData.healthGoals = formData.healthGoals.filter(goal => goal !== 'weight-gain')
        setValidationWarnings(prev => ({
          ...prev,
          weightConflict: 'Weight gain goal removed as it conflicts with weight loss'
        }))
        setTimeout(() => setValidationWarnings(prev => ({ ...prev, weightConflict: null })), 4000)
      } else if (id === 'weight-gain' && formData.healthGoals.includes('weight-loss')) {
        newData.healthGoals = formData.healthGoals.filter(goal => goal !== 'weight-loss')
        setValidationWarnings(prev => ({
          ...prev,
          weightConflict: 'Weight loss goal removed as it conflicts with weight gain'
        }))
        setTimeout(() => setValidationWarnings(prev => ({ ...prev, weightConflict: null })), 4000)
      }
      
      newData.healthGoals = newData.healthGoals.includes(id) 
        ? newData.healthGoals.filter(item => item !== id)
        : [...newData.healthGoals, id]
    } else if (type === 'symptoms') {
      // Age-based symptom constraints
      const age = parseInt(formData.age)
      
      if (id === 'period-issues' && age >= 55) {
        setValidationErrors(prev => ({
          ...prev,
          periodAge: 'Period issues are typically not relevant for women 55+ due to menopause. Consider hormonal balance instead.'
        }))
        return // Don't add the symptom
      } else {
        setValidationErrors(prev => ({ ...prev, periodAge: null }))
      }
      
      newData.symptoms = formData.symptoms.includes(id) 
        ? formData.symptoms.filter(item => item !== id)
        : [...formData.symptoms, id]
    }
    
    setFormData(newData)
  }

  const validateForm = () => {
    const errors = {}
    const age = parseInt(formData.age)
    const weight = parseInt(formData.weight)
    const height = parseInt(formData.height)
    
    // Basic field validation
    if (!formData.age || age < 13 || age > 100) {
      errors.age = 'Please enter a valid age between 13-100 years'
    }
    
    if (!formData.weight || weight < 30 || weight > 300) {
      errors.weight = 'Please enter a valid weight between 30-300 kg'
    }
    
    if (!formData.height || height < 120 || height > 250) {
      errors.height = 'Please enter a valid height between 120-250 cm'
    }
    
    if (!formData.activityLevel) {
      errors.activityLevel = 'Please select your activity level'
    }
    
    setValidationErrors(errors)
    
    return Object.keys(errors).length === 0
  }

  const generateWarningsForPlan = () => {
    const warnings = {}
    const age = parseInt(formData.age)
    const weight = parseInt(formData.weight)
    const height = parseInt(formData.height)
    
    // BMI-based warnings
    if (weight && height) {
      const heightInM = height / 100
      const bmi = weight / (heightInM * heightInM)
      
      if (bmi < 18.5 && formData.healthGoals.includes('weight-loss')) {
        warnings.bmiWeightLoss = 'Your BMI is already below normal range. Consider weight gain or consulting a healthcare provider instead.'
      }
      
      if (bmi > 30 && formData.healthGoals.includes('weight-gain')) {
        warnings.bmiWeightGain = 'Your BMI is above normal range. Consider weight loss or consulting a healthcare provider instead.'
      }
    }
    
    // Age-specific warnings
    if (age >= 50 && formData.symptoms.includes('acne')) {
      warnings.ageAcne = 'Acne is uncommon after 50. Consider consulting a dermatologist for persistent skin issues.'
    }
    
    if (age < 18 && (formData.healthGoals.includes('weight-loss') || formData.healthGoals.includes('weight-gain'))) {
      warnings.teenWeight = 'Weight goals for teenagers should be supervised by healthcare professionals and parents.'
    }
    
    // Activity level vs goals validation
    if (formData.activityLevel === 'sedentary' && formData.healthGoals.includes('energy-boost')) {
      warnings.sedentaryEnergy = 'Consider increasing physical activity alongside nutrition for better energy levels.'
    }
    
    // Dietary preference vs symptom validation
    if (formData.dietaryPreferences === 'vegan' && formData.symptoms.includes('fatigue')) {
      warnings.veganFatigue = 'Ensure adequate B12, iron, and protein intake. Consider supplements and regular blood tests.'
    }
    
    return warnings
  }

  const generateDietPlan = async () => {
    console.log('🎯 Starting diet plan generation via backend API...')
    
    // Validate form before proceeding
    if (!validateForm()) {
      return
    }
    
    setIsLoading(true)
    setError(null)
    
    try {
      // Validate required fields
      if (!formData.age || !formData.weight || !formData.height || !formData.activityLevel) {
        throw new Error('Please fill in all required fields (age, weight, height, activity level)')
      }

      console.log('📝 Form data:', formData)

      // Test backend connectivity first
      try {
        await DietPlannerApiService.testConnectivity()
        console.log('✅ Backend connectivity confirmed')
      } catch (connectivityError) {
        console.warn('⚠️ Backend connectivity test failed:', connectivityError.message)
        // Continue anyway, might be a test endpoint issue
      }

      // Generate diet plan via backend API
      console.log('� Calling backend API to generate diet plan...')
      const dietPlanData = await DietPlannerApiService.generateDietPlan(formData)
      
      console.log('📋 Diet plan received from backend:')
      console.log('- Daily calories:', dietPlanData.dailyCalories)
      console.log('- Data source:', dietPlanData.source) 
      console.log('- Meal plan structure:', {
        hasWeek: !!dietPlanData.mealPlan?.week,
        weekLength: dietPlanData.mealPlan?.week?.length || 0,
        firstDayMeals: dietPlanData.mealPlan?.week?.[0]?.meals?.length || 0
      })
      
      console.log('✅ Setting diet plan data:', dietPlanData)
      setDietPlan(dietPlanData)

      // Generate warnings after diet plan is created
      const planWarnings = generateWarningsForPlan()
      setValidationWarnings(planWarnings)

      // Automatically save the generated plan to database
      console.log('💾 Auto-saving diet plan to database...')
      try {
        const saveResponse = await DietPlannerApiService.saveDietPlan({
          ...formData,
          ...dietPlanData
        })
        console.log('✅ Diet plan saved successfully!', saveResponse)
        // Removed alert: Diet plan generated and saved! You can now view it in your Profile page.
      } catch (saveError) {
        console.error('⚠️ Failed to save diet plan:', saveError)
        console.error('Save error details:', saveError.message)
        // Don't fail the whole process if save fails
        showError('⚠️ Diet plan generated but failed to save to database: ' + saveError.message, 'warning')
      }
    } catch (error) {
      console.error('🚨 Backend API call failed:', error)
      setError(`Backend Error: ${error.message}. The diet planner service may be temporarily unavailable. Please try again later.`)
    } finally {
      setIsLoading(false)
    }
  }

  const generateRecommendations = () => {
    const recommendations = []
    
    // Symptom-based recommendations
    if (formData.symptoms.includes('headaches')) {
      recommendations.push({
        title: 'Combat Headaches Naturally',
        description: 'Stay hydrated with 10-12 glasses of water daily. Include magnesium-rich foods: spinach, pumpkin seeds, dark chocolate (70%+ cacao), and avocados. Avoid triggers like processed foods, excessive caffeine, and skipping meals.',
        foods: ['Spinach', 'Pumpkin seeds', 'Dark chocolate', 'Almonds', 'Quinoa'],
        icon: 'fa-head-side-virus'
      })
    }
    
    if (formData.symptoms.includes('fatigue')) {
      recommendations.push({
        title: 'Boost Your Energy Levels',
        description: 'Focus on iron absorption with vitamin C. Eat iron-rich foods with citrus fruits. Include complex carbs for sustained energy and avoid sugar crashes.',
        foods: ['Lentils', 'Spinach', 'Chickpeas', 'Bell peppers', 'Sweet potatoes', 'Quinoa'],
        icon: 'fa-battery-three-quarters'
      })
    }
    
    if (formData.symptoms.includes('irregular-periods')) {
      recommendations.push({
        title: 'Hormonal Balance Support',
        description: 'Eat regularly to stabilize blood sugar. Include healthy fats for hormone production. Anti-inflammatory foods can help reduce cramping.',
        foods: ['Salmon', 'Walnuts', 'Flax seeds', 'Turmeric', 'Ginger', 'Leafy greens'],
        icon: 'fa-venus'
      })
    }
    
    if (formData.symptoms.includes('acne')) {
      recommendations.push({
        title: 'Clear Skin From Within',
        description: 'Reduce dairy and high-glycemic foods. Increase zinc and omega-3 rich foods. Stay hydrated and include antioxidant-rich foods.',
        foods: ['Pumpkin seeds', 'Sweet potatoes', 'Berries', 'Green tea', 'Tomatoes'],
        icon: 'fa-face-smile'
      })
    }
    
    if (formData.symptoms.includes('bloating')) {
      recommendations.push({
        title: 'Digestive Comfort',
        description: 'Include probiotic foods and digestive enzymes. Eat slowly and chew thoroughly. Consider eliminating common triggers like gluten or FODMAPs temporarily.',
        foods: ['Ginger', 'Peppermint tea', 'Papaya', 'Kefir', 'Sauerkraut'],
        icon: 'fa-stomach'
      })
    }

    // Health goal-based recommendations
    if (formData.healthGoals.includes('weight-loss')) {
      recommendations.push({
        title: 'Sustainable Weight Management',
        description: 'Focus on protein-rich foods to maintain muscle mass. Include fiber for satiety. Eat regularly to prevent overeating.',
        foods: ['Lean chicken', 'Greek yogurt', 'Beans', 'Vegetables', 'Berries'],
        icon: 'fa-weight-scale'
      })
    }
    
    if (formData.healthGoals.includes('weight-gain')) {
      recommendations.push({
        title: 'Healthy Weight Gain',
        description: 'Include calorie-dense, nutrient-rich foods. Add healthy fats and protein to every meal. Eat frequent, smaller meals.',
        foods: ['Avocados', 'Nuts', 'Olive oil', 'Quinoa', 'Protein smoothies'],
        icon: 'fa-dumbbell'
      })
    }
    
    if (formData.healthGoals.includes('energy-boost')) {
      recommendations.push({
        title: 'Sustained Energy All Day',
        description: 'Balance proteins, healthy fats, and complex carbs at each meal. Avoid energy drinks and rely on natural sources.',
        foods: ['Oats', 'Bananas', 'Nuts', 'Green tea', 'Dark leafy greens'],
        icon: 'fa-bolt'
      })
    }
    
    if (formData.healthGoals.includes('better-skin')) {
      recommendations.push({
        title: 'Radiant Skin Nutrition',
        description: 'Include antioxidants to fight free radicals. Vitamin C for collagen production. Healthy fats for skin barrier function.',
        foods: ['Citrus fruits', 'Berries', 'Avocados', 'Carrots', 'Green tea'],
        icon: 'fa-face-smile-beam'
      })
    }

    // Age-based recommendations
    if (parseInt(formData.age) >= 30) {
      recommendations.push({
        title: 'Age-Smart Nutrition',
        description: 'Focus on bone health with calcium and vitamin D. Support metabolism with adequate protein. Include antioxidants for longevity.',
        foods: ['Sardines', 'Kale', 'Greek yogurt', 'Almonds', 'Berries'],
        icon: 'fa-heart'
      })
    }

    // Activity level recommendations
    if (formData.activityLevel === 'very-active' || formData.activityLevel === 'extremely-active') {
      recommendations.push({
        title: 'Athletic Performance Nutrition',
        description: 'Increase protein for muscle recovery. Include complex carbs for energy stores. Stay well-hydrated before, during, and after exercise.',
        foods: ['Chicken breast', 'Brown rice', 'Bananas', 'Greek yogurt', 'Sweet potatoes'],
        icon: 'fa-running'
      })
    }

    // Dietary preference recommendations
    if (formData.dietaryPreferences === 'vegetarian') {
      recommendations.push({
        title: 'Vegetarian Nutrition Focus',
        description: 'Combine proteins for complete amino acids. Focus on iron absorption with vitamin C. Include B12-fortified foods.',
        foods: ['Lentils + rice', 'Spinach + citrus', 'Nutritional yeast', 'Fortified cereals'],
        icon: 'fa-leaf'
      })
    }
    
    if (formData.dietaryPreferences === 'vegan') {
      recommendations.push({
        title: 'Thriving on Plants',
        description: 'Ensure adequate B12, iron, and omega-3s. Include variety of protein sources. Consider algae-based supplements.',
        foods: ['Quinoa', 'Hemp seeds', 'Nutritional yeast', 'Fortified plant milk', 'Spirulina'],
        icon: 'fa-seedling'
      })
    }

    // Always include general wellness recommendation
    recommendations.push({
      title: 'Daily Wellness Foundation',
      description: 'Eat the rainbow - different colored fruits and vegetables provide various nutrients. Stay consistent with meal timing and listen to your hunger cues.',
      foods: ['Rainbow vegetables', 'Seasonal fruits', 'Whole grains', 'Clean water'],
      icon: 'fa-apple-alt'
    })
    
    return recommendations
  }

  const generateFallbackMealPlan = () => {
    console.log('🍽️ Generating fallback meal plan...')
    // Generate fallback meal plan considering allergies and dietary preferences
    const meals = {
      breakfast: [
        'Oatmeal with berries and nuts',
        'Greek yogurt with chia seeds',
        'Whole grain toast with avocado',
        'Smoothie with spinach and fruits'
      ],
      lunch: [
        'Quinoa salad with vegetables',
        'Lentil soup with whole grain bread',
        'Grilled chicken with sweet potato',
        'Chickpea curry with brown rice'
      ],
      dinner: [
        'Grilled salmon with roasted vegetables',
        'Turkey and vegetable stir-fry',
        'Bean and vegetable curry',
        'Grilled tofu with quinoa'
      ],
      snacks: [
        'Mixed nuts and seeds',
        'Apple with almond butter',
        'Hummus with vegetable sticks',
        'Greek yogurt with berries'
      ]
    }

    // Filter meals based on allergies and dietary preferences
    if (formData.allergies) {
      const allergies = formData.allergies.toLowerCase()
      Object.keys(meals).forEach(mealType => {
        meals[mealType] = meals[mealType].filter(meal => {
          const mealLower = meal.toLowerCase()
          if (allergies.includes('dairy') && (mealLower.includes('yogurt') || mealLower.includes('cheese'))) return false
          if (allergies.includes('nuts') && mealLower.includes('nuts')) return false
          if (allergies.includes('gluten') && (mealLower.includes('bread') || mealLower.includes('oat'))) return false
          return true
        })
      })
    }

    if (formData.dietaryPreferences === 'vegan') {
      Object.keys(meals).forEach(mealType => {
        meals[mealType] = meals[mealType].filter(meal => {
          const mealLower = meal.toLowerCase()
          return !mealLower.includes('chicken') && !mealLower.includes('salmon') && !mealLower.includes('turkey') && !mealLower.includes('yogurt')
        })
      })
    }

    console.log('🥗 Available meals after filtering:', meals)
    
    // Create variety by rotating through different meals for each day
    const weekPlan = []
    for (let day = 1; day <= 7; day++) {
      console.log(`📆 Creating meals for day ${day}...`)
      const mealsArray = [
        { 
          slot: 'breakfast', 
          title: 'Breakfast', 
          options: [meals.breakfast[(day - 1) % meals.breakfast.length]]
        },
        { 
          slot: 'lunch', 
          title: 'Lunch', 
          options: [meals.lunch[(day - 1) % meals.lunch.length]]
        },
        { 
          slot: 'dinner', 
          title: 'Dinner', 
          options: [meals.dinner[(day - 1) % meals.dinner.length]]
        },
        { 
          slot: 'snacks', 
          title: 'Snacks', 
          options: [meals.snacks[(day - 1) % meals.snacks.length]]
        }
      ]
      console.log(`✅ Day ${day} meals created:`, mealsArray)
      weekPlan.push({ day: day, meals: mealsArray })
    }

    console.log('📅 Generated week plan:', weekPlan)
    return { week: weekPlan }
  }

  const generateSupplements = () => {
    const supplements = []
    
    // Priority 1: Most critical symptom-based supplements (limit to 2)
    if (formData.symptoms.includes('fatigue')) {
      supplements.push({ 
        name: 'Iron + Vitamin C Complex', 
        dosage: '25mg iron + 250mg vitamin C daily', 
        reason: 'Combats fatigue and improves energy production',
        timing: 'Morning on empty stomach',
        note: 'Take with orange juice, avoid with tea/coffee'
      })
    }
    
    if (formData.symptoms.includes('irregular-periods')) {
      supplements.push({ 
        name: 'Omega-3 + Magnesium', 
        dosage: '1000mg Omega-3 + 200mg Magnesium daily', 
        reason: 'Hormone balance and menstrual regularity',
        timing: 'Evening with dinner'
      })
    } else if (formData.symptoms.includes('headaches') && supplements.length < 2) {
      supplements.push({ 
        name: 'Magnesium Glycinate', 
        dosage: '400mg daily', 
        reason: 'Clinically proven for migraine prevention',
        timing: 'Evening before bed'
      })
    }
    
    // Priority 2: Essential based on diet (limit to 1-2)
    if (formData.dietaryPreferences === 'vegan') {
      supplements.push({ 
        name: 'Vegan B12 + Algal Omega-3', 
        dosage: '500mcg B12 + 1000mg Omega-3 daily', 
        reason: 'Essential nutrients missing from plant-based diets',
        timing: 'Morning with breakfast'
      })
    } else if (formData.dietaryPreferences === 'vegetarian') {
      supplements.push({ 
        name: 'Vitamin B12', 
        dosage: '500mcg daily', 
        reason: 'Often deficient in vegetarian diets',
        timing: 'Morning with breakfast'
      })
    }
    
    // Priority 3: Primary health goal (limit to 1)
    if (formData.healthGoals.includes('weight-loss') && supplements.length < 4) {
      supplements.push({ 
        name: 'Green Tea Extract', 
        dosage: '400mg daily', 
        reason: 'Boosts metabolism and supports weight management',
        timing: 'Between meals',
        note: 'Avoid if sensitive to caffeine'
      })
    } else if (formData.healthGoals.includes('better-skin') && supplements.length < 4) {
      supplements.push({ 
        name: 'Collagen + Vitamin C', 
        dosage: '10g collagen + 1000mg vitamin C daily', 
        reason: 'Supports skin health and collagen production',
        timing: 'Morning with breakfast'
      })
    } else if (formData.healthGoals.includes('energy-boost') && supplements.length < 4) {
      supplements.push({ 
        name: 'CoQ10', 
        dosage: '100mg daily', 
        reason: 'Cellular energy production and vitality',
        timing: 'With breakfast'
      })
    }
    
    // Universal essentials (always include these, up to 2)
    if (supplements.length < 5) {
      supplements.push({ 
        name: 'Vitamin D3', 
        dosage: '2000-3000 IU daily', 
        reason: 'Immune support, bone health, and mood regulation',
        timing: 'With breakfast',
        note: 'Get blood levels tested first'
      })
    }
    
    if (supplements.length < 6) {
      supplements.push({ 
        name: 'High-Quality Multivitamin', 
        dosage: 'As directed on label', 
        reason: 'Nutritional insurance for essential micronutrients',
        timing: 'With breakfast'
      })
    }
    
    // Limit to maximum 6 supplements
    return supplements.slice(0, 6)
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    console.log('Form submitted, calling generateDietPlan...')
    generateDietPlan()
  }

  const downloadPDF = async () => {
    // Generate automatic filename with timestamp for uniqueness
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')
    const dateStr = timestamp[0] // YYYY-MM-DD
    const timeStr = timestamp[1].split('.')[0] // HH-MM-SS
    const fileName = `Maitri_Diet_Plan_${dateStr}_${timeStr}.pdf`

    // Create a new PDF document
    const doc = new jsPDF()
    
    // Set up fonts and colors
    const primaryColor = [233, 30, 99] // Pink color for headings
    const textColor = [44, 62, 80] // Dark text color
    
    let yPosition = 20
    const lineHeight = 6
    const pageWidth = doc.internal.pageSize.width
    const leftMargin = 20
    const rightMargin = 20
    const contentWidth = pageWidth - leftMargin - rightMargin

    // Helper function to add text with word wrapping
    const addWrappedText = (text, x, y, maxWidth, fontSize = 10, color = textColor) => {
      doc.setFontSize(fontSize)
      doc.setTextColor(...color)
      const lines = doc.splitTextToSize(text, maxWidth)
      lines.forEach((line, index) => {
        if (y + (index * lineHeight) > 280) { // Check if we need a new page
          doc.addPage()
          y = 20
        }
        doc.text(line, x, y + (index * lineHeight))
      })
      return y + (lines.length * lineHeight)
    }

    // Helper function to add section header
    const addSectionHeader = (title, y) => {
      if (y > 270) {
        doc.addPage()
        y = 20
      }
      doc.setFontSize(14)
      doc.setTextColor(...primaryColor)
      doc.setFont(undefined, 'bold')
      doc.text(title, leftMargin, y)
      doc.setFont(undefined, 'normal')
      return y + 10
    }

    // Title
    doc.setFontSize(20)
    doc.setTextColor(...primaryColor)
    doc.setFont(undefined, 'bold')
    doc.text('MAITRI PERSONALIZED DIET PLAN', leftMargin, yPosition)
    yPosition += 15

    // Add some spacing
    yPosition += 5

    // Daily Calorie Target
    yPosition = addSectionHeader('DAILY CALORIE TARGET', yPosition)
    yPosition = addWrappedText(`${dietPlan.dailyCalories} calories per day`, leftMargin, yPosition, contentWidth, 12, primaryColor)
    yPosition += 10

    // Personal Information
    yPosition = addSectionHeader('PERSONAL INFORMATION', yPosition)
    const personalInfo = [
      `Age: ${formData.age} years`,
      `Weight: ${formData.weight} kg`,
      `Height: ${formData.height} cm`,
      `Activity Level: ${formData.activityLevel.charAt(0).toUpperCase() + formData.activityLevel.slice(1)}`
    ]
    personalInfo.forEach(info => {
      yPosition = addWrappedText(`• ${info}`, leftMargin, yPosition, contentWidth)
      yPosition += 2
    })
    yPosition += 5

    // Selected Symptoms
    yPosition = addSectionHeader('SELECTED SYMPTOMS', yPosition)
    if (formData.symptoms.length > 0) {
      formData.symptoms.forEach(symptom => {
        const symptomObj = symptoms.find(s => s.id === symptom)
        yPosition = addWrappedText(`• ${symptomObj?.label || symptom}`, leftMargin, yPosition, contentWidth)
        yPosition += 2
      })
    } else {
      yPosition = addWrappedText('• None selected', leftMargin, yPosition, contentWidth)
    }
    yPosition += 5

    // Health Goals
    yPosition = addSectionHeader('HEALTH GOALS', yPosition)
    if (formData.healthGoals.length > 0) {
      formData.healthGoals.forEach(goal => {
        const goalObj = healthGoals.find(g => g.id === goal)
        yPosition = addWrappedText(`• ${goalObj?.label || goal}`, leftMargin, yPosition, contentWidth)
        yPosition += 2
      })
    } else {
      yPosition = addWrappedText('• None selected', leftMargin, yPosition, contentWidth)
    }
    yPosition += 5

    // Dietary Preferences
    yPosition = addSectionHeader('DIETARY PREFERENCES', yPosition)
    yPosition = addWrappedText(`Diet Type: ${formData.dietaryPreferences ? formData.dietaryPreferences.charAt(0).toUpperCase() + formData.dietaryPreferences.slice(1) : 'Not specified'}`, leftMargin, yPosition, contentWidth)
    yPosition += 2
    yPosition = addWrappedText(`Allergies/Intolerances: ${formData.allergies || 'None specified'}`, leftMargin, yPosition, contentWidth)
    yPosition += 5

    // Data Source Information
    yPosition = addSectionHeader('PLAN INFORMATION', yPosition)
    yPosition = addWrappedText(`Data Source: ${dietPlan.source || 'Unknown'}`, leftMargin, yPosition, contentWidth)
    yPosition += 2
    if (dietPlan.source === 'Spoonacular API') {
      yPosition = addWrappedText('• Meal plans powered by professional nutrition database', leftMargin, yPosition, contentWidth, 9, [100, 100, 100])
      yPosition += 2
      yPosition = addWrappedText('• Recipes include detailed nutritional information and cooking instructions', leftMargin, yPosition, contentWidth, 9, [100, 100, 100])
    } else if (dietPlan.source === 'Fallback Plan') {
      yPosition = addWrappedText('• Basic meal suggestions (API was unavailable)', leftMargin, yPosition, contentWidth, 9, [100, 100, 100])
    }
    yPosition += 8

    // Recommendations
    yPosition = addSectionHeader('PERSONALIZED RECOMMENDATIONS', yPosition)
    dietPlan.recommendations.forEach((rec, index) => {
      yPosition = addWrappedText(`${index + 1}. ${rec.title}`, leftMargin, yPosition, contentWidth, 11, primaryColor)
      yPosition += 2
      yPosition = addWrappedText(`   ${rec.description}`, leftMargin, yPosition, contentWidth)
      yPosition += 2
      if (rec.foods && Array.isArray(rec.foods)) {
        yPosition = addWrappedText(`   Key Foods: ${rec.foods.join(', ')}`, leftMargin, yPosition, contentWidth, 9, [100, 100, 100])
        yPosition += 2
      }
      yPosition += 3
    })

    // Sample Meal Plan
    yPosition = addSectionHeader('SAMPLE MEAL PLAN', yPosition)
    
    // Check if we have the new week-based structure or old structure
    if (dietPlan.mealPlan?.week && Array.isArray(dietPlan.mealPlan.week)) {
      // New structure: week array with days
      dietPlan.mealPlan.week.forEach((day, dayIndex) => {
        yPosition = addWrappedText(`DAY ${day.day || dayIndex + 1}:`, leftMargin, yPosition, contentWidth, 12, primaryColor)
        yPosition += 5
        
        if (day.meals && Array.isArray(day.meals)) {
          day.meals.forEach(meal => {
            // Handle both Spoonacular format and fallback format
            const mealTitle = meal.title || meal.slot || 'Meal'
            yPosition = addWrappedText(`${mealTitle.toUpperCase()}:`, leftMargin + 10, yPosition, contentWidth - 10, 10, primaryColor)
            yPosition += 2
            
            if (meal.options && Array.isArray(meal.options)) {
              // Fallback format with options array
              meal.options.slice(0, 2).forEach(option => {
                yPosition = addWrappedText(`• ${option}`, leftMargin + 15, yPosition, contentWidth - 15)
                yPosition += 2
              })
            } else if (meal.details?.title) {
              // Spoonacular format with recipe details
              yPosition = addWrappedText(`• ${meal.details.title}`, leftMargin + 15, yPosition, contentWidth - 15)
              yPosition += 2
              if (meal.details.readyInMinutes) {
                yPosition = addWrappedText(`  Ready in: ${meal.details.readyInMinutes} minutes`, leftMargin + 15, yPosition, contentWidth - 15, 9, [100, 100, 100])
                yPosition += 2
              }
            } else {
              // Simple format
              yPosition = addWrappedText(`• ${mealTitle}`, leftMargin + 15, yPosition, contentWidth - 15)
              yPosition += 2
            }
            yPosition += 2
          })
        }
        yPosition += 5
      })
    } else {
      // Fallback: show a simple message
      yPosition = addWrappedText('Please generate a new meal plan for detailed recommendations.', leftMargin, yPosition, contentWidth)
      yPosition += 10
    }

    // Recommended Supplements
    yPosition = addSectionHeader('RECOMMENDED SUPPLEMENTS', yPosition)
    dietPlan.supplements.forEach((supplement, index) => {
      yPosition = addWrappedText(`${index + 1}. ${supplement.name}`, leftMargin, yPosition, contentWidth, 11, primaryColor)
      yPosition += 2
      yPosition = addWrappedText(`   Dosage: ${supplement.dosage}`, leftMargin, yPosition, contentWidth)
      yPosition += 2
      if (supplement.timing) {
        yPosition = addWrappedText(`   Best Time: ${supplement.timing}`, leftMargin, yPosition, contentWidth)
        yPosition += 2
      }
      yPosition = addWrappedText(`   Purpose: ${supplement.reason}`, leftMargin, yPosition, contentWidth)
      yPosition += 2
      if (supplement.note) {
        yPosition = addWrappedText(`   Note: ${supplement.note}`, leftMargin, yPosition, contentWidth, 9, [100, 100, 100])
        yPosition += 2
      }
      yPosition += 3
    })

    // Important Notes
    yPosition = addSectionHeader('IMPORTANT NOTES', yPosition)
    const notes = [
      'This diet plan is generated based on the information you provided',
      'Please consult with a healthcare professional before making significant dietary changes',
      'Individual nutritional needs may vary',
      'Monitor your body\'s response and adjust as needed'
    ]
    notes.forEach(note => {
      yPosition = addWrappedText(`• ${note}`, leftMargin, yPosition, contentWidth)
      yPosition += 3
    })

    // Footer
    if (yPosition > 250) {
      doc.addPage()
      yPosition = 20
    }
    yPosition += 10
    doc.setFontSize(10)
    doc.setTextColor(100, 100, 100)
    doc.text('Generated by Maitri Health Platform', leftMargin, yPosition)
    doc.text(`${new Date().toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}`, pageWidth - rightMargin - 30, yPosition)

    // Generate PDF as blob
    const pdfBlob = doc.output('blob')

    // Try to use File System Access API for choosing location (modern browsers)
    try {
      if ('showSaveFilePicker' in window) {
        const fileHandle = await window.showSaveFilePicker({
          suggestedName: fileName,
          types: [
            {
              description: 'PDF files',
              accept: {
                'application/pdf': ['.pdf'],
              },
            },
          ],
        })
        
        const writable = await fileHandle.createWritable()
        await writable.write(pdfBlob)
        await writable.close()
        
        showSuccess('Diet plan saved successfully to your chosen location!')
        return
      }
    } catch (error) {
      if (error.name !== 'AbortError') {
        console.error('Error saving file:', error)
      } else {
        // User cancelled the save dialog
        return
      }
    }

    // Fallback: Use traditional download method for browsers that don't support File System Access API
    const url = URL.createObjectURL(pdfBlob)
    const a = document.createElement('a')
    a.href = url
    a.download = fileName
    a.style.display = 'none'
    document.body.appendChild(a)
    a.click()
    
    // Clean up
    setTimeout(() => {
      document.body.removeChild(a)
      URL.revokeObjectURL(url)
    }, 100)

    // Removed alert: Diet plan downloaded successfully!
  }

  return (
    <>
      <style>{`
        :root {
          --primary-color: #e91e63;
          --secondary-color: #f8bbd9;
          --text-dark: #2c3e50;
          --text-light: #6c757d;
          --bg-light: #f8f9fa;
        }

        .diet-header {
          background: linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%);
          padding: 120px 0 40px;
          text-align: center;
        }

        .diet-form-section {
          background: #f8f9fa;
          min-height: 80vh;
        }

        .diet-form-card {
          background: white;
          border-radius: 20px;
          padding: 40px;
          box-shadow: 0 10px 30px rgba(0,0,0,0.1);
          margin-bottom: 40px;
        }

        .form-header {
          border-bottom: 2px solid var(--secondary-color);
          padding-bottom: 20px;
          margin-bottom: 30px;
        }

        .form-section {
          margin-bottom: 40px;
          padding: 20px;
          background: #f8f9fa;
          border-radius: 15px;
          border-left: 4px solid var(--primary-color);
        }

        .section-title {
          color: var(--text-dark);
          margin-bottom: 20px;
          font-weight: 600;
        }

        .symptoms-grid {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin-bottom: 20px;
        }

        .symptom-card {
          background: white;
          border: 2px solid #e9ecef;
          border-radius: 15px;
          padding: 20px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
          position: relative;
        }

        .symptom-card:hover {
          border-color: var(--primary-color);
          transform: translateY(-3px);
          box-shadow: 0 5px 15px rgba(233, 30, 99, 0.2);
        }

        .symptom-card.selected {
          border-color: var(--primary-color);
          background: linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%);
        }

        .symptom-card i {
          font-size: 2rem;
          color: var(--primary-color);
          margin-bottom: 10px;
          display: block;
        }

        .symptom-card span {
          font-weight: 600;
          color: var(--text-dark);
          font-size: 0.9rem;
        }

        .goals-grid {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 15px;
          margin-bottom: 20px;
        }

        .goal-card {
          background: white;
          border: 2px solid #e9ecef;
          border-radius: 15px;
          padding: 20px;
          text-align: center;
          cursor: pointer;
          transition: all 0.3s ease;
        }

        .goal-card:hover {
          border-color: var(--primary-color);
          transform: translateY(-3px);
          box-shadow: 0 5px 15px rgba(233, 30, 99, 0.2);
        }

        .goal-card.selected {
          border-color: var(--primary-color);
          background: linear-gradient(135deg, #fce4ec 0%, #f8bbd9 100%);
        }

        .goal-card i {
          font-size: 1.8rem;
          color: var(--primary-color);
          margin-bottom: 8px;
          display: block;
        }

        .goal-card span {
          font-weight: 600;
          color: var(--text-dark);
          font-size: 0.9rem;
        }

        .form-control:focus {
          border-color: var(--primary-color);
          box-shadow: 0 0 0 0.2rem rgba(233, 30, 99, 0.25);
        }

        .form-select:focus {
          border-color: var(--primary-color);
          box-shadow: 0 0 0 0.2rem rgba(233, 30, 99, 0.25);
        }

        .text-pink {
          color: var(--primary-color) !important;
        }

        .btn-primary {
          background-color: var(--primary-color) !important;
          border-color: var(--primary-color) !important;
          color: white !important;
          font-weight: 600;
          transition: all 0.3s ease;
          box-shadow: 0 4px 15px rgba(233, 30, 99, 0.3);
        }

        .btn-primary:hover {
          background-color: #c2185b !important;
          border-color: #c2185b !important;
          color: white !important;
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(233, 30, 99, 0.4);
        }

        .validation-error {
          background: linear-gradient(135deg, #ffebee 0%, #ffcdd2 100%);
          border: 1px solid #ef5350;
          border-radius: 10px;
          padding: 12px 16px;
          margin: 10px 0;
          color: #c62828;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          animation: slideIn 0.3s ease-out;
        }

        .validation-warning {
          background: linear-gradient(135deg, #fff8e1 0%, #ffecb3 100%);
          border: 1px solid #ffb74d;
          border-radius: 10px;
          padding: 12px 16px;
          margin: 10px 0;
          color: #ef6c00;
          font-size: 0.9rem;
          display: flex;
          align-items: center;
          animation: slideIn 0.3s ease-out;
        }

        @keyframes slideIn {
          from {
            opacity: 0;
            transform: translateY(-10px);
          }
          to {
            opacity: 1;
            transform: translateY(0);
          }
        }

        .field-error {
          border-color: #ef5350 !important;
          box-shadow: 0 0 0 0.2rem rgba(239, 83, 80, 0.25) !important;
        }

        @media (max-width: 768px) {
          .diet-form-card {
            padding: 20px;
          }
          
          .symptoms-grid {
            grid-template-columns: repeat(auto-fit, minmax(150px, 1fr));
            gap: 10px;
          }
          
          .goals-grid {
            grid-template-columns: repeat(2, 1fr);
            gap: 10px;
          }
          
          .symptom-card, .goal-card {
            padding: 15px;
          }
          
          .symptom-card i, .goal-card i {
            font-size: 1.5rem;
          }
        }

        @media (max-width: 576px) {
          .diet-header {
            padding: 100px 0 60px;
          }
          
          .diet-form-card {
            padding: 15px;
          }
          
          .form-section {
            padding: 15px;
          }
          
          .goals-grid {
            grid-template-columns: 1fr;
            gap: 10px;
          }
        }
      `}</style>

      {/* Header Section */}
      <section className="diet-header">
        <div className="container">
          <div className="text-center">
            <h1 className="display-4 fw-bold mb-4">Personalized <span className="text-pink">Diet Planner</span></h1>
            <p className="lead">Get customized nutrition recommendations based on your symptoms and health needs</p>
          </div>
        </div>
      </section>

      {/* Diet Planner Form */}
      <section className="diet-form-section py-5">
        <div className="container">
          <div className="row justify-content-center">
            <div className="col-lg-8">
              {!dietPlan ? (
                <div className="diet-form-card">
                  <div className="form-header text-center mb-4">
                    <i className="fas fa-utensils fa-3x text-pink mb-3"></i>
                    <h3>Tell us about your health</h3>
                    <p className="text-muted">We'll create a personalized diet plan for you</p>
                  </div>

                  <form onSubmit={handleSubmit}>
                    {/* Basic Information */}
                    <div className="form-section">
                      <h5 className="section-title">
                        <i className="fas fa-user-circle me-2"></i>Basic Information
                      </h5>
                      
                      {/* Only show validation errors for basic fields here */}
                      {(validationErrors.age || validationErrors.weight || validationErrors.height || validationErrors.activityLevel) && (
                        <div>
                          {validationErrors.age && (
                            <div className="validation-error">
                              <i className="fas fa-exclamation-circle me-2"></i>
                              {validationErrors.age}
                            </div>
                          )}
                          {validationErrors.weight && (
                            <div className="validation-error">
                              <i className="fas fa-exclamation-circle me-2"></i>
                              {validationErrors.weight}
                            </div>
                          )}
                          {validationErrors.height && (
                            <div className="validation-error">
                              <i className="fas fa-exclamation-circle me-2"></i>
                              {validationErrors.height}
                            </div>
                          )}
                          {validationErrors.activityLevel && (
                            <div className="validation-error">
                              <i className="fas fa-exclamation-circle me-2"></i>
                              {validationErrors.activityLevel}
                            </div>
                          )}
                        </div>
                      )}
                      
                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label htmlFor="age" className="form-label">Age</label>
                          <input 
                            type="number" 
                            className={`form-control ${validationErrors.age ? 'field-error' : ''}`}
                            name="age"
                            value={formData.age}
                            onChange={handleInputChange}
                            min="13" 
                            max="100" 
                            required 
                          />
                          {validationErrors.age && (
                            <small className="text-danger mt-1 d-block">{validationErrors.age}</small>
                          )}
                        </div>
                        <div className="col-md-6 mb-3">
                          <label htmlFor="weight" className="form-label">Weight (kg)</label>
                          <input 
                            type="number" 
                            className={`form-control ${validationErrors.weight ? 'field-error' : ''}`}
                            name="weight"
                            value={formData.weight}
                            onChange={handleInputChange}
                            min="30" 
                            max="300" 
                            step="0.1" 
                          />
                          {validationErrors.weight && (
                            <small className="text-danger mt-1 d-block">{validationErrors.weight}</small>
                          )}
                        </div>
                      </div>
                      <div className="row">
                        <div className="col-md-6 mb-3">
                          <label htmlFor="height" className="form-label">Height (cm)</label>
                          <input 
                            type="number" 
                            className={`form-control ${validationErrors.height ? 'field-error' : ''}`}
                            name="height"
                            value={formData.height}
                            onChange={handleInputChange}
                            min="120" 
                            max="250" 
                          />
                          {validationErrors.height && (
                            <small className="text-danger mt-1 d-block">{validationErrors.height}</small>
                          )}
                        </div>
                        <div className="col-md-6 mb-3">
                          <label htmlFor="activityLevel" className="form-label">Activity Level</label>
                          <select 
                            className={`form-select ${validationErrors.activityLevel ? 'field-error' : ''}`}
                            name="activityLevel"
                            value={formData.activityLevel}
                            onChange={handleInputChange}
                            required
                          >
                            <option value="">Select activity level</option>
                            <option value="sedentary">Sedentary (Little/No exercise)</option>
                            <option value="light">Light (1-3 days/week)</option>
                            <option value="moderate">Moderate (3-5 days/week)</option>
                            <option value="very">Very Active (6-7 days/week)</option>
                            <option value="extra">Extremely Active (2x/day)</option>
                          </select>
                          {validationErrors.activityLevel && (
                            <small className="text-danger mt-1 d-block">{validationErrors.activityLevel}</small>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Current Symptoms */}
                    <div className="form-section">
                      <h5 className="section-title">
                        <i className="fas fa-heartbeat me-2"></i>Current Symptoms
                      </h5>
                      <p className="text-muted mb-3">Select any symptoms you're currently experiencing:</p>
                      
                      {/* Period-related validation error */}
                      {validationErrors.periodAge && (
                        <div className="validation-error">
                          <i className="fas fa-exclamation-circle me-2"></i>
                          {validationErrors.periodAge}
                        </div>
                      )}
                      
                      <div className="symptoms-grid">
                        {symptoms.map(symptom => (
                          <div 
                            key={symptom.id} 
                            className={`symptom-card ${formData.symptoms.includes(symptom.id) ? 'selected' : ''}`}
                            onClick={() => handleCheckboxChange('symptoms', symptom.id)}
                          >
                            <i className={`fas ${symptom.icon}`}></i>
                            <span>{symptom.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Dietary Preferences */}
                    <div className="form-section">
                      <h5 className="section-title">
                        <i className="fas fa-leaf me-2"></i>Dietary Preferences
                      </h5>
                      <div className="mb-3">
                        <label htmlFor="dietType" className="form-label">Diet Type</label>
                        <select 
                          className="form-select" 
                          name="dietaryPreferences"
                          value={formData.dietaryPreferences}
                          onChange={handleInputChange}
                        >
                          <option value="omnivore">Omnivore (No restrictions)</option>
                          <option value="vegetarian">Vegetarian</option>
                          <option value="vegan">Vegan</option>
                          <option value="keto">Keto</option>
                          <option value="paleo">Paleo</option>
                          <option value="mediterranean">Mediterranean</option>
                        </select>
                      </div>
                      <div className="mb-3">
                        <label htmlFor="allergies" className="form-label">Food Allergies/Intolerances</label>
                        <textarea 
                          className="form-control" 
                          name="allergies"
                          value={formData.allergies}
                          onChange={handleInputChange}
                          rows="3" 
                          placeholder="List any food allergies or intolerances (e.g., nuts, dairy, gluten)"
                        ></textarea>
                      </div>
                    </div>

                    {/* Health Goals */}
                    <div className="form-section">
                      <h5 className="section-title">
                        <i className="fas fa-target me-2"></i>Health Goals
                      </h5>
                      <div className="goals-grid">
                        {healthGoals.map(goal => (
                          <div 
                            key={goal.id} 
                            className={`goal-card ${formData.healthGoals.includes(goal.id) ? 'selected' : ''}`}
                            onClick={() => handleCheckboxChange('healthGoals', goal.id)}
                          >
                            <i className={`fas ${goal.icon}`}></i>
                            <span>{goal.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="text-center">
                      <button type="submit" className="btn btn-primary btn-lg" disabled={isLoading}>
                        {isLoading ? (
                          <>
                            <span className="spinner-border spinner-border-sm me-2"></span>
                            Creating Your Plan...
                          </>
                        ) : (
                          <>
                            <i className="fas fa-magic me-2"></i>
                            Generate My Diet Plan
                          </>
                        )}
                      </button>
                    </div>
                  </form>
                </div>
              ) : (
                // Diet Plan Results
                <div className="diet-results">
                  <div className="results-header text-center mb-4">
                    <h3 className="text-pink">Your Personalized Diet Plan</h3>
                    <p className="text-muted">Based on your health profile and goals</p>
                    
                    {/* Validation Warnings after plan generation */}
                    {Object.entries(validationWarnings).map(([key, message]) => message && (
                      <div key={key} className="validation-warning">
                        <i className="fas fa-exclamation-triangle me-2"></i>
                        {message}
                      </div>
                    ))}
                    
                    {/* Error Display */}
                    {error && (
                      <div className="alert alert-warning mt-3 mb-3" role="alert">
                        <i className="fas fa-exclamation-triangle me-2"></i>
                        <strong>Note:</strong> {error}
                        <br />
                        <small>Showing a basic plan instead. Please check your internet connection and try again for personalized recommendations.</small>
                      </div>
                    )}

                    {/* Source Information Box */}
                    <div className="source-info-box mt-3 mb-3" style={{
                      background: '#fce4ec', // Light pink background
                      border: '1px solid #f8bbd9', // Pink border
                      borderRadius: '8px',
                      padding: '12px',
                      fontSize: '14px',
                      display: 'inline-block'
                    }}>
                      <i className="fas fa-check-circle text-pink me-2"></i>
                      <strong>Data Source:</strong> {dietPlan?.source || 'Unknown'}
                      {(dietPlan?.source === 'Spoonacular API' || dietPlan?.source === 'Spoonacular Recipe API') && (
                        <span className="text-pink ms-2">
                        </span>
                      )}
                      {dietPlan?.source === 'Fallback Plan' && (
                        <span className="text-pink ms-2">
                          <i className="fas fa-heart me-1"></i>
                          Curated meal suggestions
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Daily Calories */}
                  <div className="calories-card mb-4">
                    <div className="text-center">
                      <h4>Daily Calorie Target</h4>
                      <div className="calorie-number">{dietPlan.dailyCalories}</div>
                      <p className="text-muted">calories per day</p>
                    </div>
                  </div>

                  {/* Recommendations */}
                  <div className="recommendations-section mb-4">
                    <h5><i className="fas fa-lightbulb me-2 text-pink"></i>Personalized Recommendations</h5>
                    <div className="row">
                      {dietPlan.recommendations.map((rec, index) => (
                        <div key={index} className="col-md-6 mb-3">
                          <div className="recommendation-card" style={{
                            border: '1px solid #e9ecef',
                            borderRadius: '10px',
                            padding: '20px',
                            background: 'linear-gradient(135deg, #fff 0%, #f8f9fa 100%)',
                            height: '100%'
                          }}>
                            <div className="d-flex align-items-start">
                              <i className={`fas ${rec.icon} fa-2x text-pink me-3`}></i>
                              <div className="flex-grow-1">
                                <h6 className="text-pink mb-2">{rec.title}</h6>
                                <p className="text-muted small mb-3">{rec.description}</p>
                                {rec.foods && (
                                  <div className="recommended-foods">
                                    <strong className="small text-dark">Key Foods:</strong>
                                    <div className="d-flex flex-wrap gap-1 mt-1">
                                      {rec.foods.map((food, foodIndex) => (
                                        <span 
                                          key={foodIndex} 
                                          className="badge"
                                          style={{
                                            backgroundColor: '#fce4ec',
                                            color: '#e91e63',
                                            fontSize: '10px',
                                            fontWeight: 'normal'
                                          }}
                                        >
                                          {food}
                                        </span>
                                      ))}
                                    </div>
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Meal Plan */}
                  <div className="meal-plan-section mb-4">
                    <h5><i className="fas fa-utensils me-2 text-pink"></i>
                      {dietPlan?.source === 'Spoonacular Recipe API' ? '2-Day Sample Meal Plan from Spoonacular' : 'Sample Meal Ideas'}
                    </h5>
                    {dietPlan?.source === 'Spoonacular Recipe API' && (
                      <p className="text-muted small mb-3">
                        <i className="fas fa-info-circle me-1"></i>
                        Sample meal plan for 2 days using real recipes from Spoonacular API
                      </p>
                    )}
                    
                    {/* Spoonacular API Format */}
                    {dietPlan.mealPlan?.week ? (
                      <div className="spoonacular-meal-plan">
                        {console.log('Meal plan week data:', dietPlan.mealPlan.week)}
                        {console.log('Full diet plan object:', dietPlan)}
                        {dietPlan.mealPlan.week.slice(0, 2).map((day, dayIndex) => {
                          console.log(`Day ${dayIndex + 1} data:`, day);
                          console.log(`Day ${dayIndex + 1} meals:`, day.meals);
                          return (
                          <div key={dayIndex} className="day-plan mb-4">
                            <h6 className="day-header text-pink">
                              <i className="fas fa-calendar-day me-2"></i>
                              {dayIndex === 0 ? 'Day 1 - Monday' : 'Day 2 - Tuesday'}
                            </h6>
                            <div className="row">
                              {day.meals && Array.isArray(day.meals) && day.meals.length > 0 ? day.meals.map((meal, mealIndex) => (
                                <div key={mealIndex} className="col-md-6 mb-4">
                                  <div className="meal-card-spoonacular" style={{
                                    border: 'none',
                                    borderRadius: '15px',
                                    padding: '25px',
                                    height: '100%',
                                    background: 'linear-gradient(135deg, #fff 0%, #f8f9fa 100%)',
                                    boxShadow: '0 4px 15px rgba(0, 0, 0, 0.08)',
                                    transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                    textShadow: 'none',
                                    filter: 'none',
                                    WebkitFilter: 'none',
                                    fontSmoothing: 'antialiased',
                                    WebkitFontSmoothing: 'antialiased',
                                    MozOsxFontSmoothing: 'grayscale'
                                  }}
                                  onMouseEnter={(e) => {
                                    e.target.style.transform = 'translateY(-2px)';
                                    e.target.style.boxShadow = '0 8px 25px rgba(0, 0, 0, 0.12)';
                                  }}
                                  onMouseLeave={(e) => {
                                    e.target.style.transform = 'translateY(0)';
                                    e.target.style.boxShadow = '0 4px 15px rgba(0, 0, 0, 0.08)';
                                  }}>
                                    
                                    <h5 className="meal-title text-dark mb-3 fw-bold" style={{
                                      textShadow: 'none',
                                      filter: 'none',
                                      WebkitFilter: 'none',
                                      fontSmoothing: 'antialiased',
                                      WebkitFontSmoothing: 'antialiased',
                                      MozOsxFontSmoothing: 'grayscale'
                                    }}>
                                      {meal.title || meal.details?.title || meal.slot || 'Recipe'}
                                    </h5>
                                    
                                    {/* Fallback format with meal options */}
                                    {meal.options && Array.isArray(meal.options) && (
                                      <div className="meal-options mb-3">
                                        <ul className="list-unstyled">
                                          {meal.options.slice(0, 3).map((option, idx) => (
                                            <li key={idx} className="text-muted small mb-1" style={{
                                              textShadow: 'none !important',
                                              filter: 'none !important',
                                              WebkitTextStroke: '0'
                                            }}>
                                              <i className="fas fa-utensils me-2 text-pink"></i>
                                              {option}
                                            </li>
                                          ))}
                                        </ul>
                                      </div>
                                    )}
                                    
                                    {/* Meal Type Icon */}
                                    <div className="meal-icon-header mb-3 text-center">
                                      <div className="meal-type-icon" style={{
                                        width: '60px',
                                        height: '60px',
                                        borderRadius: '50%',
                                        background: meal.slot === 'breakfast' ? 'linear-gradient(135deg, #ff9a9e 0%, #fecfef 100%)' :
                                                   meal.slot === 'lunch' ? 'linear-gradient(135deg, #a8edea 0%, #fed6e3 100%)' :
                                                   meal.slot === 'dinner' ? 'linear-gradient(135deg, #ffecd2 0%, #fcb69f 100%)' :
                                                   'linear-gradient(135deg, #e0c3fc 0%, #9bb5ff 100%)',
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        margin: '0 auto',
                                        fontSize: '24px',
                                        color: '#fff',
                                        textShadow: 'none'
                                      }}>
                                        {meal.slot === 'breakfast' ? '🍳' : 
                                         meal.slot === 'lunch' ? '🥗' :
                                         meal.slot === 'dinner' ? '🍽️' : '🥨'}
                                      </div>
                                      <small className="clean-text text-uppercase fw-bold mt-2 d-block" style={{
                                        letterSpacing: '1px',
                                        color: '#6c757d',
                                        textShadow: 'none !important',
                                        filter: 'none !important',
                                        WebkitTextStroke: '0',
                                        textDecoration: 'none'
                                      }}>
                                        {meal.slot}
                                      </small>
                                    </div>
                                    {/* Meal Description */}
                                    {meal.details?.description && (
                                      <p className="meal-description clean-text small mb-3" style={{
                                        fontStyle: 'italic',
                                        lineHeight: '1.4',
                                        color: '#6c757d',
                                        textShadow: 'none !important',
                                        filter: 'none !important',
                                        WebkitTextStroke: '0',
                                        textDecoration: 'none'
                                      }}>
                                        {meal.details.description}
                                      </p>
                                    )}

                                    {/* Ingredients List */}
                                    {meal.details?.ingredients && Array.isArray(meal.details.ingredients) && (
                                      <div className="ingredients-list mb-3">
                                        <h6 className="small fw-bold text-dark mb-2" style={{
                                          textShadow: 'none !important',
                                          filter: 'none !important',
                                          WebkitTextStroke: '0'
                                        }}>
                                          <i className="fas fa-list-ul me-1 text-pink"></i>
                                          Key Ingredients
                                        </h6>
                                        <div className="ingredients-tags">
                                          {meal.details.ingredients.slice(0, 4).map((ingredient, idx) => (
                                            <span 
                                              key={idx} 
                                              className="badge me-1 mb-1"
                                              style={{
                                                backgroundColor: '#f8f9fa',
                                                color: '#6c757d',
                                                fontSize: '0.75rem',
                                                fontWeight: 'normal',
                                                border: '1px solid #e9ecef',
                                                textShadow: 'none !important',
                                                filter: 'none !important',
                                                WebkitTextStroke: '0'
                                              }}
                                            >
                                              {ingredient}
                                            </span>
                                          ))}
                                        </div>
                                      </div>
                                    )}

                                    {/* Meal Info */}
                                    <div className="meal-info-row d-flex justify-content-between align-items-center mb-2">
                                      {meal.details?.readyInMinutes && (
                                        <span className="meal-time text-muted small" style={{
                                          textShadow: 'none !important',
                                          filter: 'none !important',
                                          WebkitTextStroke: '0'
                                        }}>
                                          <i className="fas fa-clock me-1 text-pink"></i>
                                          {meal.details.readyInMinutes} mins
                                        </span>
                                      )}
                                      {meal.details?.servings && (
                                        <span className="meal-servings text-muted small" style={{
                                          textShadow: 'none !important',
                                          filter: 'none !important',
                                          WebkitTextStroke: '0'
                                        }}>
                                          <i className="fas fa-users me-1 text-pink"></i>
                                          Serves {meal.details.servings}
                                        </span>
                                      )}
                                    </div>

                                    {/* Health Score */}
                                    {meal.details?.healthScore && (
                                      <div className="health-score mb-2">
                                        <small className="text-muted" style={{
                                          textShadow: 'none !important',
                                          filter: 'none !important',
                                          WebkitTextStroke: '0'
                                        }}>Health Score: </small>
                                        <span className="badge bg-success" style={{
                                          textShadow: 'none !important',
                                          filter: 'none !important',
                                          WebkitTextStroke: '0'
                                        }}>{meal.details.healthScore}/100</span>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              )) : (
                                <div className="col-12">
                                  <p className="text-muted" style={{
                                    textShadow: 'none !important',
                                    filter: 'none !important',
                                    WebkitTextStroke: '0'
                                  }}>No meals available for this day</p>
                                </div>
                              )}
                            </div>
                          </div>
                          );
                        })}
                      </div>
                    ) : (
                      /* Fallback Format */
                      <div className="row">
                        {Object.entries(dietPlan.mealPlan?.week?.[0]?.meals || {}).map(([mealType, meals]) => (
                          <div key={mealType} className="col-md-6 mb-4">
                            <div className="meal-card">
                              <h6 className="text-capitalize text-pink">{mealType}</h6>
                              <ul className="meal-list">
                                {(Array.isArray(meals) ? meals : [meals]).map((meal, index) => (
                                  <li key={index}>{meal}</li>
                                ))}
                              </ul>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Supplements */}
                  <div className="supplements-section mb-4">
                    <h5><i className="fas fa-pills me-2 text-pink"></i>Recommended Supplements</h5>
                    <div className="row">
                      {dietPlan.supplements.map((supplement, index) => (
                        <div key={index} className="col-md-6 mb-3">
                          <div className="supplement-card" style={{
                            border: '1px solid #e9ecef',
                            borderRadius: '10px',
                            padding: '18px',
                            background: 'linear-gradient(135deg, #fff 0%, #f8f9fa 100%)',
                            height: '100%'
                          }}>
                            <div className="d-flex align-items-start">
                              <i className="fas fa-capsules fa-2x text-pink me-3 mt-1"></i>
                              <div className="flex-grow-1">
                                <h6 className="text-pink mb-2">{supplement.name}</h6>
                                <div className="supplement-details">
                                  <p className="mb-2">
                                    <strong className="text-dark">Dosage:</strong> 
                                    <span className="text-muted ms-1">{supplement.dosage}</span>
                                  </p>
                                  {supplement.timing && (
                                    <p className="mb-2">
                                      <strong className="text-dark">Best Time:</strong> 
                                      <span className="text-muted ms-1">{supplement.timing}</span>
                                    </p>
                                  )}
                                  <p className="mb-2">
                                    <strong className="text-dark">Purpose:</strong> 
                                    <span className="text-muted ms-1">{supplement.reason}</span>
                                  </p>
                                  {supplement.note && (
                                    <div className="alert alert-light py-2 px-3 mb-0" style={{ fontSize: '12px' }}>
                                      <i className="fas fa-info-circle text-info me-1"></i>
                                      <strong>Note:</strong> {supplement.note}
                                    </div>
                                  )}
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="text-center">
                    <button 
                      className="btn btn-outline-primary me-3" 
                      onClick={() => setDietPlan(null)}
                    >
                      <i className="fas fa-arrow-left me-2"></i>
                      Create New Plan
                    </button>
                    <button className="btn btn-primary" onClick={downloadPDF}>
                      <i className="fas fa-download me-2"></i>
                      Download Plan
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </>
  )
}

export default DietPlanner
