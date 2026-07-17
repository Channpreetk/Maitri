import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useUser } from '../context/UserContext'
import { useError } from '../context/ErrorContext'
import appointmentApiService, { setTokenExpirationCallback } from '../services/appointmentApi'

// Add custom styles for time slot buttons
const timeSlotStyles = `
  .time-slot-btn {
    transition: all 0.2s ease;
    border-radius: 6px !important;
    font-weight: 500;
    font-size: 0.9rem;
    padding: 10px 8px !important;
    min-height: 42px;
    border: 1.5px solid #e9ecef !important;
    background-color: #ffffff !important;
    color: #495057 !important;
  }
  
  .time-slot-btn:hover {
    border-color: #007bff !important;
    color: #007bff !important;
    background-color: #f8f9fa !important;
    transform: none;
  }
  
  .time-slot-btn.btn-primary {
    background-color: #007bff !important;
    border-color: #007bff !important;
    color: white !important;
  }
  
  .time-slot-btn.btn-primary:hover {
    background-color: #0056b3 !important;
    border-color: #0056b3 !important;
    color: white !important;
  }
  
  .time-slots-grid {
    max-height: 300px;
    overflow-y: auto;
    padding: 10px 0;
  }
  
  .time-slots-grid .row {
    margin: 0;
  }
  
  .time-slots-grid .col-4 {
    padding: 2px;
  }

  .col-lg-6:nth-child(1) .doctor-avatar {
    transform: scale(1.5);
    object-fit: cover;
  }

  .col-lg-6:nth-child(2) .doctor-avatar {
    object-position: center 40%;
    transform: scale(1.2);
  }

  .col-lg-6:nth-child(3) .doctor-avatar {
    object-position: center 40%;
    transform: scale(1.2);
  }

  .col-lg-6:nth-child(4) .doctor-avatar {
    object-position: center 60%;
    transform: scale(1.3);
  }

  .col-lg-6:nth-child(5) .doctor-avatar {
    object-position: center 60%;
    transform: scale(1.3);
  }
`;

const Doctors = () => {
  const navigate = useNavigate()
  const { isAuthenticated, user } = useUser()
  const { showTokenExpired, showError, showSuccess } = useError()
  const [searchTerm, setSearchTerm] = useState('')
  const [selectedSpecialization, setSelectedSpecialization] = useState('')
  const [selectedLocation, setSelectedLocation] = useState('')
  const [sortByRating, setSortByRating] = useState(false)
  const [likedDoctors, setLikedDoctors] = useState([])
  const [showBookingModal, setShowBookingModal] = useState(false)
  const [selectedDoctor, setSelectedDoctor] = useState(null)
  const [availableTimeSlots, setAvailableTimeSlots] = useState([])
  const [loadingSlots, setLoadingSlots] = useState(false)
  const [bookingForm, setBookingForm] = useState({
    date: '',
    timeSlot: '',
    consultationType: 'video',
    symptoms: '',
    additionalNotes: ''
  })

  // Set up token expiration callback
  useEffect(() => {
    setTokenExpirationCallback((message) => {
      showTokenExpired(message);
    });
  }, [showTokenExpired]);

  // Sample doctors data
  const doctors = [
    {
      id: 1,
      name: 'Dr. Bikramaditya Singh',
      specialization: 'General Physician',
      experience: '6 years',
      rating: 4.8,
      location: 'Mumbai',
      price: '₹800',
      image: '/dist/Bikramaditya.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi', 'Marathi'],
      education: 'MBBS, MD (Obstetrics & Gynecology)',
      about: 'Specialized in women\'s health and reproductive medicine with 12+ years of experience.'
    },
    {
      id: 2,
      name: 'Dr. Channpreet Kaur',
      specialization: 'Gynecologist',
      experience: '4 years',
      rating: 4.6,
      location: 'Delhi',
      price: '₹500',
      image: '/dist/Channpreet.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi'],
      education: 'MBBS, MD (Internal Medicine)',
      about: 'Experienced general physician with expertise in preventive healthcare and chronic disease management.'
    },
    {
      id: 3,
      name: 'Dr. Bhumi Chawla',
      specialization: 'Dermatologist',
      experience: '5 years',
      rating: 2,
      location: 'Delhi',
      price: '₹600',
      image: '/dist/Bhumi.jpg',
      availability: 'Available Tomorrow',
      languages: ['English', 'Hindi', 'Gujarati'],
      education: 'MBBS, MD (Dermatology)',
      about: 'Expert in skin care and cosmetic dermatology for women of all ages.'
    },
    {
      id: 4,
      name: 'Dr. Astha',
      specialization: 'Endocrinologist',
      experience: '14 years',
      rating: 4.9,
      location: 'Bangalore',
      price: '₹750',
      image: '/dist/Astha.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi', 'Kannada'],
      education: 'MBBS, MD (Endocrinology)',
      about: 'Specialist in diabetes, thyroid disorders, and hormonal imbalances with 14+ years of experience.'
    },
    {
      id: 5,
      name: 'Dr. Drishti Singla',
      specialization: 'Nutritionist',
      experience: '6 years',
      rating: 4.7,
      location: 'Bangalore',
      price: '₹500',
      image: '/dist/Drishti.jpg',
      availability: 'Available Today',
      languages: ['English', 'Telugu', 'Tamil'],
      education: 'MSc (Nutrition), PhD (Food Science)',
      about: 'Specialized in women\'s nutrition and therapeutic diet planning.'
    },
    {
      id: 6,
      name: 'Dr. Suresh Patel',
      specialization: 'Psychiatrist',
      experience: '16 years',
      rating: 4.8,
      location: 'Mumbai',
      price: '₹900',
      image: '/dist/Suresh.jpg',
      availability: 'Available Tomorrow',
      languages: ['English', 'Hindi', 'Gujarati'],
      education: 'MBBS, MD (Psychiatry)',
      about: 'Mental health specialist with extensive experience in anxiety, depression, and stress management.'
    },
    {
      id: 7,
      name: 'Dr. Meera Singh',
      specialization: 'Psychiatrist',
      experience: '10 years',
      rating: 4.9,
      location: 'Chennai',
      price: '₹900',
      image: '/dist/Meera.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi', 'Tamil'],
      education: 'MBBS, MD (Psychiatry)',
      about: 'Mental health specialist focusing on women\'s psychological well-being.'
    },
    {
      id: 8,
      name: 'Dr. Vikram Joshi',
      specialization: 'Dermatologist',
      experience: '11 years',
      rating: 4.7,
      location: 'Pune',
      price: '₹650',
      image: '/dist/Vikram.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi', 'Marathi'],
      education: 'MBBS, MD (Dermatology)',
      about: 'Skin specialist focusing on acne treatment, anti-aging therapies, and cosmetic procedures.'
    },
    {
      id: 9,
      name: 'Dr. Rashni Gupta',
      specialization: 'General Physician',
      experience: '15 years',
      rating: 4.5,
      location: 'Pune',
      price: '₹400',
      image: '/dist/Rashni.jpg',
      availability: 'Available Tomorrow',
      languages: ['English', 'Hindi', 'Marathi'],
      education: 'MBBS, MD (Internal Medicine)',
      about: 'Primary care physician with extensive experience in women\'s health.'
    },
    {
      id: 10,
      name: 'Dr. Arjun Reddy',
      specialization: 'Nutritionist',
      experience: '8 years',
      rating: 4.6,
      location: 'Hyderabad',
      price: '₹550',
      image: '/dist/Arjun.jpg',
      availability: 'Available Today',
      languages: ['English', 'Telugu', 'Hindi'],
      education: 'MSc (Nutrition), Certified Sports Nutritionist',
      about: 'Sports and clinical nutritionist specializing in weight management and metabolic health.'
    },
    {
      id: 11,
      name: 'Dr. Sunita Joshi',
      specialization: 'Endocrinologist',
      experience: '9 years',
      rating: 4.7,
      location: 'Hyderabad',
      price: '₹700',
      image: '/dist/Sunita.jpg',
      availability: 'Available Today',
      languages: ['English', 'Hindi', 'Telugu'],
      education: 'MBBS, MD (Endocrinology)',
      about: 'Hormone specialist treating PCOS, thyroid, and diabetes in women.'
    },
    {
      id: 12,
      name: 'Dr. Kiran Sharma',
      specialization: 'Gynecologist',
      experience: '13 years',
      rating: 4.8,
      location: 'Chennai',
      price: '₹850',
      image: '/dist/Kiran.jpg',
      availability: 'Available Tomorrow',
      languages: ['English', 'Hindi', 'Tamil'],
      education: 'MBBS, MD (Obstetrics & Gynecology)',
      about: 'Experienced gynecologist specializing in high-risk pregnancies and minimally invasive surgery.'
    }
  ]

  const specializations = [
    'All Specializations',
    'Gynecologist',
    'Dermatologist',
    'Nutritionist',
    'Psychiatrist',
    'General Physician',
    'Endocrinologist'
  ]

  const locations = [
    'All Locations',
    'Mumbai',
    'Delhi',
    'Bangalore',
    'Chennai',
    'Pune',
    'Hyderabad'
  ]

  const filteredDoctors = doctors.filter(doctor => {
    const matchesSearch = doctor.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         doctor.specialization.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesSpecialization = selectedSpecialization === '' || 
                                 selectedSpecialization === 'All Specializations' ||
                                 doctor.specialization === selectedSpecialization
    const matchesLocation = selectedLocation === '' || 
                           selectedLocation === 'All Locations' ||
                           doctor.location === selectedLocation
    
    return matchesSearch && matchesSpecialization && matchesLocation
  })

  // Sort doctors by rating if sorting is enabled
  const sortedDoctors = sortByRating 
    ? [...filteredDoctors].sort((a, b) => b.rating - a.rating)
    : filteredDoctors

  const handleSortByRating = () => {
    setSortByRating(!sortByRating)
  }

  const handleLikeDoctor = (doctorId) => {
    setLikedDoctors(prev => 
      prev.includes(doctorId) 
        ? prev.filter(id => id !== doctorId)
        : [...prev, doctorId]
    )
  }

  const handleBookConsultation = (doctor) => {
    // Check authentication first
    if (!isAuthenticated || !user) {
      showError('Please login to book an appointment', 'warning');
      navigate('/login');
      return;
    }

    setSelectedDoctor(doctor)
    setShowBookingModal(true)
    // Reset form and available slots
    setBookingForm({
      date: '',
      timeSlot: '',
      consultationType: 'video',
      symptoms: '',
      additionalNotes: ''
    })
    setAvailableTimeSlots([])
  }

  const handleBookingSubmit = async (e) => {
    e.preventDefault()
    
    // Check authentication first
    if (!isAuthenticated || !user) {
      showError('Please login to book an appointment', 'warning');
      navigate('/login');
      return;
    }
    
    try {
      // Prepare appointment data for backend
      const appointmentData = {
        doctorId: selectedDoctor.id,
        doctorName: selectedDoctor.name,
        doctorSpecialization: selectedDoctor.specialization,
        doctorLocation: selectedDoctor.location,
        doctorPrice: selectedDoctor.price,
        appointmentDate: bookingForm.date,
        timeSlot: bookingForm.timeSlot,
        consultationType: bookingForm.consultationType,
        symptoms: bookingForm.symptoms,
        additionalNotes: bookingForm.additionalNotes
      }

      // Call backend API to book appointment
      const response = await appointmentApiService.bookAppointment(appointmentData)
      
      if (response.success) {
        // Format date nicely
        const formattedDate = new Date(bookingForm.date).toLocaleDateString('en-US', { 
          weekday: 'short', 
          year: 'numeric', 
          month: 'short', 
          day: 'numeric' 
        })
        
        showSuccess(
          `✅ Consultation booked successfully with ${selectedDoctor.name}\n` +
          `📅 ${formattedDate} at ${bookingForm.timeSlot}`,
          5000
        )
        setShowBookingModal(false)
        // Reset booking form
        setBookingForm({
          date: '',
          timeSlot: '',
          consultationType: 'video',
          symptoms: '',
          additionalNotes: ''
        })
        setAvailableTimeSlots([])
      } else {
        throw new Error(response.message || 'Failed to book appointment')
      }
      
    } catch (error) {
      console.error('Error booking appointment:', error)
      
      // Handle session expiration
      if (error.message.includes('session has expired') || error.message.includes('login again')) {
        showError(error.message)
        navigate('/login')
        return
      }
      
      // Handle slot unavailability (409 conflict)
      if (error.message.includes('already booked') || error.message.includes('SLOT_UNAVAILABLE')) {
        showError(`⚠️ ${error.message}\n\n💡 Tip: Try selecting a different time slot or date.`, 'warning')
        return
      }
      
      showError(`❌ Failed to book appointment: ${error.message}`)
    }
  }

  // Format time from 24-hour to display format for time slot buttons
  const formatTimeSlot = (time24) => {
    // For the button display, just show the time in 24-hour format like "09:00"
    return time24;
  }

  // Fetch available time slots for selected doctor and date
  const fetchAvailableSlots = async (doctorId, date) => {
    if (!doctorId || !date) return
    
    setLoadingSlots(true)
    try {
      const response = await fetch(`http://localhost:8080/api/appointments/doctor/${doctorId}/available-slots?date=${date}`)
      const data = await response.json()
      
      if (data.success) {
        setAvailableTimeSlots(data.availableSlots || [])
        // Reset time slot selection when slots change
        setBookingForm(prev => ({ ...prev, timeSlot: '' }))
      } else {
        showError('Failed to fetch available time slots')
        setAvailableTimeSlots([])
      }
    } catch (error) {
      console.error('Error fetching available slots:', error)
      showError('Failed to fetch available time slots')
      setAvailableTimeSlots([])
    } finally {
      setLoadingSlots(false)
    }
  }

  const handleFormChange = (field, value) => {
    setBookingForm(prev => ({
      ...prev,
      [field]: value
    }))
    
    // Fetch available slots when date changes
    if (field === 'date' && value && selectedDoctor) {
      fetchAvailableSlots(selectedDoctor.id, value)
    }
  }

  return (
    <>
      <style>{timeSlotStyles}</style>
      {/* Header Section */}
      <section className="hero-section doctors-hero">
        <div className="container-fluid">
          <div className="text-center" style={{ marginTop: '40px' }}>
            <h1 className="display-4 fw-bold mb-4">Find <span className="text-pink">Doctors</span></h1>
            <p className="lead">Connect with qualified healthcare professionals</p>
          </div>
        </div>
      </section>

      {/* Search Section */}
      <section className="py-5 bg-light">
        <div className="container-fluid">
          <div className="row justify-content-center">
            <div className="col-lg-10">
              <div className="search-container bg-white p-4 rounded shadow">
                <div className="row g-3">
                  <div className="col-md-4">
                    <label className="form-label">Search Doctors</label>
                    <div className="input-group">
                      <span className="input-group-text">
                        <i className="fas fa-search"></i>
                      </span>
                      <input
                        type="text"
                        className="form-control"
                        placeholder="Doctor name or specialization"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Specialization</label>
                    <select
                      className="form-select"
                      value={selectedSpecialization}
                      onChange={(e) => setSelectedSpecialization(e.target.value)}
                    >
                      {specializations.map(spec => (
                        <option key={spec} value={spec}>{spec}</option>
                      ))}
                    </select>
                  </div>
                  <div className="col-md-4">
                    <label className="form-label">Location</label>
                    <select
                      className="form-select"
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                    >
                      {locations.map(location => (
                        <option key={location} value={location}>{location}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Doctors Grid */}
      <section className="py-5">
        <div className="container-fluid">
          <div className="row">
            <div className="col-12">
              <div className="d-flex justify-content-between align-items-center mb-4">
                <h3>Available Doctors ({sortedDoctors.length})</h3>
                <div className="d-flex gap-2">
                  <button 
                    className={`btn btn-sm ${sortByRating ? 'btn-primary' : 'btn-outline-secondary'}`}
                    onClick={handleSortByRating}
                  >
                    <i className="fas fa-sort me-2"></i>
                    {sortByRating ? 'Sorted by Rating' : 'Sort by Rating'}
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div className="row g-4">
            {sortedDoctors.map(doctor => (
              <div key={doctor.id} className="col-lg-6 col-xl-4">
                <div className="doctor-card h-100">
                  <div className="card-header d-flex align-items-center">
                    <img
                      src={doctor.image}
                      alt={doctor.name}
                      className="doctor-avatar me-3"
                    />
                    <div className="flex-grow-1">
                      <h5 className="mb-1">{doctor.name}</h5>
                      <p className="text-pink mb-1">{doctor.specialization}</p>
                      <div className="d-flex align-items-center">
                        <div className="rating me-2">
                          <i className="fas fa-star text-warning"></i>
                          <span className="ms-1">{doctor.rating}</span>
                        </div>
                        <span className="text-muted">•</span>
                        <span className="ms-2 text-muted">{doctor.experience}</span>
                      </div>
                    </div>
                  </div>

                  <div className="card-body">
                    <div className="mb-3">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="text-muted">
                          <i className="fas fa-map-marker-alt me-1"></i>
                          {doctor.location}
                        </span>
                        <span className="fw-bold text-pink">{doctor.price}</span>
                      </div>
                      <div className="mb-2">
                        <span className={`badge ${doctor.availability.includes('Today') ? 'bg-success' : 'bg-warning'}`}>
                          {doctor.availability}
                        </span>
                      </div>
                    </div>

                    <div className="mb-3">
                      <strong>Education:</strong>
                      <p className="text-muted mb-2">{doctor.education}</p>
                    </div>

                    <div className="mb-3">
                      <strong>Languages:</strong>
                      <div className="d-flex flex-wrap gap-1 mt-1">
                        {doctor.languages.map(lang => (
                          <span key={lang} className="badge bg-light text-dark">{lang}</span>
                        ))}
                      </div>
                    </div>

                    <p className="text-muted">{doctor.about}</p>
                  </div>

                  <div className="card-footer">
                    <div className="d-flex gap-2">
                      <button 
                        className="btn btn-primary flex-grow-1"
                        onClick={() => handleBookConsultation(doctor)}
                      >
                        <i className="fas fa-video me-2"></i>
                        Book Consultation
                      </button>
                      <button 
                        className={`btn ${likedDoctors.includes(doctor.id) ? 'btn-primary' : 'btn-outline-primary'}`}
                        onClick={() => handleLikeDoctor(doctor.id)}
                        title={likedDoctors.includes(doctor.id) ? 'Unlike doctor' : 'Like doctor'}
                      >
                        <i className={`fas fa-heart ${likedDoctors.includes(doctor.id) ? 'text-white' : ''}`}></i>
                      </button>
                      <button className="btn btn-outline-primary">
                        <i className="fas fa-share"></i>
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {sortedDoctors.length === 0 && (
            <div className="text-center py-5">
              <i className="fas fa-search fa-3x text-muted mb-3"></i>
              <h4>No doctors found</h4>
              <p className="text-muted">Try adjusting your search criteria</p>
            </div>
          )}
        </div>
      </section>

      {/* Features Section */}
      <section className="py-5 bg-light">
        <div className="container-fluid">
          <div className="text-center mb-5">
            <h3>Why Choose Maitri for Healthcare?</h3>
            <p className="text-muted">Experience the best in women's healthcare</p>
          </div>
          <div className="row g-4">
            <div className="col-md-3 text-center">
              <i className="fas fa-shield-alt fa-3x text-pink mb-3"></i>
              <h5>Verified Doctors</h5>
              <p className="text-muted">All doctors are verified and licensed professionals</p>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-clock fa-3x text-pink mb-3"></i>
              <h5>Quick Booking</h5>
              <p className="text-muted">Book consultations in just a few clicks</p>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-video fa-3x text-pink mb-3"></i>
              <h5>Online Consultations</h5>
              <p className="text-muted">Consult from the comfort of your home</p>
            </div>
            <div className="col-md-3 text-center">
              <i className="fas fa-lock fa-3x text-pink mb-3"></i>
              <h5>Secure & Private</h5>
              <p className="text-muted">Your health data is completely secure</p>
            </div>
          </div>
        </div>
      </section>

      {/* Booking Consultation Modal */}
      {showBookingModal && (
        <div className="modal fade show" style={{ display: 'block', backgroundColor: 'rgba(0,0,0,0.5)' }} tabIndex="-1">
          <div className="modal-dialog modal-lg">
            <div className="modal-content">
              {/* Modal Header */}
              <div className="modal-header" style={{ backgroundColor: '#e91e63', color: 'white' }}>
                <h5 className="modal-title">
                  <i className="fas fa-calendar-plus me-2"></i>
                  Book Your Consultation
                </h5>
                <button 
                  type="button" 
                  className="btn-close btn-close-white" 
                  onClick={() => setShowBookingModal(false)}
                ></button>
              </div>

              {/* Modal Body */}
              <div className="modal-body p-4">
                <p className="text-muted mb-4">Schedule your appointment with {selectedDoctor?.name}</p>

                {/* Doctor Info Card */}
                <div className="doctor-booking-card mb-4 p-3 rounded" style={{ backgroundColor: '#e91e63', color: 'white' }}>
                  <div className="d-flex align-items-center">
                    <div className="doctor-avatar me-3">
                      <div 
                        className="rounded-circle d-flex align-items-center justify-content-center"
                        style={{ width: '60px', height: '60px', backgroundColor: 'rgba(255,255,255,0.2)' }}
                      >
                        <i className="fas fa-user-md fa-2x"></i>
                      </div>
                    </div>
                    <div>
                      <h5 className="mb-1">{selectedDoctor?.name}</h5>
                      <p className="mb-1">
                        <i className="fas fa-stethoscope me-1"></i>
                        {selectedDoctor?.specialization}
                      </p>
                      <p className="mb-0">
                        <i className="fas fa-map-marker-alt me-1"></i>
                        {selectedDoctor?.location} • <i className="fas fa-rupee-sign me-1"></i>{selectedDoctor?.price}
                      </p>
                    </div>
                  </div>
                </div>

                <form onSubmit={handleBookingSubmit}>
                  {/* Date & Time Section */}
                  <div className="booking-section mb-4">
                    <h6 className="section-title mb-3">
                      <i className="fas fa-calendar-alt me-2 text-pink"></i>
                      Select Date & Time
                    </h6>
                    <div className="row">
                      <div className="col-md-6">
                        <label className="form-label">Select Date <span className="text-danger">*</span></label>
                        <input 
                          type="date" 
                          className="form-control"
                          value={bookingForm.date}
                          onChange={(e) => handleFormChange('date', e.target.value)}
                          required
                          min={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Available Time Slots <span className="text-danger">*</span></label>
                        {!bookingForm.date ? (
                          <div className="alert alert-info">
                            <i className="fas fa-info-circle me-2"></i>
                            Please select a date first
                          </div>
                        ) : loadingSlots ? (
                          <div className="alert alert-secondary">
                            <i className="fas fa-spinner fa-spin me-2"></i>
                            Loading available slots...
                          </div>
                        ) : availableTimeSlots.length === 0 ? (
                          <div className="alert alert-warning">
                            <i className="fas fa-exclamation-triangle me-2"></i>
                            No available slots for this date
                          </div>
                        ) : (
                          <div className="time-slots-grid">
                            <div className="row g-2">
                              {availableTimeSlots.map((timeSlot) => {
                                const isSelected = bookingForm.timeSlot === timeSlot;
                                return (
                                  <div key={timeSlot} className="col-4">
                                    <button
                                      type="button"
                                      className={`time-slot-btn w-100 ${
                                        isSelected 
                                          ? 'btn btn-primary' 
                                          : 'btn'
                                      }`}
                                      onClick={() => handleFormChange('timeSlot', timeSlot)}
                                    >
                                      {timeSlot}
                                    </button>
                                  </div>
                                );
                              })}
                            </div>
                            <small className="text-muted mt-2 d-block">
                              <i className="fas fa-info-circle me-1"></i>
                              Available: 9:00 AM - 5:30 PM (30-minute slots)
                            </small>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Consultation Type */}
                  <div className="booking-section mb-4">
                    <h6 className="section-title mb-3">
                      <i className="fas fa-video me-2 text-pink"></i>
                      Consultation Type
                    </h6>
                    <div className="row">
                      <div className="col-md-6">
                        <div 
                          className={`consultation-type-card p-3 rounded border cursor-pointer ${bookingForm.consultationType === 'video' ? 'border-pink bg-light' : 'border-secondary'}`}
                          onClick={() => handleFormChange('consultationType', 'video')}
                        >
                          <div className="text-center">
                            <i className="fas fa-video fa-2x text-pink mb-2"></i>
                            <h6>Video Call</h6>
                            <small className="text-muted">Online consultation</small>
                          </div>
                        </div>
                      </div>
                      <div className="col-md-6">
                        <div 
                          className={`consultation-type-card p-3 rounded border cursor-pointer ${bookingForm.consultationType === 'person' ? 'border-pink bg-light' : 'border-secondary'}`}
                          onClick={() => handleFormChange('consultationType', 'person')}
                        >
                          <div className="text-center">
                            <i className="fas fa-hospital fa-2x text-secondary mb-2"></i>
                            <h6>In-Person</h6>
                            <small className="text-muted">Visit clinic</small>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Medical Information */}
                  <div className="booking-section mb-4">
                    <h6 className="section-title mb-3">
                      <i className="fas fa-notes-medical me-2 text-pink"></i>
                      Medical Information
                    </h6>
                    <div className="row">
                      <div className="col-md-6">
                        <label className="form-label">Symptoms/Reason for consultation <span className="text-danger">*</span></label>
                        <textarea 
                          className="form-control"
                          rows="4"
                          placeholder="Describe your symptoms or reason for consultation..."
                          value={bookingForm.symptoms}
                          onChange={(e) => handleFormChange('symptoms', e.target.value)}
                          required
                        ></textarea>
                      </div>
                      <div className="col-md-6">
                        <label className="form-label">Additional notes</label>
                        <textarea 
                          className="form-control"
                          rows="4"
                          placeholder="Any additional information..."
                          value={bookingForm.additionalNotes}
                          onChange={(e) => handleFormChange('additionalNotes', e.target.value)}
                        ></textarea>
                        <small className="text-muted">Optional</small>
                      </div>
                    </div>
                  </div>

                  {/* Privacy Notice */}
                  <div className="privacy-notice mb-4 p-3 bg-light rounded">
                    <small className="text-muted">
                      <i className="fas fa-lock me-1"></i>
                      Your information is secure and confidential
                    </small>
                  </div>

                  {/* Action Buttons */}
                  <div className="d-flex justify-content-between">
                    <button 
                      type="button" 
                      className="btn btn-secondary"
                      onClick={() => setShowBookingModal(false)}
                    >
                      Cancel
                    </button>
                    <button 
                      type="submit" 
                      className="btn btn-pink px-4"
                    >
                      <i className="fas fa-calendar-check me-2"></i>
                      Book Now
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  )
}

export default Doctors
