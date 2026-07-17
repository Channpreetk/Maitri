import React, { useState, useEffect } from 'react';
import { useUser } from '../context/UserContext';
import { useError } from '../context/ErrorContext';
import { useNavigate } from 'react-router-dom';
import ApiService from '../services/api';
import appointmentApiService, { setTokenExpirationCallback as setAppointmentTokenCallback } from '../services/appointmentApi';
import DietPlannerApiService, { setTokenExpirationCallback as setDietTokenCallback } from '../services/dietPlannerApi';
import jsPDF from 'jspdf';
import PeriodTracker from './PeriodTracker';

const Profile = () => {
  console.log('🔵 Profile component is rendering...');
  
  const { user, logout, isAuthenticated, updateUser, token, initialLoading } = useUser();
  const { showError, showSuccess } = useError();
  
  console.log('🔍 Profile - Auth State:', {
    isAuthenticated,
    initialLoading,
    hasUser: !!user,
    userName: user?.name,
    hasToken: !!token
  });
  
  const navigate = useNavigate();
  const [userProfile, setUserProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editForm, setEditForm] = useState({
    name: '',
    age: ''
  });
  const [editLoading, setEditLoading] = useState(false);
  const [editError, setEditError] = useState('');
  const [editSuccess, setEditSuccess] = useState('');
  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentFilter, setAppointmentFilter] = useState('upcoming'); // 'upcoming' or 'history'
  const [dietPlan, setDietPlan] = useState(null);
  const [dietPlanLoading, setDietPlanLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('period'); // 'period' or 'diet'
  const [isSliding, setIsSliding] = useState(false);

  useEffect(() => {
    console.log('🎯 First useEffect triggered', { initialLoading, isAuthenticated, hasUser: !!user });
    
    // Set up token expiration callbacks for API services
    const handleTokenExpiration = (message) => {
      showError(message, 'token-expired', true);
    };
    setAppointmentTokenCallback(handleTokenExpiration);
    setDietTokenCallback(handleTokenExpiration);
    
    // Wait for initial loading to complete before checking authentication
    if (initialLoading) {
      console.log('⏳ Still loading initial state...');
      return;
    }
    
    if (!isAuthenticated) {
      console.log('❌ Not authenticated, redirecting to login...');
      navigate('/login');
      return;
    }

    console.log('✅ Authenticated, fetching profile...');
    // Fetch user profile data
    fetchUserProfile();
    
    // Initialize edit form with current user data
    if (user) {
      setEditForm({
        name: user.name || '',
        age: user.age ? String(user.age) : ''
      });
    }
  }, [initialLoading, isAuthenticated, navigate, user, showError]);

  const fetchUserProfile = async () => {
    try {
      console.log('🔍 fetchUserProfile called');
      console.log('User from context:', user);
      
      // Since user data is already available from UserContext, use it directly
      if (user) {
        console.log('✅ User data available, setting profile...');
        console.log('User data:', JSON.stringify(user, null, 2));
        setUserProfile(user);
        setLoading(false);
      } else {
        console.warn('⚠️ No user data available from context');
        // Even if no user, set loading to false to avoid infinite spinner
        setLoading(false);
      }
    } catch (error) {
      console.error('❌ Error in fetchUserProfile:', error);
      setLoading(false);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const handleEditProfile = () => {
    console.log('Current user data:', JSON.stringify(user, null, 2)); // Debug log
    setShowEditModal(true);
    setEditError('');
    setEditSuccess('');
    // Reset form with current user data
    const formData = {
      name: user?.name || '',
      age: user?.age ? String(user.age) : ''
    };
    console.log('Setting edit form data:', JSON.stringify(formData, null, 2)); // Debug log
    setEditForm(formData);
  };

  const handleCloseModal = () => {
    setShowEditModal(false);
    setEditError('');
    setEditSuccess('');
  };

  const handleEditFormChange = (e) => {
    const { name, value } = e.target;
    console.log('Form field changed:', name, '=', value); // Debug log
    setEditForm(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleSaveChanges = async (e) => {
    e.preventDefault();
    
    // Validation
    if (!editForm.name.trim()) {
      setEditError('Name is required');
      return;
    }
    
    if (editForm.name.trim().length < 2) {
      setEditError('Name must be at least 2 characters');
      return;
    }

    if (editForm.age && (isNaN(editForm.age) || editForm.age < 1 || editForm.age > 120)) {
      setEditError('Please enter a valid age between 1 and 120');
      return;
    }

    setEditLoading(true);
    setEditError('');
    setEditSuccess('');

    try {
      const updateData = {
        name: editForm.name ? editForm.name.trim() : '',
        age: editForm.age ? parseInt(editForm.age) : null
      };

      console.log('=== PROFILE UPDATE DEBUG ===');
      console.log('Raw form data:', editForm);
      console.log('Form name field:', `"${editForm.name}"`);
      console.log('Form name length:', editForm.name ? editForm.name.length : 'undefined');
      console.log('Processed update data:', updateData);
      console.log('Update data name:', `"${updateData.name}"`);
      console.log('Update data name length:', updateData.name ? updateData.name.length : 'undefined');
      console.log('===========================');

      // Additional validation before sending
      if (!updateData.name || updateData.name.length < 2) {
        setEditError('Name field appears to be empty or too short. Please check the form.');
        return;
      }

      // Call API to update profile
      const response = await ApiService.updateProfile(updateData, token);
      
      if (response.success) {
        // Update user context with new data
        updateUser(updateData);
        
        // Update local profile state
        setUserProfile(prev => ({
          ...prev,
          ...updateData
        }));
        
        setEditSuccess('Profile updated successfully!');
        
        // Close modal after 1.5 seconds
        setTimeout(() => {
          setShowEditModal(false);
        }, 1500);
      }
    } catch (error) {
      console.error('Profile update error:', error);
      setEditError(error.message || 'Failed to update profile. Please try again.');
    } finally {
      setEditLoading(false);
    }
  };

  const handleFindDoctors = () => {
    navigate('/doctors');
  };

  // Fetch user appointments
  const fetchAppointments = async () => {
    try {
      setAppointmentsLoading(true);
      
      // Fetch based on current filter - use specific endpoints for proper limits
      let response;
      if (appointmentFilter === 'upcoming') {
        response = await appointmentApiService.getUpcomingAppointments();
      } else {
        response = await appointmentApiService.getAppointmentHistory();
      }
      
      if (response.success) {
        setAppointments(response.appointments || []);
      } else {
        console.error('Failed to fetch appointments:', response.message);
        setAppointments([]);
      }
    } catch (error) {
      console.error('Error fetching appointments:', error);
      setAppointments([]);
    } finally {
      setAppointmentsLoading(false);
    }
  };

  // Cancel appointment
  const handleCancelAppointment = async (appointmentId) => {
    if (!window.confirm('Are you sure you want to cancel this appointment?')) {
      return;
    }

    try {
      const response = await appointmentApiService.cancelAppointment(appointmentId);
      
      if (response.success) {
        showSuccess('Appointment cancelled successfully!');
        fetchAppointments(); // Refresh appointments list
      } else {
        showError('Failed to cancel appointment: ' + response.message);
      }
    } catch (error) {
      console.error('Error cancelling appointment:', error);
      showError('Failed to cancel appointment: ' + error.message);
    }
  };

  // Fetch diet plan
  const fetchDietPlan = async () => {
    try {
      setDietPlanLoading(true);
      console.log('📖 === FETCHING DIET PLAN ===');
      console.log('Calling DietPlannerApiService.getMyDietPlan()...');
      
      const plan = await DietPlannerApiService.getMyDietPlan();
      
      console.log('Raw plan data from API:', plan);
      console.log('Plan exists:', !!plan);
      
      if (plan) {
        console.log('✅ Diet plan loaded successfully!');
        console.log('Plan structure:', {
          hasCalories: !!plan.calories_per_day,
          hasWeight: !!plan.weight,
          hasHeight: !!plan.height,
          hasActivityLevel: !!plan.activity_level,
          hasPlanContent: !!plan.plan_content,
          planContentType: typeof plan.plan_content
        });
        
        // Parse plan_content if it's a string
        let parsedContent = plan.plan_content;
        if (typeof plan.plan_content === 'string') {
          console.log('Parsing plan_content from string...');
          parsedContent = JSON.parse(plan.plan_content);
        }
        
        console.log('Parsed content:', parsedContent);
        
        // Parse JSON string fields if needed
        let healthGoals = plan.health_goals || plan.healthGoals || [];
        if (typeof healthGoals === 'string') {
          try {
            healthGoals = JSON.parse(healthGoals);
          } catch (e) {
            console.warn('Failed to parse health_goals:', e);
            healthGoals = [];
          }
        }
        
        let symptoms = plan.symptoms || [];
        if (typeof symptoms === 'string') {
          try {
            symptoms = JSON.parse(symptoms);
          } catch (e) {
            console.warn('Failed to parse symptoms:', e);
            symptoms = [];
          }
        }
        
        console.log('Parsed healthGoals:', healthGoals);
        console.log('Parsed symptoms:', symptoms);
        
        // Transform PostgreSQL data to match UI format
        const transformedPlan = {
          dailyCalories: plan.calories_per_day || plan.daily_calories || parsedContent?.dailyCalories || 'N/A',
          weight: plan.weight ? `${plan.weight}kg` : 'N/A',
          height: plan.height ? `${plan.height}cm` : 'N/A',
          activityLevel: plan.activity_level || 'Not specified',
          healthGoals: Array.isArray(healthGoals) ? healthGoals : [],
          symptoms: Array.isArray(symptoms) ? symptoms : [],
          generatedOn: new Date(plan.updated_at || plan.created_at).toLocaleDateString(),
          mealPlan: parsedContent?.mealPlan || plan.mealPlan || {},
          supplements: parsedContent?.supplements || plan.supplements || [],
          recommendations: parsedContent?.recommendations || plan.recommendations || [],
          source: parsedContent?.source || 'Database',
          formData: {
            age: plan.age,
            weight: plan.weight,
            height: plan.height,
            activityLevel: plan.activity_level,
            symptoms: symptoms,
            healthGoals: healthGoals,
            allergies: plan.allergies || '',
            dietaryPreferences: plan.dietary_preferences || ''
          }
        };
        
        console.log('Transformed plan for UI:', transformedPlan);
        setDietPlan(transformedPlan);
        console.log('✅ Diet plan state updated!');
      } else {
        console.log('ℹ️ No diet plan found');
        setDietPlan(null);
      }
    } catch (error) {
      console.error('❌ Error fetching diet plan:', error);
      console.error('Error details:', error.message);
      setDietPlan(null);
    } finally {
      setDietPlanLoading(false);
      console.log('=== FETCH DIET PLAN COMPLETE ===');
    }
  };

  // Handle tab switching with animation
  const handleTabSwitch = (tab) => {
    if (tab === activeTab || isSliding) return;
    
    setIsSliding(true);
    setActiveTab(tab);
    
    // Reset sliding state after animation completes
    setTimeout(() => {
      setIsSliding(false);
    }, 300);
  };

  // Load data when component mounts
  useEffect(() => {
    if (isAuthenticated) {
      fetchDietPlan();
    }
  }, [isAuthenticated]);

  // Separate useEffect for appointments that depends on filter
  useEffect(() => {
    if (isAuthenticated) {
      fetchAppointments();
    }
  }, [isAuthenticated, appointmentFilter]);

  // Delete diet plan
  const handleDeleteDietPlan = async () => {
    if (!window.confirm('Are you sure you want to delete your diet plan? This action cannot be undone.')) {
      return;
    }

    try {
      await DietPlannerApiService.deleteDietPlan();
      setDietPlan(null);
      showSuccess('Diet plan deleted successfully!');
    } catch (error) {
      console.error('Error deleting diet plan:', error);
      showError('Failed to delete diet plan: ' + error.message);
    }
  };

  // Download diet plan as PDF
  const handleDownloadPDF = () => {
    if (!dietPlan) {
      showError('No diet plan available to download', 'warning');
      return;
    }

    // Ensure formData exists with defaults
    const formData = dietPlan.formData || {
      age: dietPlan.age || 'N/A',
      weight: dietPlan.weight ? dietPlan.weight.replace('kg', '') : 'N/A',
      height: dietPlan.height ? dietPlan.height.replace('cm', '') : 'N/A',
      activityLevel: dietPlan.activityLevel || 'Not specified',
      symptoms: dietPlan.symptoms || [],
      healthGoals: dietPlan.healthGoals || [],
      allergies: '',
      dietaryPreferences: ''
    };

    try {
      const doc = new jsPDF();
      
      // Set up fonts and colors - PINK THEME
      const primaryColor = [233, 30, 99]; // Pink color for headings
      const textColor = [44, 62, 80]; // Dark text color
      
      let yPosition = 20;
      const lineHeight = 6;
      const pageWidth = doc.internal.pageSize.width;
      const leftMargin = 20;
      const rightMargin = 20;
      const contentWidth = pageWidth - leftMargin - rightMargin;

      // Helper function to add text with word wrapping
      const addWrappedText = (text, x, y, maxWidth, fontSize = 10, color = textColor) => {
        doc.setFontSize(fontSize);
        doc.setTextColor(...color);
        const lines = doc.splitTextToSize(text, maxWidth);
        lines.forEach((line, index) => {
          if (y + (index * lineHeight) > 280) {
            doc.addPage();
            y = 20;
          }
          doc.text(line, x, y + (index * lineHeight));
        });
        return y + (lines.length * lineHeight);
      };

      // Helper function to add section header
      const addSectionHeader = (title, y) => {
        if (y > 270) {
          doc.addPage();
          y = 20;
        }
        doc.setFontSize(14);
        doc.setTextColor(...primaryColor);
        doc.setFont(undefined, 'bold');
        doc.text(title, leftMargin, y);
        doc.setFont(undefined, 'normal');
        return y + 10;
      };

      // Title - PINK
      doc.setFontSize(20);
      doc.setTextColor(...primaryColor);
      doc.setFont(undefined, 'bold');
      doc.text('MAITRI PERSONALIZED DIET PLAN', leftMargin, yPosition);
      yPosition += 15;

      yPosition += 5;

      // Daily Calorie Target - PINK
      yPosition = addSectionHeader('DAILY CALORIE TARGET', yPosition);
      yPosition = addWrappedText(`${dietPlan.dailyCalories} calories per day`, leftMargin, yPosition, contentWidth, 12, primaryColor);
      yPosition += 10;

      // Personal Information
      yPosition = addSectionHeader('PERSONAL INFORMATION', yPosition);
      const personalInfo = [
        `Age: ${formData.age} years`,
        `Weight: ${formData.weight} kg`,
        `Height: ${formData.height} cm`,
        `Activity Level: ${formData.activityLevel ? (formData.activityLevel.charAt(0).toUpperCase() + formData.activityLevel.slice(1)) : 'Not specified'}`
      ];
      personalInfo.forEach(info => {
        yPosition = addWrappedText(`• ${info}`, leftMargin, yPosition, contentWidth);
        yPosition += 2;
      });
      yPosition += 5;

      // Selected Symptoms
      yPosition = addSectionHeader('SELECTED SYMPTOMS', yPosition);
      if (dietPlan.symptoms && dietPlan.symptoms.length > 0) {
        dietPlan.symptoms.forEach(symptom => {
          yPosition = addWrappedText(`• ${symptom}`, leftMargin, yPosition, contentWidth);
          yPosition += 2;
        });
      } else {
        yPosition = addWrappedText('• None selected', leftMargin, yPosition, contentWidth);
      }
      yPosition += 5;

      // Health Goals
      yPosition = addSectionHeader('HEALTH GOALS', yPosition);
      if (dietPlan.healthGoals && dietPlan.healthGoals.length > 0) {
        dietPlan.healthGoals.forEach(goal => {
          yPosition = addWrappedText(`• ${goal}`, leftMargin, yPosition, contentWidth);
          yPosition += 2;
        });
      } else {
        yPosition = addWrappedText('• None selected', leftMargin, yPosition, contentWidth);
      }
      yPosition += 5;

      // Dietary Preferences
      yPosition = addSectionHeader('DIETARY PREFERENCES', yPosition);
      yPosition = addWrappedText(`Diet Type: ${formData.dietaryPreferences ? (formData.dietaryPreferences.charAt(0).toUpperCase() + formData.dietaryPreferences.slice(1)) : 'Not specified'}`, leftMargin, yPosition, contentWidth);
      yPosition += 2;
      yPosition = addWrappedText(`Allergies/Intolerances: ${formData.allergies || 'None specified'}`, leftMargin, yPosition, contentWidth);
      yPosition += 5;

      // Data Source Information
      yPosition = addSectionHeader('PLAN INFORMATION', yPosition);
      yPosition = addWrappedText(`Data Source: ${dietPlan.source || 'Database'}`, leftMargin, yPosition, contentWidth);
      yPosition += 2;
      if (dietPlan.source === 'Spoonacular API') {
        yPosition = addWrappedText('• Meal plans powered by professional nutrition database', leftMargin, yPosition, contentWidth, 9, [100, 100, 100]);
        yPosition += 2;
        yPosition = addWrappedText('• Recipes include detailed nutritional information and cooking instructions', leftMargin, yPosition, contentWidth, 9, [100, 100, 100]);
      } else if (dietPlan.source === 'Fallback Plan') {
        yPosition = addWrappedText('• Basic meal suggestions (API was unavailable)', leftMargin, yPosition, contentWidth, 9, [100, 100, 100]);
      }
      yPosition += 8;

      // Personalized Recommendations
      if (dietPlan.recommendations && dietPlan.recommendations.length > 0) {
        yPosition = addSectionHeader('PERSONALIZED RECOMMENDATIONS', yPosition);
        dietPlan.recommendations.forEach((rec, index) => {
          if (typeof rec === 'object' && rec.title) {
            yPosition = addWrappedText(`${index + 1}. ${rec.title}`, leftMargin, yPosition, contentWidth, 11, primaryColor);
            yPosition += 2;
            yPosition = addWrappedText(`   ${rec.description}`, leftMargin, yPosition, contentWidth);
            yPosition += 2;
            if (rec.foods && Array.isArray(rec.foods)) {
              yPosition = addWrappedText(`   Key Foods: ${rec.foods.join(', ')}`, leftMargin, yPosition, contentWidth, 9, [100, 100, 100]);
              yPosition += 2;
            }
          } else if (typeof rec === 'string') {
            yPosition = addWrappedText(`${index + 1}. ${rec}`, leftMargin, yPosition, contentWidth);
            yPosition += 2;
          }
          yPosition += 3;
        });
      }

      // Sample Meal Plan
      if (dietPlan.mealPlan && Object.keys(dietPlan.mealPlan).length > 0) {
        yPosition = addSectionHeader('SAMPLE MEAL PLAN', yPosition);
        
        if (dietPlan.mealPlan.week && Array.isArray(dietPlan.mealPlan.week)) {
          dietPlan.mealPlan.week.forEach((day, dayIndex) => {
            yPosition = addWrappedText(`DAY ${day.day || dayIndex + 1}:`, leftMargin, yPosition, contentWidth, 12, primaryColor);
            yPosition += 5;
            
            if (day.meals && Array.isArray(day.meals)) {
              day.meals.forEach(meal => {
                const mealTitle = meal.title || meal.slot || 'Meal';
                yPosition = addWrappedText(`${mealTitle.toUpperCase()}:`, leftMargin + 10, yPosition, contentWidth - 10, 10, primaryColor);
                yPosition += 2;
                
                if (meal.options && Array.isArray(meal.options)) {
                  meal.options.slice(0, 2).forEach(option => {
                    yPosition = addWrappedText(`• ${option}`, leftMargin + 15, yPosition, contentWidth - 15);
                    yPosition += 2;
                  });
                } else if (meal.details && meal.details.title) {
                  yPosition = addWrappedText(`• ${meal.details.title}`, leftMargin + 15, yPosition, contentWidth - 15);
                  yPosition += 2;
                  if (meal.details.readyInMinutes) {
                    yPosition = addWrappedText(`  Ready in: ${meal.details.readyInMinutes} minutes`, leftMargin + 15, yPosition, contentWidth - 15, 9, [100, 100, 100]);
                    yPosition += 2;
                  }
                } else {
                  yPosition = addWrappedText(`• ${mealTitle}`, leftMargin + 15, yPosition, contentWidth - 15);
                  yPosition += 2;
                }
                yPosition += 2;
              });
            }
            yPosition += 5;
          });
        } else {
          yPosition = addWrappedText('Meal plan details not available. Please regenerate your diet plan.', leftMargin, yPosition, contentWidth);
          yPosition += 10;
        }
      }

      // Recommended Supplements
      if (dietPlan.supplements && dietPlan.supplements.length > 0) {
        yPosition = addSectionHeader('RECOMMENDED SUPPLEMENTS', yPosition);
        dietPlan.supplements.forEach((supplement, index) => {
          if (typeof supplement === 'object') {
            yPosition = addWrappedText(`• ${supplement.name}`, leftMargin, yPosition, contentWidth, 11, primaryColor);
            yPosition += 2;
            if (supplement.dosage) {
              yPosition = addWrappedText(`  Dosage: ${supplement.dosage}`, leftMargin, yPosition, contentWidth);
              yPosition += 2;
            }
            if (supplement.timing) {
              yPosition = addWrappedText(`  Best Time: ${supplement.timing}`, leftMargin, yPosition, contentWidth);
              yPosition += 2;
            }
            if (supplement.reason) {
              yPosition = addWrappedText(`  Purpose: ${supplement.reason}`, leftMargin, yPosition, contentWidth);
              yPosition += 2;
            }
            yPosition += 3;
          }
        });
      }

      // Important Notes
      if (yPosition > 230) {
        doc.addPage();
        yPosition = 20;
      }
      yPosition = addSectionHeader('IMPORTANT NOTES', yPosition);
      const notes = [
        'This diet plan is generated based on the information you provided',
        'Consult with healthcare providers before making significant dietary changes',
        'Individual nutritional needs may vary',
        'Monitor your body\'s response and adjust as needed'
      ];
      notes.forEach(note => {
        yPosition = addWrappedText(`• ${note}`, leftMargin, yPosition, contentWidth);
        yPosition += 2;
      });
      yPosition += 10;

      // Footer
      doc.setFontSize(10);
      doc.setTextColor(100, 100, 100);
      doc.text(`Generated by Maitri Health Platform`, leftMargin, yPosition);
      doc.text(`${dietPlan.generatedOn}`, pageWidth - rightMargin, yPosition, { align: 'right' });

      // Save the PDF
      const fileName = `Maitri_Diet_Plan_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);
    } catch (error) {
      console.error('Error generating PDF:', error);
      showError('Failed to generate PDF: ' + error.message);
    }
  };

  // Show loading screen while checking authentication from localStorage
  if (initialLoading) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="d-flex justify-content-center">
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">Loading...</span>
          </div>
        </div>
      </div>
    );
  }

  if (!userProfile) {
    return (
      <div className="container" style={{ paddingTop: '100px' }}>
        <div className="alert alert-danger">
          Failed to load profile. Please try again.
        </div>
      </div>
    );
  }

  // Get first letter of name for avatar
  const getInitials = (name) => {
    return name ? name.charAt(0).toUpperCase() : 'U';
  };

  // Format appointment date
  const formatAppointmentDate = (dateStr) => {
    try {
      if (!dateStr) return 'No date';
      
      // If dateStr is already a Date object
      if (dateStr instanceof Date) {
        return dateStr.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short', 
          day: 'numeric',
          year: 'numeric'
        });
      }
      
      // If dateStr is a string, parse it
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        return 'Invalid date';
      }
      
      return date.toLocaleDateString('en-US', {
        weekday: 'short',
        month: 'short', 
        day: 'numeric',
        year: 'numeric'
      });
    } catch (error) {
      console.error('Error formatting date:', error);
      return 'Invalid date';
    }
  };

  // Get doctor image based on doctor name
  const getDoctorImage = (doctorName) => {
    const doctorImages = {
      'Dr. Maitri Sharma': '/dist/Maitri.jpg',
      'Dr. Rajesh Kumar': '/dist/Rajesh.jpg',
      'Dr. Anita Patel': '/dist/Anita.jpg',
      'Dr. Amit Singh': '/dist/Amit.jpg',
      'Dr. Kavitha Reddy': '/dist/Kavitha.jpg',
      'Dr. Suresh Patel': '/dist/Suresh.jpg',
      'Dr. Meera Singh': '/dist/Meera.jpg',
      'Dr. Vikram Joshi': '/dist/Vikram.jpg',
      'Dr. Rashni Gupta': '/dist/Rashni.jpg',
      'Dr. Arjun Reddy': '/dist/Arjun.jpg',
      'Dr. Sunita Joshi': '/dist/Sunita.jpg',
      'Dr. Kiran Sharma': '/dist/Kiran.jpg'
    };
    return doctorImages[doctorName] || null;
  };

  return (
    <div className="container-fluid" style={{ backgroundColor: '#f5f7fa', minHeight: '100vh', paddingTop: '80px', paddingBottom: '40px' }}>
      <div className="container" style={{ maxWidth: '1400px' }}>
        
        {/* User Profile Card */}
        <div className="card mb-4 mt-4" style={{ borderRadius: '15px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.08)', backgroundColor: '#ffffff' }}>
          <div className="card-body p-4">
            <div className="row align-items-center">
              {/* Left Section - Avatar and Name */}
              <div className="col-md-3 text-center">
                <div className="mb-3">
                  <div 
                    className="d-flex align-items-center justify-content-center mx-auto"
                    style={{
                      width: '120px',
                      height: '120px',
                      backgroundColor: '#f8bbd9',
                      borderRadius: '50%',
                      fontSize: '48px',
                      fontWeight: '700',
                      color: '#ffffff',
                      boxShadow: '0 4px 15px rgba(233, 30, 99, 0.2)'
                    }}
                  >
                    {getInitials(userProfile.name)}
                  </div>
                </div>
                <h4 className="mb-0" style={{ 
                  fontWeight: '600', 
                  color: '#2d3748',
                  fontSize: '24px' 
                }}>
                  {userProfile.name}
                </h4>
              </div>

              {/* Middle Section - Contact Information */}
              <div className="col-md-5">
                <h6 style={{ 
                  color: '#e91e63', 
                  fontWeight: '600',
                  fontSize: '16px',
                  marginBottom: '20px'
                }}>
                  Contact Information
                </h6>
                
                {/* Email */}
                <div className="mb-3">
                  <div className="d-flex align-items-start">
                    <i className="fas fa-envelope" style={{ 
                      color: '#e91e63', 
                      fontSize: '16px',
                      marginTop: '2px',
                      marginRight: '12px',
                      width: '18px'
                    }}></i>
                    <div>
                      <div style={{ 
                        color: '#718096', 
                        fontSize: '12px',
                        marginBottom: '4px'
                      }}>
                        Email Address
                      </div>
                      <div style={{ 
                        color: '#2d3748',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}>
                        {userProfile.email}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Age */}
                <div className="mb-3">
                  <div className="d-flex align-items-start">
                    <i className="fas fa-birthday-cake" style={{ 
                      color: '#e91e63', 
                      fontSize: '16px',
                      marginTop: '2px',
                      marginRight: '12px',
                      width: '18px'
                    }}></i>
                    <div>
                      <div style={{ 
                        color: '#718096', 
                        fontSize: '12px',
                        marginBottom: '4px'
                      }}>
                        Age
                      </div>
                      <div style={{ 
                        color: '#2d3748',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}>
                        {userProfile.age ? `${userProfile.age} years old` : '20 years old'}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right Section - Account Status */}
              <div className="col-md-4">
                <h6 style={{ 
                  color: '#e91e63', 
                  fontWeight: '600',
                  fontSize: '16px',
                  marginBottom: '20px'
                }}>
                  Account Status
                </h6>
                
                {/* Membership Status */}
                <div className="mb-3">
                  <div className="d-flex align-items-start">
                    <i className="fas fa-crown" style={{ 
                      color: '#e91e63', 
                      fontSize: '16px',
                      marginTop: '2px',
                      marginRight: '12px',
                      width: '18px'
                    }}></i>
                    <div>
                      <div style={{ 
                        color: '#718096', 
                        fontSize: '12px',
                        marginBottom: '8px'
                      }}>
                        Membership
                      </div>
                      <span 
                        className="badge"
                        style={{
                          backgroundColor: '#e91e63',
                          color: 'white',
                          borderRadius: '12px',
                          padding: '6px 14px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}
                      >
                        Active Member
                      </span>
                    </div>
                  </div>
                </div>

                {/* Join Date */}
                <div className="mb-3">
                  <div className="d-flex align-items-start">
                    <i className="fas fa-calendar" style={{ 
                      color: '#e91e63', 
                      fontSize: '16px',
                      marginTop: '2px',
                      marginRight: '12px',
                      width: '18px'
                    }}></i>
                    <div>
                      <div style={{ 
                        color: '#718096', 
                        fontSize: '12px',
                        marginBottom: '4px'
                      }}>
                        Joined
                      </div>
                      <div style={{ 
                        color: '#2d3748',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}>
                        September 19, 2025
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Action Buttons */}
            <div className="d-flex gap-2 mt-4 pt-3" style={{ borderTop: '1px solid #e2e8f0' }}>
              <button 
                className="btn"
                onClick={handleEditProfile}
                style={{
                  backgroundColor: '#e91e63',
                  color: 'white',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontWeight: '500',
                  border: 'none',
                  fontSize: '14px'
                }}
              >
                <i className="fas fa-edit me-2"></i>
                Edit Profile
              </button>
              <button 
                className="btn"
                onClick={handleLogout}
                style={{
                  backgroundColor: 'transparent',
                  color: '#e91e63',
                  borderRadius: '8px',
                  padding: '10px 20px',
                  fontWeight: '500',
                  border: '1px solid #e91e63',
                  fontSize: '14px'
                }}
              >
                <i className="fas fa-sign-out-alt me-2"></i>
                Logout
              </button>
            </div>
          </div>
        </div>

        {/* Period Tracker & Diet Plan Card - Tabbed Interface */}
        <div className="card mb-4" style={{ borderRadius: '15px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <div className="card-body p-4">
            {/* Segmented Control Button */}
            <div className="d-flex justify-content-start mb-4">
              <div 
                style={{
                  display: 'inline-flex',
                  backgroundColor: '#f7fafc',
                  borderRadius: '12px',
                  padding: '4px',
                  position: 'relative',
                  boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.1)'
                }}
              >
                <button
                  onClick={() => handleTabSwitch('period')}
                  disabled={isSliding}
                  style={{
                    padding: '10px 30px',
                    border: 'none',
                    borderRadius: '10px',
                    backgroundColor: activeTab === 'period' ? '#e91e63' : 'transparent',
                    color: activeTab === 'period' ? 'white' : '#718096',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: isSliding ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    zIndex: 1,
                    minWidth: '160px'
                  }}
                >
                  <i className="fas fa-calendar-alt me-2"></i>
                  Period Tracker
                </button>
                <button
                  onClick={() => handleTabSwitch('diet')}
                  disabled={isSliding}
                  style={{
                    padding: '10px 30px',
                    border: 'none',
                    borderRadius: '10px',
                    backgroundColor: activeTab === 'diet' ? '#48bb78' : 'transparent',
                    color: activeTab === 'diet' ? 'white' : '#718096',
                    fontWeight: '600',
                    fontSize: '14px',
                    cursor: isSliding ? 'not-allowed' : 'pointer',
                    transition: 'all 0.3s ease',
                    zIndex: 1,
                    minWidth: '160px'
                  }}
                >
                  <i className="fas fa-utensils me-2"></i>
                  My Diet Plan
                </button>
              </div>
            </div>

            {/* Action Buttons - Show based on active tab */}
            {activeTab === 'diet' && (
              <div className="d-flex justify-content-end gap-2 mb-4">
                <button 
                  className="btn btn-sm" 
                  style={{ backgroundColor: 'transparent', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px' }}
                  onClick={fetchDietPlan}
                  disabled={dietPlanLoading}
                >
                  <i className={`fas fa-sync-alt me-1 ${dietPlanLoading ? 'fa-spin' : ''}`}></i>
                  Refresh
                </button>
                <button 
                  className="btn btn-sm" 
                  style={{ backgroundColor: 'transparent', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px' }}
                  onClick={handleDownloadPDF}
                  disabled={!dietPlan}
                >
                  <i className="fas fa-download me-1"></i>
                  Download PDF
                </button>
                <button 
                  className="btn btn-sm" 
                  style={{ backgroundColor: 'transparent', border: '1px solid #e2e8f0', borderRadius: '8px', padding: '6px 12px', color: '#e53e3e' }}
                  onClick={handleDeleteDietPlan}
                  disabled={!dietPlan}
                >
                  <i className="fas fa-trash me-1"></i>
                  Delete
                </button>
              </div>
            )}

            {/* Tab Content Container with Slide Animation */}
            <div style={{ position: 'relative', overflow: 'hidden' }}>
              <div
                style={{
                  display: 'flex',
                  transition: 'transform 0.3s ease-in-out',
                  transform: activeTab === 'period' ? 'translateX(0%)' : 'translateX(-100%)'
                }}
              >
                {/* Period Tracker Tab */}
                <div style={{ minWidth: '100%', flexShrink: 0 }}>
                  <PeriodTracker />
                </div>

                {/* Diet Plan Tab */}
                <div style={{ minWidth: '100%', flexShrink: 0 }}>
                  {activeTab === 'diet' && (
                    <>

            {dietPlanLoading ? (
              <div className="text-center py-5">
                <div className="spinner-border text-success" role="status"></div>
                <p className="mt-2" style={{ color: '#a0aec0' }}>Loading diet plan...</p>
              </div>
            ) : dietPlan ? (
              <>
                {/* Stats Row */}
                <div className="row g-3 mb-4">
                  <div className="col-md-3">
                    <div className="text-center p-3" style={{ backgroundColor: '#fff5e6', borderRadius: '12px' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>🔥</div>
                      <div style={{ fontSize: '24px', fontWeight: '600', color: '#2d3748' }}>{dietPlan.dailyCalories || 'N/A'}</div>
                      <div style={{ fontSize: '13px', color: '#718096' }}>Daily Calories</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-center p-3" style={{ backgroundColor: '#e6f3ff', borderRadius: '12px' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>⚖️</div>
                      <div style={{ fontSize: '24px', fontWeight: '600', color: '#2d3748' }}>{dietPlan.weight}</div>
                      <div style={{ fontSize: '13px', color: '#718096' }}>Weight</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-center p-3" style={{ backgroundColor: '#e6f9f5', borderRadius: '12px' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>📏</div>
                      <div style={{ fontSize: '24px', fontWeight: '600', color: '#2d3748' }}>{dietPlan.height}</div>
                      <div style={{ fontSize: '13px', color: '#718096' }}>Height</div>
                    </div>
                  </div>
                  <div className="col-md-3">
                    <div className="text-center p-3" style={{ backgroundColor: '#f0e6ff', borderRadius: '12px' }}>
                      <div style={{ fontSize: '32px', marginBottom: '8px' }}>🏃</div>
                      <div style={{ fontSize: '24px', fontWeight: '600', color: '#2d3748' }}>{dietPlan.activityLevel}</div>
                      <div style={{ fontSize: '13px', color: '#718096' }}>Activity Level</div>
                    </div>
                  </div>
                </div>

                {/* Goals and Symptoms */}
                <div className="row g-3 mb-3">
                  <div className="col-md-6">
                    <div className="d-flex align-items-center mb-2">
                      <i className="fas fa-bullseye me-2" style={{ color: '#48bb78' }}></i>
                      <span style={{ fontWeight: '600', fontSize: '14px', color: '#2d3748' }}>Health Goals</span>
                    </div>
                    <div className="d-flex gap-2 flex-wrap">
                      {Array.isArray(dietPlan.healthGoals) && dietPlan.healthGoals.length > 0 ? (
                        dietPlan.healthGoals.map((goal, idx) => (
                          <span key={idx} className="badge" style={{ backgroundColor: '#48bb78', borderRadius: '12px', padding: '6px 12px', fontSize: '12px' }}>
                            {goal}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: '#a0aec0', fontSize: '13px' }}>No goals specified</span>
                      )}
                    </div>
                  </div>
                  <div className="col-md-6">
                    <div className="d-flex align-items-center mb-2">
                      <i className="fas fa-exclamation-triangle me-2" style={{ color: '#ecc94b' }}></i>
                      <span style={{ fontWeight: '600', fontSize: '14px', color: '#2d3748' }}>Symptoms</span>
                    </div>
                    <div className="d-flex gap-2 flex-wrap">
                      {Array.isArray(dietPlan.symptoms) && dietPlan.symptoms.length > 0 ? (
                        dietPlan.symptoms.map((symptom, idx) => (
                          <span key={idx} className="badge" style={{ backgroundColor: '#ecc94b', color: '#2d3748', borderRadius: '12px', padding: '6px 12px', fontSize: '12px' }}>
                            {symptom}
                          </span>
                        ))
                      ) : (
                        <span style={{ color: '#a0aec0', fontSize: '13px' }}>No symptoms tracked</span>
                      )}
                    </div>
                  </div>
                </div>

                <div style={{ fontSize: '13px', color: '#a0aec0' }}>
                  <i className="fas fa-calendar me-1"></i>
                  Plan generated on: {dietPlan.generatedOn}
                </div>
              </>
            ) : (
              <div className="text-center py-5">
                <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>🍽️</div>
                <p style={{ color: '#a0aec0', marginBottom: '16px' }}>No diet plan available</p>
                <button 
                  className="btn" 
                  style={{ backgroundColor: '#48bb78', color: 'white', borderRadius: '8px', padding: '8px 20px' }}
                  onClick={() => navigate('/diet-planner')}
                >
                  Create Diet Plan
                </button>
              </div>
            )}
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Appointments Card */}
        <div className="card" style={{ borderRadius: '15px', border: 'none', boxShadow: '0 2px 8px rgba(0,0,0,0.08)' }}>
          <div className="card-body p-4">
            <div className="d-flex justify-content-between align-items-center mb-4">
              <h5 className="mb-0" style={{ color: '#2d3748', fontWeight: '600', fontSize: '18px' }}>
                <i className="fas fa-calendar-alt me-2" style={{ color: '#e91e63' }}></i>
                My Appointments
              </h5>
              <div className="d-flex gap-2">
                <button 
                  className={`btn btn-sm`}
                  onClick={() => setAppointmentFilter('upcoming')}
                  style={{
                    backgroundColor: appointmentFilter === 'upcoming' ? '#e91e63' : 'transparent',
                    color: appointmentFilter === 'upcoming' ? 'white' : '#718096',
                    border: appointmentFilter === 'upcoming' ? 'none' : '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '6px 16px',
                    fontWeight: '500',
                    fontSize: '14px'
                  }}
                >
                  <i className="fas fa-clock me-1"></i>
                  Upcoming
                </button>
                <button 
                  className={`btn btn-sm`}
                  onClick={() => setAppointmentFilter('history')}
                  style={{
                    backgroundColor: appointmentFilter === 'history' ? '#718096' : 'transparent',
                    color: appointmentFilter === 'history' ? 'white' : '#718096',
                    border: appointmentFilter === 'history' ? 'none' : '1px solid #e2e8f0',
                    borderRadius: '8px',
                    padding: '6px 16px',
                    fontWeight: '500',
                    fontSize: '14px'
                  }}
                >
                  <i className="fas fa-history me-1"></i>
                  History
                </button>
              </div>
            </div>

            {appointmentsLoading ? (
              <div className="text-center py-5">
                <div className="spinner-border" style={{ color: '#e91e63' }} role="status"></div>
              </div>
            ) : (
              <>
                {appointmentFilter === 'upcoming' && (
                  <>
                    {appointments.length > 0 ? (
                      <div className="row g-3">
                        {appointments.map((appointment, index) => (
                            <div key={appointment.id || index} className="col-md-4 col-lg-3">
                              <div className="card h-100" style={{ 
                                borderRadius: '15px',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                                transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                                minHeight: '400px',
                                display: 'flex',
                                flexDirection: 'column'
                              }}
                              onMouseEnter={(e) => {
                                e.currentTarget.style.transform = 'translateY(-2px)';
                                e.currentTarget.style.boxShadow = '0 4px 15px rgba(0,0,0,0.1)';
                              }}
                              onMouseLeave={(e) => {
                                e.currentTarget.style.transform = 'translateY(0)';
                                e.currentTarget.style.boxShadow = '0 2px 8px rgba(0,0,0,0.06)';
                              }}>
                                <div className="card-body p-3 d-flex flex-column">
                                  {/* Doctor Name with Image and Status */}
                                  <div className="d-flex align-items-center justify-content-between mb-3">
                                    <div className="d-flex align-items-center">
                                      {getDoctorImage(appointment.doctor_name) ? (
                                        <img
                                          src={getDoctorImage(appointment.doctor_name)}
                                          alt={appointment.doctor_name}
                                          style={{
                                            width: '50px',
                                            height: '50px',
                                            borderRadius: '50%',
                                            objectFit: 'cover',
                                            marginRight: '12px'
                                          }}
                                        />
                                      ) : (
                                        <div style={{
                                          width: '50px',
                                          height: '50px',
                                          backgroundColor: '#fff5f7',
                                          borderRadius: '50%',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: '#e91e63',
                                          fontSize: '20px',
                                          marginRight: '12px'
                                        }}>
                                          👨‍⚕️
                                        </div>
                                      )}
                                      <h6 className="mb-0" style={{ 
                                        color: '#2d3748', 
                                        fontWeight: '600', 
                                        fontSize: '16px'
                                      }}>
                                        {appointment.doctor_name}
                                      </h6>
                                    </div>
                                    <span className="badge" style={{
                                      backgroundColor: 
                                        appointment.status === 'pending' ? '#fef3c7' :
                                        appointment.status === 'scheduled' ? '#dbeafe' :
                                        appointment.status === 'confirmed' ? '#d1fae5' :
                                        appointment.status === 'completed' ? '#e5e7eb' :
                                        appointment.status === 'cancelled' ? '#fee2e2' : '#e2e8f0',
                                      color: 
                                        appointment.status === 'pending' ? '#92400e' :
                                        appointment.status === 'scheduled' ? '#1e40af' :
                                        appointment.status === 'confirmed' ? '#065f46' :
                                        appointment.status === 'completed' ? '#374151' :
                                        appointment.status === 'cancelled' ? '#991b1b' : '#4a5568',
                                      borderRadius: '12px',
                                      padding: '6px 12px',
                                      fontSize: '12px',
                                      fontWeight: '600',
                                      textTransform: 'capitalize'
                                    }}>
                                      {appointment.status}
                                    </span>
                                  </div>

                                  {/* Date */}
                                  <div className="d-flex align-items-center mb-2">
                                    <i className="fas fa-calendar" style={{ 
                                      fontSize: '14px', 
                                      color: '#e91e63', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#4a5568', fontSize: '14px' }}>
                                      {formatAppointmentDate(appointment.appointment_date || appointment.booking_date)}
                                    </span>
                                  </div>

                                  {/* Time */}
                                  <div className="d-flex align-items-center mb-2">
                                    <i className="fas fa-clock" style={{ 
                                      fontSize: '14px', 
                                      color: '#e91e63', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#4a5568', fontSize: '14px' }}>
                                      {appointment.time_slot || appointment.booking_time || '15:30:00'}
                                    </span>
                                  </div>

                                  {/* Video Call */}
                                  <div className="d-flex align-items-center mb-3">
                                    <i className="fas fa-video" style={{ 
                                      fontSize: '14px', 
                                      color: '#e91e63', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#4a5568', fontSize: '14px' }}>
                                      Video Call
                                    </span>
                                  </div>

                                  {/* Reason */}
                                  <div className="mb-3">
                                    <div style={{ 
                                      color: '#718096', 
                                      fontSize: '14px', 
                                      fontWeight: '500',
                                      marginBottom: '4px'
                                    }}>
                                      Reason:
                                    </div>
                                    <div style={{ 
                                      color: '#4a5568', 
                                      fontSize: '14px',
                                      backgroundColor: '#f7fafc',
                                      padding: '8px 12px',
                                      borderRadius: '8px',
                                      border: '1px solid #e2e8f0'
                                    }}>
                                      {appointment.reason || 'General consultation'}
                                    </div>
                                  </div>

                                  {/* Fee */}
                                  <div className="mb-3" style={{ 
                                    borderTop: '1px solid #e2e8f0',
                                    paddingTop: '12px'
                                  }}>
                                    <div className="d-flex justify-content-between align-items-center">
                                      <span style={{ color: '#718096', fontSize: '14px' }}>Fee:</span>
                                      <span style={{ 
                                        color: '#38a169', 
                                        fontSize: '16px', 
                                        fontWeight: '600'
                                      }}>
                                        ₹{appointment.doctor_price || '500'}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Cancel Button */}
                                  <div className="mt-auto">
                                    <button 
                                      className="btn btn-sm w-100"
                                      onClick={() => handleCancelAppointment(appointment.id)}
                                      style={{
                                        backgroundColor: 'transparent',
                                        color: '#e53e3e',
                                        border: '1px solid #feb2b2',
                                        borderRadius: '8px',
                                        padding: '8px 12px',
                                        fontSize: '12px',
                                        fontWeight: '500'
                                      }}
                                    >
                                      <i className="fas fa-times me-1"></i>
                                      Cancel
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    ) : (
                      <div className="text-center py-5">
                        <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>📅</div>
                        <p style={{ color: '#a0aec0' }}>No upcoming appointments</p>
                      </div>
                    )}
                  </>
                )}

                {appointmentFilter === 'history' && (
                  <>
                    {appointments.length > 0 ? (
                      <div className="row g-3">
                        {appointments.map((appointment, index) => (
                            <div key={appointment.id || index} className="col-md-4 col-lg-3">
                              <div className="card h-100" style={{ 
                                borderRadius: '15px',
                                border: '1px solid #e2e8f0',
                                boxShadow: '0 2px 8px rgba(0,0,0,0.06)',
                                minHeight: '400px',
                                display: 'flex',
                                flexDirection: 'column',
                                opacity: 0.8
                              }}>
                                <div className="card-body p-3 d-flex flex-column">
                                  {/* Doctor Name with Image and Status */}
                                  <div className="d-flex align-items-center justify-content-between mb-3">
                                    <div className="d-flex align-items-center">
                                      {getDoctorImage(appointment.doctor_name) ? (
                                        <img
                                          src={getDoctorImage(appointment.doctor_name)}
                                          alt={appointment.doctor_name}
                                          style={{
                                            width: '50px',
                                            height: '50px',
                                            borderRadius: '50%',
                                            objectFit: 'cover',
                                            marginRight: '12px',
                                            opacity: 0.7
                                          }}
                                        />
                                      ) : (
                                        <div style={{
                                          width: '50px',
                                          height: '50px',
                                          backgroundColor: '#edf2f7',
                                          borderRadius: '50%',
                                          display: 'flex',
                                          alignItems: 'center',
                                          justifyContent: 'center',
                                          color: '#718096',
                                          fontSize: '20px',
                                          marginRight: '12px'
                                        }}>
                                          👨‍⚕️
                                        </div>
                                      )}
                                      <h6 className="mb-0" style={{ 
                                        color: '#718096', 
                                        fontWeight: '600', 
                                        fontSize: '16px'
                                      }}>
                                        {appointment.doctor_name}
                                      </h6>
                                    </div>
                                    <span className="badge" style={{
                                      backgroundColor: appointment.status === 'cancelled' ? '#fed7d7' : '#c6f6d5',
                                      color: appointment.status === 'cancelled' ? '#742a2a' : '#22543d',
                                      borderRadius: '12px',
                                      padding: '6px 12px',
                                      fontSize: '12px',
                                      fontWeight: '600'
                                    }}>
                                      {appointment.status}
                                    </span>
                                  </div>

                                  {/* Date */}
                                  <div className="d-flex align-items-center mb-2">
                                    <i className="fas fa-calendar" style={{ 
                                      fontSize: '14px', 
                                      color: '#a0aec0', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#a0aec0', fontSize: '14px' }}>
                                      {formatAppointmentDate(appointment.appointment_date || appointment.booking_date)}
                                    </span>
                                  </div>

                                  {/* Time */}
                                  <div className="d-flex align-items-center mb-2">
                                    <i className="fas fa-clock" style={{ 
                                      fontSize: '14px', 
                                      color: '#a0aec0', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#a0aec0', fontSize: '14px' }}>
                                      {appointment.time_slot || appointment.booking_time || '15:30:00'}
                                    </span>
                                  </div>

                                  {/* Video Call */}
                                  <div className="d-flex align-items-center mb-3">
                                    <i className="fas fa-video" style={{ 
                                      fontSize: '14px', 
                                      color: '#a0aec0', 
                                      marginRight: '8px',
                                      width: '16px'
                                    }}></i>
                                    <span style={{ color: '#a0aec0', fontSize: '14px' }}>
                                      Video Call
                                    </span>
                                  </div>

                                  {/* Reason */}
                                  <div className="mb-3">
                                    <div style={{ 
                                      color: '#a0aec0', 
                                      fontSize: '14px', 
                                      fontWeight: '500',
                                      marginBottom: '4px'
                                    }}>
                                      Reason:
                                    </div>
                                    <div style={{ 
                                      color: '#a0aec0', 
                                      fontSize: '14px',
                                      backgroundColor: '#f7fafc',
                                      padding: '8px 12px',
                                      borderRadius: '8px',
                                      border: '1px solid #e2e8f0',
                                      opacity: 0.8
                                    }}>
                                      {appointment.reason || 'General consultation'}
                                    </div>
                                  </div>

                                  {/* Fee */}
                                  <div className="mb-3" style={{ 
                                    borderTop: '1px solid #e2e8f0',
                                    paddingTop: '12px'
                                  }}>
                                    <div className="d-flex justify-content-between align-items-center">
                                      <span style={{ color: '#a0aec0', fontSize: '14px' }}>Fee:</span>
                                      <span style={{ 
                                        color: '#a0aec0', 
                                        fontSize: '16px', 
                                        fontWeight: '600'
                                      }}>
                                        ₹{appointment.doctor_price || '500'}
                                      </span>
                                    </div>
                                  </div>

                                  {/* Status Indicator for History */}
                                  <div className="mt-auto">
                                    <div className="text-center" style={{ 
                                      padding: '6px 8px',
                                      fontSize: '12px',
                                      color: '#a0aec0',
                                      fontWeight: '500'
                                    }}>
                                      {appointment.status === 'cancelled' ? (
                                        <>
                                          <i className="fas fa-times-circle me-1"></i>
                                          Cancelled
                                        </>
                                      ) : (
                                        <>
                                          <i className="fas fa-check-circle me-1"></i>
                                          Completed
                                        </>
                                      )}
                                    </div>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        }
                      </div>
                    ) : (
                      <div className="text-center py-5">
                        <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>📜</div>
                        <p style={{ color: '#a0aec0' }}>No appointment history</p>
                      </div>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

      </div>

      {/* Edit Profile Modal */}
      {showEditModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }}>
          <div className="modal-dialog modal-dialog-centered">
            <div className="modal-content" style={{ borderRadius: '20px', border: 'none' }}>
              <div className="modal-header" style={{ borderBottom: 'none', paddingBottom: '10px' }}>
                <h5 className="modal-title" style={{ color: '#e91e63', fontWeight: 'bold' }}>
                  <i className="fas fa-edit me-2"></i>
                  Edit Profile
                </h5>
                <button
                  type="button"
                  className="btn-close"
                  onClick={handleCloseModal}
                  style={{ fontSize: '12px' }}
                ></button>
              </div>
              
              <div className="modal-body" style={{ paddingTop: '10px' }}>
                {editSuccess && (
                  <div className="alert alert-success" role="alert" style={{ borderRadius: '10px', fontSize: '14px' }}>
                    <i className="fas fa-check-circle me-2"></i>
                    {editSuccess}
                  </div>
                )}

                {editError && (
                  <div className="alert alert-danger" role="alert" style={{ borderRadius: '10px', fontSize: '14px' }}>
                    <i className="fas fa-exclamation-circle me-2"></i>
                    {editError}
                  </div>
                )}

                <form onSubmit={handleSaveChanges}>
                  {/* Full Name Field */}
                  <div className="mb-3">
                    <label className="form-label" style={{ color: '#e91e63', fontWeight: '500', fontSize: '14px' }}>
                      <i className="fas fa-user me-2"></i>
                      Full Name
                    </label>
                    <input
                      type="text"
                      className="form-control"
                      name="name"
                      value={editForm.name}
                      onChange={handleEditFormChange}
                      placeholder="Enter your full name"
                      style={{ 
                        borderRadius: '25px', 
                        padding: '12px 20px',
                        border: '1px solid #ddd',
                        fontSize: '14px'
                      }}
                      required
                    />
                  </div>

                  {/* Email Address Field (Read-only) */}
                  <div className="mb-3">
                    <label className="form-label" style={{ color: '#e91e63', fontWeight: '500', fontSize: '14px' }}>
                      <i className="fas fa-envelope me-2"></i>
                      Email Address
                    </label>
                    <input
                      type="email"
                      className="form-control"
                      value={user?.email || ''}
                      readOnly
                      style={{ 
                        borderRadius: '25px', 
                        padding: '12px 20px',
                        border: '1px solid #ddd',
                        backgroundColor: '#f8f9fa',
                        fontSize: '14px',
                        cursor: 'not-allowed'
                      }}
                    />
                    <small className="text-muted" style={{ fontSize: '12px' }}>
                      <i className="fas fa-info-circle me-1"></i>
                      Email cannot be changed for security reasons
                    </small>
                  </div>

                  {/* Age Field */}
                  <div className="mb-4">
                    <label className="form-label" style={{ color: '#e91e63', fontWeight: '500', fontSize: '14px' }}>
                      <i className="fas fa-birthday-cake me-2"></i>
                      Age
                    </label>
                    <input
                      type="number"
                      className="form-control"
                      name="age"
                      value={editForm.age}
                      onChange={handleEditFormChange}
                      placeholder="Enter your age"
                      min="1"
                      max="120"
                      style={{ 
                        borderRadius: '25px', 
                        padding: '12px 20px',
                        border: '1px solid #ddd',
                        fontSize: '14px'
                      }}
                      required
                    />
                  </div>

                  {/* Action Buttons */}
                  <div className="d-flex justify-content-end gap-2">
                    <button
                      type="button"
                      className="btn"
                      onClick={handleCloseModal}
                      disabled={editLoading}
                      style={{
                        backgroundColor: '#6c757d',
                        color: 'white',
                        border: 'none',
                        borderRadius: '25px',
                        padding: '10px 20px',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      className="btn"
                      disabled={editLoading}
                      style={{
                        backgroundColor: '#e91e63',
                        color: 'white',
                        border: 'none',
                        borderRadius: '25px',
                        padding: '10px 20px',
                        fontSize: '14px',
                        fontWeight: '500'
                      }}
                    >
                      {editLoading ? (
                        <>
                          <span className="spinner-border spinner-border-sm me-2" role="status"></span>
                          Saving...
                        </>
                      ) : (
                        <>
                          <i className="fas fa-save me-2"></i>
                          Save Changes
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
