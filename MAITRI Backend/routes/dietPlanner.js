const express = require('express');
const router = express.Router();
const spoonacularService = require('../services/spoonacularService');
const DietPlan = require('../models/DietPlan');
const { verifyToken } = require('../middleware/auth');

// Generate personalized recommendations
function generateRecommendations(formData) {
  const recommendations = [];
  
  // Weight management recommendations
  if (formData.healthSymptoms?.includes('weight-management') || formData.goals?.includes('weight-loss')) {
    recommendations.push({
      title: "Portion Control",
      description: "Focus on smaller, more frequent meals to boost metabolism and maintain energy levels throughout the day."
    });
    recommendations.push({
      title: "Hydration",
      description: "Drink plenty of water before meals to help with satiety and support your metabolism."
    });
  }
  
  // Energy and fatigue
  if (formData.healthSymptoms?.includes('fatigue') || formData.healthSymptoms?.includes('low-energy')) {
    recommendations.push({
      title: "Complex Carbohydrates",
      description: "Include whole grains, quinoa, and sweet potatoes for sustained energy release."
    });
    recommendations.push({
      title: "Iron-Rich Foods",
      description: "Incorporate spinach, legumes, and lean meats to combat fatigue and boost energy."
    });
  }
  
  // Digestive health
  if (formData.healthSymptoms?.includes('digestive-issues') || formData.healthSymptoms?.includes('bloating')) {
    recommendations.push({
      title: "Fiber Intake",
      description: "Gradually increase fiber intake with fruits, vegetables, and whole grains for better digestion."
    });
    recommendations.push({
      title: "Probiotics",
      description: "Include yogurt, kefir, and fermented foods to support healthy gut bacteria."
    });
  }
  
  // Stress and anxiety
  if (formData.healthSymptoms?.includes('stress') || formData.healthSymptoms?.includes('anxiety')) {
    recommendations.push({
      title: "Omega-3 Fatty Acids",
      description: "Include fatty fish, walnuts, and flaxseeds to support brain health and reduce stress."
    });
    recommendations.push({
      title: "Magnesium-Rich Foods",
      description: "Consume dark leafy greens, nuts, and seeds to help with relaxation and stress management."
    });
  }
  
  // Default recommendations if no specific symptoms
  if (recommendations.length === 0) {
    recommendations.push(
      {
        title: "Balanced Nutrition",
        description: "Maintain a balanced diet with a variety of colorful fruits and vegetables for optimal health."
      },
      {
        title: "Regular Meal Timing",
        description: "Eat regular meals and snacks to maintain stable blood sugar and energy levels."
      }
    );
  }
  
  return recommendations;
}

// Generate supplement suggestions
function generateSupplements(formData) {
  const supplements = [];
  
  // Basic supplements for most people
  supplements.push({
    name: "Multivitamin",
    dosage: "1 tablet daily",
    reason: "Fills nutritional gaps and supports overall health",
    timing: "With breakfast"
  });
  
  // Age-based recommendations
  const age = parseInt(formData.age);
  if (age > 50) {
    supplements.push({
      name: "Vitamin D3",
      dosage: "1000-2000 IU daily",
      reason: "Supports bone health and immune function",
      timing: "With a meal containing fat"
    });
  }
  
  // Activity-based recommendations
  if (formData.activityLevel === 'active' || formData.activityLevel === 'very-active') {
    supplements.push({
      name: "Protein Powder",
      dosage: "1-2 scoops post-workout",
      reason: "Supports muscle recovery and growth",
      timing: "Within 30 minutes after exercise"
    });
  }
  
  // Health symptom-based recommendations
  if (formData.healthSymptoms?.includes('fatigue') || formData.healthSymptoms?.includes('low-energy')) {
    supplements.push({
      name: "B-Complex",
      dosage: "1 capsule daily",
      reason: "Supports energy metabolism and reduces fatigue",
      timing: "With breakfast"
    });
  }
  
  if (formData.healthSymptoms?.includes('stress') || formData.healthSymptoms?.includes('anxiety')) {
    supplements.push({
      name: "Magnesium Glycinate",
      dosage: "200-400mg daily",
      reason: "Promotes relaxation and supports sleep quality",
      timing: "Before bedtime"
    });
  }
  
  // Dietary restriction-based recommendations
  if (formData.dietaryPreferences === 'vegan' || formData.dietaryPreferences === 'vegetarian') {
    supplements.push({
      name: "Vitamin B12",
      dosage: "250-500 mcg daily",
      reason: "Essential for energy and nervous system health",
      timing: "With any meal"
    });
  }
  
  // Limit to 5-6 supplements max
  return supplements.slice(0, 6);
}

// POST /api/diet-planner/generate
// Generate a complete diet plan
router.post('/generate', async (req, res) => {
  try {
    console.log('🎯 Diet plan generation request received');
    console.log('📋 Request body:', req.body);
    
    const formData = req.body;
    
    // Validate required fields
    if (!formData.age || !formData.weight || !formData.height || !formData.activityLevel) {
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: age, weight, height, or activityLevel'
      });
    }
    
    // Generate meal plan using Spoonacular API
    const mealPlan = await spoonacularService.generateMealPlan(formData);
    
    // Generate recommendations and supplements
    const recommendations = generateRecommendations(formData);
    const supplements = generateSupplements(formData);
    
    // Calculate daily calories
    const dailyCalories = spoonacularService.calculateCalories(
      parseInt(formData.age),
      parseInt(formData.weight),
      parseInt(formData.height),
      formData.activityLevel
    );
    
    const dietPlan = {
      dailyCalories,
      recommendations,
      supplements,
      mealPlan,
      source: 'Spoonacular Recipe API',
      generated: new Date().toISOString()
    };
    
    console.log('✅ Diet plan generated successfully');
    
    res.json({
      success: true,
      data: dietPlan
    });
    
  } catch (error) {
    console.error('❌ Error generating diet plan:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to generate diet plan. Please try again later.',
      error: error.message
    });
  }
});

// GET /api/diet-planner/test
// Test endpoint to verify the service is working
router.get('/test', async (req, res) => {
  try {
    console.log('🧪 Testing Spoonacular API connectivity...');
    
    const testData = {
      age: 25,
      weight: 70,
      height: 170,
      activityLevel: 'moderate',
      dietaryPreferences: '',
      allergies: []
    };
    
    const result = await spoonacularService.generateMealPlan(testData);
    
    res.json({
      success: true,
      message: 'Diet planner service is working correctly',
      sampleData: {
        totalDays: result.week.length,
        totalMeals: result.week.reduce((sum, day) => sum + day.meals.length, 0),
        dailyCalories: result.totalCalories
      }
    });
    
  } catch (error) {
    console.error('❌ Test failed:', error);
    
    res.status(500).json({
      success: false,
      message: 'Diet planner service test failed',
      error: error.message
    });
  }
});

// POST /api/diet-planner/save
// Save diet plan to database (requires authentication)
router.post('/save', verifyToken, async (req, res) => {
  try {
    console.log('💾 === SAVE DIET PLAN REQUEST ===');
    console.log('User ID:', req.user.userId);
    console.log('Request body keys:', Object.keys(req.body));
    console.log('Full diet plan data:', JSON.stringify(req.body, null, 2));
    
    const userId = req.user.userId;
    const dietPlanData = req.body;
    
    // Validate required fields
    if (!dietPlanData.age || !dietPlanData.weight || !dietPlanData.height || !dietPlanData.activityLevel) {
      console.log('❌ Validation failed - Missing fields:', {
        age: !!dietPlanData.age,
        weight: !!dietPlanData.weight,
        height: !!dietPlanData.height,
        activityLevel: !!dietPlanData.activityLevel
      });
      return res.status(400).json({
        success: false,
        message: 'Missing required fields: age, weight, height, or activityLevel'
      });
    }
    
    console.log('✅ Validation passed, calling DietPlan.saveOrUpdate...');
    
    // Save diet plan
    const savedPlan = await DietPlan.saveOrUpdate(userId, dietPlanData);
    
    console.log('✅ Diet plan saved successfully!');
    console.log('Saved plan ID:', savedPlan.id);
    console.log('Saved plan user_id:', savedPlan.user_id);
    console.log('=================================');
    
    res.json({
      success: true,
      message: 'Diet plan saved successfully',
      data: savedPlan
    });
    
  } catch (error) {
    console.error('❌ Error saving diet plan:', error);
    console.error('Error stack:', error.stack);
    
    res.status(500).json({
      success: false,
      message: 'Failed to save diet plan',
      error: error.message
    });
  }
});

// GET /api/diet-planner/my-plan
// Get user's diet plan (requires authentication)
router.get('/my-plan', verifyToken, async (req, res) => {
  try {
    console.log('📖 Fetching diet plan for user:', req.user.userId);
    
    const userId = req.user.userId;
    const dietPlan = await DietPlan.getByUserId(userId);
    
    if (!dietPlan) {
      return res.status(404).json({
        success: false,
        message: 'No diet plan found'
      });
    }
    
    console.log('✅ Diet plan found:', dietPlan.id);
    
    res.json({
      success: true,
      data: dietPlan
    });
    
  } catch (error) {
    console.error('❌ Error fetching diet plan:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to fetch diet plan',
      error: error.message
    });
  }
});

// DELETE /api/diet-planner/delete
// Delete user's diet plan (requires authentication)
router.delete('/delete', verifyToken, async (req, res) => {
  try {
    console.log('🗑️ Deleting diet plan for user:', req.user.userId);
    
    const userId = req.user.userId;
    const deletedPlan = await DietPlan.delete(userId);
    
    if (!deletedPlan) {
      return res.status(404).json({
        success: false,
        message: 'No diet plan found to delete'
      });
    }
    
    console.log('✅ Diet plan deleted successfully');
    
    res.json({
      success: true,
      message: 'Diet plan deleted successfully'
    });
    
  } catch (error) {
    console.error('❌ Error deleting diet plan:', error);
    
    res.status(500).json({
      success: false,
      message: 'Failed to delete diet plan',
      error: error.message
    });
  }
});

module.exports = router;