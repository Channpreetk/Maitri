import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPortal } from 'react-dom';
import * as periodTrackerApi from '../services/periodTrackerApi';

const PeriodTracker = () => {
  const navigate = useNavigate();
  const [showCalendarModal, setShowCalendarModal] = useState(false);
  const [showAddCycleModal, setShowAddCycleModal] = useState(false);
  const [cycles, setCycles] = useState([]);
  const [prediction, setPrediction] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [formData, setFormData] = useState({
    start_date: '',
    end_date: '',
    flow_intensity: '',
    notes: ''
  });
  const [currentMonth, setCurrentMonth] = useState(new Date());

  // Fetch cycles and prediction on component mount
  useEffect(() => {
    fetchCyclesData();
  }, []);

  const fetchCyclesData = async () => {
    try {
      console.log('Fetching cycles data...');
      setLoading(true);
      setError(null);
      
      // Fetch cycles
      const cyclesResponse = await periodTrackerApi.getCycles();
      console.log('Cycles response:', cyclesResponse);
      
      if (cyclesResponse.success) {
        console.log('Setting cycles:', cyclesResponse.data);
        setCycles(cyclesResponse.data);
      } else {
        console.error('Failed to fetch cycles:', cyclesResponse);
      }
      
      // Fetch prediction
      try {
        const predictionResponse = await periodTrackerApi.getPrediction();
        console.log('Prediction response:', predictionResponse);
        if (predictionResponse.success && predictionResponse.data) {
          setPrediction(predictionResponse.data);
        }
      } catch (predErr) {
        console.log('No prediction available yet:', predErr.message);
        // Don't fail the whole fetch if prediction fails
      }
      
      setLoading(false);
    } catch (err) {
      console.error('Error fetching period tracker data:', err);
      setError('Failed to load period tracker data');
      setLoading(false);
    }
  };

  // Helper function to get current date in YYYY-MM-DD format
  const getTodayDate = () => {
    const today = new Date();
    return today.toISOString().split('T')[0];
  };

  // Handle form input changes
  const handleFormChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  // Check if date already exists in cycles or overlaps with any existing cycle
  const isDateAlreadyLogged = (startDateStr, endDateStr) => {
    const newStart = new Date(startDateStr);
    const newEnd = endDateStr ? new Date(endDateStr) : newStart;

    return cycles.some(cycle => {
      const cycleStart = new Date(cycle.start_date);
      const cycleEnd = cycle.end_date ? new Date(cycle.end_date) : cycleStart;

      // Check if dates overlap
      return (newStart <= cycleEnd && newEnd >= cycleStart);
    });
  };

  // Handle form submission
  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!formData.start_date) {
      alert('Please enter a start date');
      return;
    }

    // Check for duplicate or overlapping dates
    if (isDateAlreadyLogged(formData.start_date, formData.end_date)) {
      alert('This date overlaps with an existing cycle. Please choose different dates.');
      return;
    }

    // Validate that end date is after start date
    if (formData.end_date) {
      const start = new Date(formData.start_date);
      const end = new Date(formData.end_date);
      if (end < start) {
        alert('End date must be after start date');
        return;
      }
      if (end - start > 15 * 24 * 60 * 60 * 1000) { // More than 15 days
        if (!window.confirm('Your period duration is more than 15 days. Is this correct?')) {
          return;
        }
      }
    }

    try {
      console.log('Submitting cycle data:', formData);
      
      // Save to database
      const response = await periodTrackerApi.createCycle(formData);
      console.log('Create cycle response:', response);
      
      if (response.success) {
        // Refresh cycles data
        console.log('Refreshing cycles data...');
        await fetchCyclesData();
        
        // Reset form
        setFormData({
          start_date: '',
          end_date: '',
          flow_intensity: '',
          notes: ''
        });

        alert('Period entry saved successfully! ✅');
      } else {
        console.error('Failed to save cycle:', response);
        alert('Failed to save period entry. Please try again.');
      }
    } catch (err) {
      console.error('Error saving period cycle:', err);
      alert(`Failed to save period entry: ${err.message}`);
    }
  };

  // Navigate calendar months
  const previousMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() - 1));
  };

  const nextMonth = () => {
    setCurrentMonth(prev => new Date(prev.getFullYear(), prev.getMonth() + 1));
  };

  // Get month name
  const getMonthName = () => {
    return currentMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  // Generate calendar days for the current month
  const generateCalendarDays = () => {
    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    
    // First day of the month
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    
    // Get day of week (0 = Sunday, 1 = Monday, etc.)
    const firstDayOfWeek = firstDay.getDay();
    const daysInMonth = lastDay.getDate();
    
    // Get previous month's last days
    const prevMonthLastDay = new Date(year, month, 0).getDate();
    
    const days = [];
    
    // Previous month days
    for (let i = firstDayOfWeek - 1; i >= 0; i--) {
      days.push({
        date: prevMonthLastDay - i,
        isCurrentMonth: false,
        fullDate: new Date(year, month - 1, prevMonthLastDay - i)
      });
    }
    
    // Current month days
    for (let i = 1; i <= daysInMonth; i++) {
      days.push({
        date: i,
        isCurrentMonth: true,
        fullDate: new Date(year, month, i)
      });
    }
    
    // Next month days to fill the grid
    const remainingDays = 42 - days.length; // 6 weeks * 7 days
    for (let i = 1; i <= remainingDays; i++) {
      days.push({
        date: i,
        isCurrentMonth: false,
        fullDate: new Date(year, month + 1, i)
      });
    }
    
    return days;
  };

  // Check if a date is in a period
  const isDateInPeriod = (date) => {
    const dateStr = date.toISOString().split('T')[0];
    return cycles.some(cycle => {
      const start = new Date(cycle.start_date);
      const end = cycle.end_date ? new Date(cycle.end_date) : start;
      return date >= start && date <= end;
    });
  };

  // Get day style based on cycle data
  const getDayStyle = (day) => {
    if (!day.isCurrentMonth) return { backgroundColor: 'transparent', color: '#cbd5e0' };
    
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    day.fullDate.setHours(0, 0, 0, 0);
    
    const isToday = day.fullDate.getTime() === today.getTime();
    const isPeriod = isDateInPeriod(day.fullDate);
    
    if (isPeriod) {
      return {
        backgroundColor: '#fce4ec',
        color: '#e91e63',
        fontWeight: '600',
        border: isToday ? '2px solid #e91e63' : '1px solid #f8bbd0'
      };
    }
    
    if (isToday) {
      return {
        backgroundColor: '#fff9fc',
        color: '#e91e63',
        fontWeight: '600',
        border: '2px solid #e91e63'
      };
    }
    
    return {
      backgroundColor: 'white',
      color: '#2d3748',
      border: '1px solid #e2e8f0'
    };
  };

  // Calculate days until next period
  const getDaysUntilNextPeriod = () => {
    if (!prediction) return null;
    const today = new Date();
    const nextPeriod = new Date(prediction.predicted_start_date);
    const diffTime = nextPeriod - today;
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    return diffDays;
  };

  // Get current cycle status
  const getCurrentStatus = () => {
    const daysUntil = getDaysUntilNextPeriod();
    if (daysUntil === null) return { text: 'No data yet', color: '#a0aec0', emoji: '📊' };
    if (daysUntil < 0) return { text: 'Period may be here', color: '#e91e63', emoji: '🩸' };
    if (daysUntil === 0) return { text: 'Period starts today', color: '#e91e63', emoji: '🩸' };
    if (daysUntil <= 3) return { text: `${daysUntil} days until period`, color: '#f6ad55', emoji: '⚠️' };
    if (daysUntil <= 7) return { text: `${daysUntil} days until period`, color: '#4299e1', emoji: '📅' };
    return { text: `${daysUntil} days until period`, color: '#48bb78', emoji: '✨' };
  };

  const status = getCurrentStatus();

  return (
    <>
      {/* Loading State */}
      {loading ? (
        <div className="text-center py-5">
          <div className="spinner-border text-pink" role="status" style={{ color: '#e91e63' }}>
            <span className="visually-hidden">Loading...</span>
          </div>
          <p className="mt-3" style={{ color: '#718096', fontSize: '14px' }}>Loading your cycle data...</p>
        </div>
      ) : error ? (
        <div className="alert alert-danger" role="alert">
          {error}
          <button 
            className="btn btn-sm btn-outline-danger ms-2"
            onClick={fetchCyclesData}
          >
            Retry
          </button>
        </div>
      ) : cycles.length === 0 ? (
        // Empty state - First time user
        <div className="text-center py-5">
          <div style={{ fontSize: '48px', marginBottom: '16px', opacity: 0.3 }}>🩸</div>
          <p style={{ color: '#a0aec0', marginBottom: '8px', fontSize: '16px', fontWeight: '500' }}>Track your menstrual cycle</p>
          <p style={{ color: '#cbd5e0', marginBottom: '24px', fontSize: '13px' }}>Get predictions, track symptoms, and understand your body better</p>
          <button 
            className="btn" 
            style={{ 
              backgroundColor: '#e91e63', 
              color: 'white', 
              borderRadius: '8px', 
              padding: '10px 24px',
              border: 'none',
              fontWeight: '500',
              fontSize: '14px'
            }}
            onClick={() => setShowAddCycleModal(true)}
          >
            <i className="fas fa-calendar-plus me-2"></i>
            Start Tracking
          </button>
        </div>
      ) : (
        // Mini view with data
        <div>
          {/* Current Status Card */}
          <div 
            className="text-center p-3 mb-3" 
            style={{ 
              background: 'linear-gradient(135deg, #fce4ec 0%, #fff0f5 100%)',
              borderRadius: '12px',
              border: '2px solid #fce4ec'
            }}
          >
            <div style={{ fontSize: '36px', marginBottom: '8px' }}>🩸</div>
            <h6 style={{ color: '#e91e63', fontWeight: '600', fontSize: '16px', marginBottom: '4px' }}>
              {cycles.length > 0 ? (
                <>Last Period: {new Date(cycles[0].start_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</>
              ) : (
                'No data yet'
              )}
            </h6>
            <p style={{ color: '#718096', fontSize: '12px', marginBottom: 0 }}>
              {cycles.length > 0 && cycles[0].cycle_length 
                ? `${cycles[0].cycle_length} days duration` 
                : 'Track your cycle regularly'}
            </p>
          </div>

          {/* Quick Stats */}
          <div className="row g-3 mb-3">
            <div className="col-6">
              <div className="text-center p-3" style={{ backgroundColor: '#fff9f0', borderRadius: '10px', border: '1px solid #ffe8cc' }}>
                <div style={{ fontSize: '24px', marginBottom: '4px' }}>📊</div>
                <div style={{ fontSize: '20px', fontWeight: '600', color: '#2d3748' }}>
                  {cycles.length > 0 && cycles[0].cycle_length ? `${cycles[0].cycle_length} days` : 'N/A'}
                </div>
                <div style={{ fontSize: '11px', color: '#718096' }}>Last Cycle</div>
              </div>
            </div>
            <div className="col-6">
              <div className="text-center p-3" style={{ backgroundColor: '#f0fdf4', borderRadius: '10px', border: '1px solid #d1fae5' }}>
                <div style={{ fontSize: '24px', marginBottom: '4px' }}>🔄</div>
                <div style={{ fontSize: '20px', fontWeight: '600', color: '#2d3748' }}>
                  {cycles.length}
                </div>
                <div style={{ fontSize: '11px', color: '#718096' }}>Cycles Tracked</div>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="row g-2">
            <div className="col-6">
              <button 
                className="btn" 
                style={{ 
                  backgroundColor: '#e91e63', 
                  color: 'white', 
                  borderRadius: '8px', 
                  padding: '10px',
                  border: 'none',
                  fontWeight: '500',
                  fontSize: '13px',
                  width: '100%',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => setShowCalendarModal(true)}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#c2185b'}
                onMouseLeave={(e) => e.target.style.backgroundColor = '#e91e63'}
              >
                <i className="fas fa-calendar-alt me-1"></i>
                View Calendar
              </button>
            </div>
            <div className="col-6">
              <button 
                className="btn" 
                style={{ 
                  backgroundColor: '#e91e63', 
                  color: 'white', 
                  borderRadius: '8px', 
                  padding: '10px',
                  border: 'none',
                  fontWeight: '500',
                  fontSize: '13px',
                  width: '100%',
                  transition: 'all 0.2s ease'
                }}
                onClick={() => setShowAddCycleModal(true)}
                onMouseEnter={(e) => e.target.style.backgroundColor = '#c2185b'}
                onMouseLeave={(e) => e.target.style.backgroundColor = '#e91e63'}
              >
                <i className="fas fa-plus-circle me-1"></i>
                Add Cycle
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Modal */}
      {showCalendarModal && createPortal(
        <div 
          className="modal fade show" 
          style={{ 
            display: 'block', 
            backgroundColor: 'rgba(0,0,0,0.5)',
            animation: 'fadeIn 0.3s ease-in-out'
          }} 
          tabIndex="-1"
          onClick={() => setShowCalendarModal(false)}
        >
          <style>{`
            @keyframes fadeIn {
              from { opacity: 0; }
              to { opacity: 1; }
            }
            @keyframes slideUp {
              from { 
                transform: translateY(50px);
                opacity: 0;
              }
              to { 
                transform: translateY(0);
                opacity: 1;
              }
            }
          `}</style>
          <div 
            className="modal-dialog modal-dialog-centered"
            style={{ animation: 'slideUp 0.4s ease-out', maxWidth: '900px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content" style={{ maxHeight: '85vh' }}>
              {/* Modal Header */}
              <div className="modal-header" style={{ backgroundColor: '#e91e63', color: 'white' }}>
                <h5 className="modal-title">
                  <i className="fas fa-calendar-alt me-2"></i>
                  Period Tracker Calendar
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowCalendarModal(false)}
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-3" style={{ overflowY: 'auto', maxHeight: 'calc(85vh - 70px)' }}>
                {/* Calendar Grid */}
                <div className="card mb-2" style={{ border: '1px solid #e2e8f0', borderRadius: '10px' }}>
                  <div className="card-body p-2">
                    <div className="d-flex justify-content-between align-items-center mb-2">
                      <h6 style={{ color: '#2d3748', fontWeight: '600', marginBottom: 0, fontSize: '13px' }}>
                        <i className="fas fa-calendar me-1" style={{ color: '#e91e63' }}></i>
                        {getMonthName()}
                      </h6>
                      <div className="btn-group btn-group-sm">
                        <button 
                          type="button"
                          className="btn btn-outline-secondary" 
                          style={{ fontSize: '11px', borderRadius: '4px 0 0 4px', padding: '2px 8px' }}
                          onClick={previousMonth}
                        >
                          <i className="fas fa-chevron-left"></i>
                        </button>
                        <button 
                          type="button"
                          className="btn btn-outline-secondary" 
                          style={{ fontSize: '11px', borderRadius: '0 4px 4px 0', padding: '2px 8px' }}
                          onClick={nextMonth}
                        >
                          <i className="fas fa-chevron-right"></i>
                        </button>
                      </div>
                    </div>

                    {/* Calendar Legend */}
                    <div className="d-flex flex-wrap gap-2 mb-2 pb-2" style={{ borderBottom: '1px solid #e2e8f0', fontSize: '10px' }}>
                      <div className="d-flex align-items-center">
                        <span style={{ width: '12px', height: '12px', backgroundColor: '#fce4ec', borderRadius: '3px', marginRight: '4px', border: '1px solid #f8bbd0' }}></span>
                        <span style={{ color: '#718096' }}>Period</span>
                      </div>
                      <div className="d-flex align-items-center">
                        <span style={{ width: '12px', height: '12px', backgroundColor: '#e3f2fd', borderRadius: '3px', marginRight: '4px', border: '1px solid #90caf9' }}></span>
                        <span style={{ color: '#718096' }}>Fertile</span>
                      </div>
                      <div className="d-flex align-items-center">
                        <span style={{ width: '12px', height: '12px', backgroundColor: '#fff9c4', borderRadius: '3px', marginRight: '4px', border: '1px solid #fff59d' }}></span>
                        <span style={{ color: '#718096' }}>Ovulation</span>
                      </div>
                      <div className="d-flex align-items-center">
                        <span style={{ width: '12px', height: '12px', backgroundColor: 'white', borderRadius: '3px', marginRight: '4px', border: '1px dashed #fce4ec' }}></span>
                        <span style={{ color: '#718096' }}>Predicted</span>
                      </div>
                    </div>

                    {/* Interactive Calendar Grid */}
                    <div>
                      {/* Weekday Headers */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px', marginBottom: '6px' }}>
                        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
                          <div key={day} style={{ 
                            textAlign: 'center',
                            fontSize: '13px', 
                            fontWeight: '600', 
                            color: '#718096',
                            padding: '8px 0'
                          }}>
                            {day}
                          </div>
                        ))}
                      </div>

                      {/* Calendar Days - 7 columns grid */}
                      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: '6px' }}>
                        {generateCalendarDays().map((day, index) => {
                          const style = getDayStyle(day);
                          return (
                            <div
                              key={index}
                              style={{
                                ...style,
                                aspectRatio: '1',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                fontSize: '14px',
                                borderRadius: '8px',
                                cursor: day.isCurrentMonth ? 'pointer' : 'default',
                                transition: 'all 0.2s ease',
                                position: 'relative',
                                minHeight: '50px',
                                maxHeight: '55px'
                              }}
                              className={day.isCurrentMonth ? 'calendar-day' : ''}
                              title={day.isCurrentMonth && isDateInPeriod(day.fullDate) ? '🩸 Period Day' : ''}
                            >
                              {day.date}
                              {day.isCurrentMonth && isDateInPeriod(day.fullDate) && (
                                <span style={{ 
                                  position: 'absolute', 
                                  bottom: '1px', 
                                  fontSize: '8px' 
                                }}>
                                  🩸
                                </span>
                              )}
                            </div>
                          );
                        })}
                      </div>

                      {/* Add hover effect styles */}
                      <style>{`
                        .calendar-day:hover {
                          transform: scale(1.05);
                          box-shadow: 0 2px 8px rgba(233, 30, 99, 0.2);
                          z-index: 1;
                        }
                      `}</style>
                    </div>
                  </div>
                </div>

                {/* Cycle History */}
                <div className="mt-2">
                  <h6 style={{ color: '#2d3748', fontWeight: '600', marginBottom: '8px', fontSize: '14px' }}>
                    <i className="fas fa-history me-2" style={{ color: '#718096' }}></i>
                    Recent Cycles
                  </h6>
                  {cycles.length === 0 ? (
                    <div className="text-center py-3" style={{ backgroundColor: '#f7fafc', borderRadius: '8px' }}>
                      <p style={{ color: '#a0aec0', fontSize: '12px', marginBottom: 0 }}>
                        No cycles recorded yet. Add your first period entry above!
                      </p>
                    </div>
                  ) : (
                    <div className="d-flex flex-column gap-2">
                      {cycles.map((cycle, index) => (
                        <div 
                          key={cycle.id}
                          className="card"
                          style={{ 
                            border: '1px solid #fce4ec', 
                            borderRadius: '8px',
                            backgroundColor: 'white'
                          }}
                        >
                          <div className="card-body p-2">
                            <div className="d-flex justify-content-between align-items-start">
                              <div style={{ flex: 1 }}>
                                <div className="d-flex align-items-center" style={{ marginBottom: '4px' }}>
                                  <span style={{ 
                                    fontSize: '16px', 
                                    marginRight: '6px' 
                                  }}>🩸</span>
                                  <span style={{ 
                                    fontWeight: '600', 
                                    fontSize: '13px', 
                                    color: '#2d3748' 
                                  }}>
                                    {new Date(cycle.start_date).toLocaleDateString('en-US', { 
                                      month: 'short', 
                                      day: 'numeric', 
                                      year: 'numeric' 
                                    })}
                                    {cycle.end_date && (
                                      <> - {new Date(cycle.end_date).toLocaleDateString('en-US', { 
                                        month: 'short', 
                                        day: 'numeric' 
                                      })}</>
                                    )}
                                  </span>
                                </div>
                                <div className="d-flex flex-wrap gap-2" style={{ marginTop: '6px' }}>
                                  {cycle.cycle_length && (
                                    <span 
                                      className="badge" 
                                      style={{ 
                                        backgroundColor: '#e3f2fd', 
                                        color: '#1976d2',
                                        fontSize: '10px',
                                        fontWeight: '500',
                                        padding: '2px 8px'
                                      }}
                                    >
                                      {cycle.cycle_length} days
                                    </span>
                                  )}
                                  {cycle.flow_intensity && (
                                    <span 
                                      className="badge" 
                                      style={{ 
                                        backgroundColor: '#fce4ec', 
                                        color: '#c2185b',
                                        fontSize: '10px',
                                        fontWeight: '500',
                                        padding: '2px 8px'
                                      }}
                                    >
                                      {cycle.flow_intensity}
                                    </span>
                                  )}
                                </div>
                                {cycle.notes && (
                                  <p style={{ 
                                    fontSize: '11px', 
                                    color: '#718096', 
                                    marginTop: '6px',
                                    marginBottom: 0 
                                  }}>
                                    {cycle.notes}
                                  </p>
                                )}
                              </div>
                              <button 
                                type="button"
                                className="btn btn-sm"
                                style={{ 
                                  color: '#e53e3e', 
                                  padding: '4px 8px',
                                  border: 'none',
                                  backgroundColor: 'transparent'
                                }}
                                onClick={() => {
                                  if (window.confirm('Delete this cycle entry?')) {
                                    setCycles(prev => prev.filter(c => c.id !== cycle.id));
                                  }
                                }}
                              >
                                <i className="fas fa-trash" style={{ fontSize: '12px' }}></i>
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Add Cycle Modal */}
      {showAddCycleModal && createPortal(
        <div 
          className="modal fade show" 
          style={{ 
            display: 'block', 
            backgroundColor: 'rgba(0,0,0,0.5)',
            animation: 'fadeIn 0.3s ease-in-out'
          }} 
          tabIndex="-1"
          onClick={() => setShowAddCycleModal(false)}
        >
          <div 
            className="modal-dialog modal-dialog-centered"
            style={{ animation: 'slideUp 0.4s ease-out', maxWidth: '500px' }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="modal-content">
              {/* Modal Header */}
              <div className="modal-header" style={{ backgroundColor: '#e91e63', color: 'white' }}>
                <h5 className="modal-title">
                  <i className="fas fa-plus-circle me-2"></i>
                  Add New Cycle
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowAddCycleModal(false)}
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-3">
                {/* Period Entry Form */}
                <div className="card mb-3" style={{ border: '2px solid #fce4ec', borderRadius: '12px', backgroundColor: '#fff9fc' }}>
                  <div className="card-body p-3">
                    <div className="d-flex align-items-center mb-3">
                      <div style={{ 
                        width: '40px', 
                        height: '40px', 
                        backgroundColor: '#e91e63', 
                        borderRadius: '10px',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        marginRight: '12px'
                      }}>
                        <i className="fas fa-calendar-plus" style={{ color: 'white', fontSize: '18px' }}></i>
                      </div>
                      <div>
                        <h6 style={{ margin: 0, color: '#2d3748', fontSize: '15px', fontWeight: '600' }}>
                          Log Your Period
                        </h6>
                        <p style={{ margin: 0, color: '#718096', fontSize: '12px' }}>
                          Track your menstrual cycle
                        </p>
                      </div>
                    </div>

                    <form onSubmit={(e) => {
                      handleSubmit(e);
                      setShowAddCycleModal(false);
                    }}>
                      <div className="row g-3">
                        <div className="col-12">
                          <label className="form-label" style={{ fontSize: '13px', fontWeight: '600', color: '#4a5568', marginBottom: '6px' }}>
                            <i className="fas fa-calendar-day me-1" style={{ color: '#e91e63', fontSize: '12px' }}></i>
                            Period Start Date <span style={{ color: '#e91e63' }}>*</span>
                          </label>
                          <input 
                            type="date" 
                            name="start_date"
                            className="form-control" 
                            style={{ 
                              fontSize: '14px', 
                              borderRadius: '8px', 
                              padding: '10px 12px',
                              border: '2px solid #fce4ec',
                              backgroundColor: 'white'
                            }}
                            max={getTodayDate()}
                            value={formData.start_date}
                            onChange={handleFormChange}
                            required
                          />
                          <small style={{ color: '#718096', fontSize: '11px' }}>
                            First day of your period
                          </small>
                        </div>
                        <div className="col-12">
                          <label className="form-label" style={{ fontSize: '13px', fontWeight: '600', color: '#4a5568', marginBottom: '6px' }}>
                            <i className="fas fa-calendar-check me-1" style={{ color: '#48bb78', fontSize: '12px' }}></i>
                            Period End Date
                          </label>
                          <input 
                            type="date" 
                            name="end_date"
                            className="form-control" 
                            style={{ 
                              fontSize: '14px', 
                              borderRadius: '8px', 
                              padding: '10px 12px',
                              border: '2px solid #e2e8f0',
                              backgroundColor: 'white'
                            }}
                            max={getTodayDate()}
                            min={formData.start_date}
                            value={formData.end_date}
                            onChange={handleFormChange}
                            disabled={!formData.start_date}
                          />
                          <small style={{ color: '#718096', fontSize: '11px' }}>
                            Last day (optional)
                          </small>
                        </div>
                        <div className="col-12">
                          <label className="form-label" style={{ fontSize: '13px', fontWeight: '600', color: '#4a5568', marginBottom: '6px' }}>
                            <i className="fas fa-tint me-1" style={{ color: '#4299e1', fontSize: '12px' }}></i>
                            Flow Intensity
                          </label>
                          <select 
                            name="flow_intensity"
                            className="form-select" 
                            style={{ 
                              fontSize: '14px', 
                              borderRadius: '8px', 
                              padding: '10px 12px',
                              border: '2px solid #e2e8f0',
                              backgroundColor: 'white'
                            }}
                            value={formData.flow_intensity}
                            onChange={handleFormChange}
                          >
                            <option value="">Select flow...</option>
                            <option value="Light">💧 Light Flow</option>
                            <option value="Medium">💧💧 Medium Flow</option>
                            <option value="Heavy">💧💧💧 Heavy Flow</option>
                          </select>
                          <small style={{ color: '#718096', fontSize: '11px' }}>
                            Average flow intensity
                          </small>
                        </div>
                        <div className="col-12">
                          <button 
                            type="submit" 
                            className="btn"
                            style={{
                              backgroundColor: '#e91e63',
                              color: 'white',
                              borderRadius: '8px',
                              padding: '12px 20px',
                              border: 'none',
                              fontSize: '14px',
                              fontWeight: '600',
                              width: '100%'
                            }}
                          >
                            <i className="fas fa-plus-circle me-2"></i>
                            Add Period Entry
                          </button>
                        </div>
                      </div>
                    </form>
                  </div>
                </div>

                {/* Recent Cycles List */}
                {cycles.length > 0 && (
                  <div className="card" style={{ border: '1px solid #e2e8f0', borderRadius: '10px' }}>
                    <div className="card-body p-3">
                      <h6 style={{ color: '#2d3748', fontWeight: '600', marginBottom: '12px', fontSize: '14px' }}>
                        <i className="fas fa-history me-1" style={{ color: '#4299e1' }}></i>
                        Recent Cycles
                      </h6>
                      {cycles.slice(0, 3).map((cycle) => (
                        <div key={cycle.id} className="mb-2">
                          <div 
                            style={{ 
                              backgroundColor: 'white', 
                              padding: '10px', 
                              borderRadius: '8px',
                              border: '1px solid #e2e8f0',
                              display: 'flex',
                              justifyContent: 'space-between',
                              alignItems: 'center'
                            }}
                          >
                            <div style={{ flex: 1 }}>
                              <div style={{ fontSize: '13px', fontWeight: '600', color: '#2d3748', marginBottom: '4px' }}>
                                {new Date(cycle.start_date).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric', 
                                  year: 'numeric' 
                                })}
                                {cycle.end_date && ` - ${new Date(cycle.end_date).toLocaleDateString('en-US', { 
                                  month: 'short', 
                                  day: 'numeric' 
                                })}`}
                              </div>
                              <div className="d-flex gap-1 flex-wrap" style={{ fontSize: '11px' }}>
                                {cycle.cycle_length && (
                                  <span 
                                    className="badge" 
                                    style={{ 
                                      backgroundColor: '#e3f2fd', 
                                      color: '#1976d2',
                                      fontSize: '10px',
                                      fontWeight: '500',
                                      padding: '2px 8px'
                                    }}
                                  >
                                    {cycle.cycle_length} days
                                  </span>
                                )}
                                {cycle.flow_intensity && (
                                  <span 
                                    className="badge" 
                                    style={{ 
                                      backgroundColor: '#fce4ec', 
                                      color: '#c2185b',
                                      fontSize: '10px',
                                      fontWeight: '500',
                                      padding: '2px 8px'
                                    }}
                                  >
                                    {cycle.flow_intensity}
                                  </span>
                                )}
                              </div>
                            </div>
                            <button 
                              type="button"
                              className="btn btn-sm"
                              style={{ 
                                color: '#e53e3e', 
                                padding: '4px 8px',
                                border: 'none',
                                backgroundColor: 'transparent'
                              }}
                              onClick={async () => {
                                if (window.confirm('Delete this cycle entry?')) {
                                  try {
                                    await periodTrackerApi.deleteCycle(cycle.id);
                                    await fetchCyclesData();
                                  } catch (err) {
                                    console.error('Error deleting cycle:', err);
                                    alert('Failed to delete cycle. Please try again.');
                                  }
                                }
                              }}
                            >
                              <i className="fas fa-trash" style={{ fontSize: '12px' }}></i>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>,
        document.body
      )}
    </>
  );
};

export default PeriodTracker;
