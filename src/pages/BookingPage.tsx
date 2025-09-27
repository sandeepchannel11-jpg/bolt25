import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Calendar, Clock, Video, Star, MapPin, Award, 
  Filter, Search, ChevronLeft, ChevronRight, User,
  CheckCircle, CreditCard, Phone, MessageSquare, Heart,
  Shield, Globe, Languages, DollarSign, X, ArrowLeft
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import toast from 'react-hot-toast';
import { trackPayment, trackSessionStart } from '../utils/analyticsManager';

interface Therapist {
  id: string;
  name: string;
  title: string;
  specialization: string[];
  experience: number;
  rating: number;
  reviewCount: number;
  hourlyRate: number;
  location: string;
  avatar: string;
  verified: boolean;
  nextAvailable: string;
  bio: string;
  languages: string[];
}

interface BookingData {
  therapist: Therapist;
  date: string;
  time: string;
  sessionType: 'video' | 'phone';
  duration: number;
  amount: string;
}

function BookingPage() {
  const { user } = useAuth();
  const { theme } = useTheme();
  const [selectedTherapist, setSelectedTherapist] = useState<Therapist | null>(null);
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedTime, setSelectedTime] = useState<string>('');
  const [sessionType, setSessionType] = useState<'video' | 'phone'>('video');
  const [currentStep, setCurrentStep] = useState(1);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSpecialization, setFilterSpecialization] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [bookingData, setBookingData] = useState<BookingData | null>(null);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const [therapists, setTherapists] = useState<Therapist[]>([]);

  useEffect(() => {
    // Load therapists from localStorage
    const savedTherapists = localStorage.getItem('mindcare_therapists');
    if (savedTherapists) {
      setTherapists(JSON.parse(savedTherapists));
    } else {
      // Default therapists if none saved
      const defaultTherapists: Therapist[] = [
        {
          id: '1',
          name: 'Dr. Sarah Smith',
          title: 'Licensed Clinical Psychologist',
          specialization: ['Anxiety', 'Depression', 'CBT'],
          experience: 8,
          rating: 4.8,
          reviewCount: 127,
          hourlyRate: 120,
          location: 'Online',
          avatar: 'https://images.pexels.com/photos/5327580/pexels-photo-5327580.jpeg?auto=compress&cs=tinysrgb&w=150',
          verified: true,
          nextAvailable: 'Today, 2:00 PM',
          bio: 'Experienced therapist specializing in CBT with a passion for helping patients overcome anxiety and depression.',
          languages: ['English', 'Spanish']
        }
      ];
      setTherapists(defaultTherapists);
      localStorage.setItem('mindcare_therapists', JSON.stringify(defaultTherapists));
    }
  }, []);

  const availableTimes = [
    '9:00 AM', '10:00 AM', '11:00 AM', '12:00 PM',
    '1:00 PM', '2:00 PM', '3:00 PM', '4:00 PM', '5:00 PM'
  ];

  const getNext7Days = () => {
    const days = [];
    for (let i = 0; i < 7; i++) {
      const date = new Date();
      date.setDate(date.getDate() + i);
      days.push({
        date: date.toISOString().split('T')[0],
        display: date.toLocaleDateString('en-US', { 
          weekday: 'short', 
          month: 'short', 
          day: 'numeric' 
        }),
        isToday: i === 0
      });
    }
    return days;
  };

  const filteredTherapists = therapists.filter(therapist => {
    const matchesSearch = therapist.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         therapist.specialization.some(spec => 
                           spec.toLowerCase().includes(searchTerm.toLowerCase())
                         );
    const matchesSpecialization = !filterSpecialization || 
                                 therapist.specialization.includes(filterSpecialization);
    return matchesSearch && matchesSpecialization;
  });

  const allSpecializations = Array.from(
    new Set(therapists.flatMap(t => t.specialization))
  );

  const handleTherapistSelect = (therapist: Therapist) => {
    setSelectedTherapist(therapist);
    setCurrentStep(2);
  };

  const handleDateTimeSelect = () => {
    if (!selectedDate || !selectedTime) {
      toast.error('Please select both date and time');
      return;
    }
    setCurrentStep(3);
  };

  const handleProceedToPayment = () => {
    if (!selectedTherapist || !selectedDate || !selectedTime) {
      toast.error('Please complete all booking details');
      return;
    }

    const booking: BookingData = {
      therapist: selectedTherapist,
      date: selectedDate,
      time: selectedTime,
      sessionType,
      duration: 60,
      amount: `$${selectedTherapist.hourlyRate}`
    };

    setBookingData(booking);
    setShowPaymentModal(true);
  };

  const handlePayment = async () => {
    if (!bookingData || !user) {
      toast.error('Booking data not found');
      return;
    }

    setIsProcessingPayment(true);

    try {
      // Simulate payment processing
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Create booking object
      const newBooking = {
        id: Date.now().toString(),
        patientId: user.id,
        patientName: user.name,
        patientEmail: user.email,
        therapistId: bookingData.therapist.id,
        therapistName: bookingData.therapist.name,
        date: bookingData.date,
        time: bookingData.time,
        sessionType: bookingData.sessionType,
        duration: bookingData.duration,
        amount: bookingData.amount,
        status: 'pending_confirmation',
        createdAt: new Date().toISOString(),
        notes: `${bookingData.sessionType} session with ${bookingData.therapist.name}`
      };

      // Save booking to localStorage
      const existingBookings = JSON.parse(localStorage.getItem('mindcare_bookings') || '[]');
      const updatedBookings = [...existingBookings, newBooking];
      localStorage.setItem('mindcare_bookings', JSON.stringify(updatedBookings));

      // Track payment and session start in analytics
      trackPayment({
        patientId: user.id,
        therapistId: bookingData.therapist.id,
        amount: bookingData.amount,
        sessionType: bookingData.sessionType
      });

      trackSessionStart({
        patientId: user.id,
        therapistId: bookingData.therapist.id,
        sessionType: bookingData.sessionType,
        duration: bookingData.duration
      });

      // Dispatch custom event for real-time updates
      window.dispatchEvent(new CustomEvent('mindcare-data-updated'));

      toast.success(`Session booked with ${bookingData.therapist.name} for ${bookingData.date} at ${bookingData.time}!`);
      
      // Reset form
      setSelectedTherapist(null);
      setSelectedDate('');
      setSelectedTime('');
      setCurrentStep(1);
      setShowPaymentModal(false);
      setBookingData(null);
    } catch (error) {
      toast.error('Payment failed. Please try again.');
    } finally {
      setIsProcessingPayment(false);
    }
  };

  const handleCancelPayment = () => {
    setShowPaymentModal(false);
    setBookingData(null);
    toast.info('Payment cancelled. Booking not confirmed.');
  };

  return (
    <div className={`h-screen flex flex-col ${
      theme === 'dark' ? 'bg-gray-900' : 'bg-gradient-to-br from-purple-50 via-blue-50 to-teal-50'
    }`}>
      <div className="flex-1 overflow-y-auto p-4">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-4"
        >
          <h1 className={`text-2xl font-bold mb-2 ${
            theme === 'dark' ? 'text-white' : 'text-gray-800'
          }`}>
            Book Session
          </h1>
          <p className={`text-base ${
            theme === 'dark' ? 'text-gray-300' : 'text-gray-600'
          }`}>
            Connect with licensed therapists through secure, encrypted video calls
          </p>
        </motion.div>

        {/* Progress Steps */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
          className={`mb-4 p-4 rounded-xl shadow-lg ${
            theme === 'dark' ? 'bg-gray-800' : 'bg-white'
          }`}
        >
          <div className="flex items-center justify-between">
            {[
              { step: 1, title: 'Choose Therapist', icon: User },
              { step: 2, title: 'Select Date & Time', icon: Calendar },
              { step: 3, title: 'Session Details', icon: Video }
            ].map((item, index) => (
              <div key={item.step} className="flex items-center">
                <div className={`flex items-center space-x-3 ${
                  index < 2 ? 'flex-1' : ''
                }`}>
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
                    currentStep >= item.step
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                      : theme === 'dark'
                      ? 'bg-gray-700 text-gray-400'
                      : 'bg-gray-200 text-gray-500'
                  }`}>
                    {currentStep > item.step ? (
                      <CheckCircle className="w-4 h-4" />
                    ) : (
                      <item.icon className="w-4 h-4" />
                    )}
                  </div>
                  <span className={`text-sm font-medium ${
                    currentStep >= item.step
                      ? theme === 'dark' ? 'text-white' : 'text-gray-800'
                      : theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                  }`}>
                    {item.title}
                  </span>
                </div>
                {index < 2 && (
                  <div className={`flex-1 h-px mx-4 ${
                    currentStep > item.step
                      ? 'bg-gradient-to-r from-purple-500 to-blue-500'
                      : theme === 'dark' ? 'bg-gray-700' : 'bg-gray-200'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </motion.div>

        {/* Step Content */}
        <AnimatePresence mode="wait">
          {currentStep === 1 && (
            <motion.div
              key="step1"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="space-y-4"
            >
              {/* Search and Filter */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1 relative">
                    <Search className={`absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-500'
                    }`} />
                    <input
                      type="text"
                      placeholder="Search therapists..."
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                      className={`w-full pl-10 pr-4 py-2 rounded-lg border ${
                        theme === 'dark'
                          ? 'bg-gray-700 border-gray-600 text-white'
                          : 'bg-white border-gray-300 text-gray-900'
                      } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                    />
                  </div>
                  <select
                    value={filterSpecialization}
                    onChange={(e) => setFilterSpecialization(e.target.value)}
                    className={`px-4 py-2 rounded-lg border ${
                      theme === 'dark'
                        ? 'bg-gray-700 border-gray-600 text-white'
                        : 'bg-white border-gray-300 text-gray-900'
                    } focus:outline-none focus:ring-2 focus:ring-purple-500`}
                  >
                    <option value="">All Specializations</option>
                    {allSpecializations.map(spec => (
                      <option key={spec} value={spec}>{spec}</option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Therapists Grid */}
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
                {filteredTherapists.map((therapist, index) => (
                  <motion.div
                    key={therapist.id}
                    initial={{ opacity: 0, y: 30 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    whileHover={{ y: -5, scale: 1.02 }}
                    onClick={() => handleTherapistSelect(therapist)}
                    className={`p-4 rounded-xl shadow-lg cursor-pointer transition-all duration-300 ${
                      theme === 'dark' ? 'bg-gray-800 hover:bg-gray-700' : 'bg-white hover:shadow-xl'
                    }`}
                  >
                    <div className="flex items-start space-x-3 mb-3">
                      <div className="relative">
                        <img
                          src={therapist.avatar}
                          alt={therapist.name}
                          className="w-12 h-12 rounded-full object-cover"
                        />
                        {therapist.verified && (
                          <div className="absolute -bottom-1 -right-1 w-4 h-4 bg-green-500 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-3 h-3 text-white" />
                          </div>
                        )}
                      </div>
                      <div className="flex-1">
                        <h3 className={`font-semibold ${
                          theme === 'dark' ? 'text-white' : 'text-gray-800'
                        }`}>
                          {therapist.name}
                        </h3>
                        <p className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {therapist.title}
                        </p>
                        <div className="flex items-center space-x-2 mt-1">
                          <div className="flex items-center space-x-1">
                            <Star className="w-3 h-3 text-yellow-400 fill-current" />
                            <span className={`text-sm ${
                              theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                            }`}>
                              {therapist.rating}
                            </span>
                          </div>
                          <span className={`text-sm ${
                            theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                          }`}>
                            ({therapist.reviewCount} reviews)
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="mb-3">
                      <div className="flex flex-wrap gap-1">
                        {therapist.specialization.slice(0, 3).map((spec, idx) => (
                          <span
                            key={idx}
                            className={`px-2 py-1 rounded-full text-xs font-medium ${
                              theme === 'dark' ? 'bg-purple-900/50 text-purple-300' : 'bg-purple-100 text-purple-700'
                            }`}
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    </div>

                    <div className="flex items-center justify-between mb-3">
                      <div className="flex items-center space-x-2">
                        <Award className="w-4 h-4 text-blue-500" />
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-gray-300' : 'text-gray-700'
                        }`}>
                          {therapist.experience} years
                        </span>
                      </div>
                      <div className="flex items-center space-x-2">
                        <DollarSign className="w-4 h-4 text-green-500" />
                        <span className={`text-sm font-semibold text-green-600`}>
                          ${therapist.hourlyRate}/hour
                        </span>
                      </div>
                    </div>

                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-1">
                        <Clock className="w-4 h-4 text-gray-500" />
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {therapist.nextAvailable}
                        </span>
                      </div>
                      <div className="flex items-center space-x-1">
                        <MapPin className="w-4 h-4 text-gray-500" />
                        <span className={`text-sm ${
                          theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                        }`}>
                          {therapist.location}
                        </span>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {currentStep === 2 && selectedTherapist && (
            <motion.div
              key="step2"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="space-y-4"
            >
              {/* Selected Therapist Info */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <div className="flex items-center space-x-3 mb-4">
                  <img
                    src={selectedTherapist.avatar}
                    alt={selectedTherapist.name}
                    className="w-12 h-12 rounded-full object-cover"
                  />
                  <div>
                    <h3 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      {selectedTherapist.name}
                    </h3>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      ${selectedTherapist.hourlyRate}/hour
                    </p>
                  </div>
                  <button
                    onClick={() => setCurrentStep(1)}
                    className={`ml-auto p-2 rounded-lg ${
                      theme === 'dark' ? 'hover:bg-gray-700' : 'hover:bg-gray-100'
                    }`}
                  >
                    <ArrowLeft className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Date Selection */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Select Date
                </h3>
                <div className="grid grid-cols-7 gap-2">
                  {getNext7Days().map((day) => (
                    <motion.button
                      key={day.date}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedDate(day.date)}
                      className={`p-3 rounded-lg text-center transition-all duration-200 ${
                        selectedDate === day.date
                          ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                          : day.isToday
                          ? theme === 'dark'
                            ? 'bg-blue-900/50 text-blue-300 hover:bg-blue-800/50'
                            : 'bg-blue-50 text-blue-700 hover:bg-blue-100'
                          : theme === 'dark'
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <div className="text-xs font-medium">{day.display}</div>
                      {day.isToday && (
                        <div className="text-xs opacity-75">Today</div>
                      )}
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Time Selection */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Select Time
                </h3>
                <div className="grid grid-cols-3 md:grid-cols-5 gap-2">
                  {availableTimes.map((time) => (
                    <motion.button
                      key={time}
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => setSelectedTime(time)}
                      className={`p-3 rounded-lg text-center transition-all duration-200 ${
                        selectedTime === time
                          ? 'bg-gradient-to-r from-purple-500 to-blue-500 text-white'
                          : theme === 'dark'
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      <div className="text-sm font-medium">{time}</div>
                    </motion.button>
                  ))}
                </div>
              </div>

              {/* Continue Button */}
              <div className="flex justify-end">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleDateTimeSelect}
                  disabled={!selectedDate || !selectedTime}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Continue to Details
                </motion.button>
              </div>
            </motion.div>
          )}

          {currentStep === 3 && selectedTherapist && (
            <motion.div
              key="step3"
              initial={{ opacity: 0, x: -30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              className="space-y-4"
            >
              {/* Session Type */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Session Type
                </h3>
                <div className="grid grid-cols-2 gap-4">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSessionType('video')}
                    className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                      sessionType === 'video'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : theme === 'dark'
                        ? 'border-gray-600 hover:border-gray-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Video className={`w-8 h-8 mx-auto mb-2 ${
                      sessionType === 'video' ? 'text-purple-500' : 'text-gray-500'
                    }`} />
                    <h4 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Video Call
                    </h4>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Face-to-face therapy session
                    </p>
                  </motion.button>

                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    onClick={() => setSessionType('phone')}
                    className={`p-4 rounded-lg border-2 transition-all duration-200 ${
                      sessionType === 'phone'
                        ? 'border-purple-500 bg-purple-50 dark:bg-purple-900/20'
                        : theme === 'dark'
                        ? 'border-gray-600 hover:border-gray-500'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <Phone className={`w-8 h-8 mx-auto mb-2 ${
                      sessionType === 'phone' ? 'text-purple-500' : 'text-gray-500'
                    }`} />
                    <h4 className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Phone Call
                    </h4>
                    <p className={`text-sm ${
                      theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                    }`}>
                      Audio-only therapy session
                    </p>
                  </motion.button>
                </div>
              </div>

              {/* Booking Summary */}
              <div className={`p-4 rounded-xl shadow-lg ${
                theme === 'dark' ? 'bg-gray-800' : 'bg-white'
              }`}>
                <h3 className={`text-lg font-semibold mb-4 ${
                  theme === 'dark' ? 'text-white' : 'text-gray-800'
                }`}>
                  Booking Summary
                </h3>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Therapist:
                    </span>
                    <span className={`font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      {selectedTherapist.name}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Date & Time:
                    </span>
                    <span className={`font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      {selectedDate && new Date(selectedDate).toLocaleDateString()} at {selectedTime}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Duration:
                    </span>
                    <span className={`font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      60 minutes
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                      Session Fee:
                    </span>
                    <span className={`font-medium ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      ${selectedTherapist.hourlyRate}
                    </span>
                  </div>
                  <hr className={theme === 'dark' ? 'border-gray-700' : 'border-gray-200'} />
                  <div className="flex justify-between">
                    <span className={`font-semibold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Total:
                    </span>
                    <span className={`font-bold text-lg text-green-600`}>
                      ${selectedTherapist.hourlyRate}
                    </span>
                  </div>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex space-x-4">
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setCurrentStep(2)}
                  className={`flex-1 py-3 rounded-xl font-semibold ${
                    theme === 'dark'
                      ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                      : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                  }`}
                >
                  Back
                </motion.button>
                <motion.button
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  onClick={handleProceedToPayment}
                  className="flex-1 py-3 bg-gradient-to-r from-purple-500 to-blue-500 text-white rounded-xl font-semibold shadow-lg hover:shadow-xl transition-all duration-300"
                >
                  Proceed to Payment
                </motion.button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Payment Modal */}
        <AnimatePresence>
          {showPaymentModal && bookingData && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4"
              onClick={handleCancelPayment}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                exit={{ scale: 0.9, opacity: 0 }}
                className={`max-w-md w-full rounded-2xl shadow-2xl ${
                  theme === 'dark' ? 'bg-gray-800' : 'bg-white'
                }`}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="p-6">
                  <div className="flex items-center justify-between mb-6">
                    <h3 className={`text-xl font-bold ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Payment
                    </h3>
                    <button
                      onClick={handleCancelPayment}
                      className={`p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors ${
                        theme === 'dark' ? 'text-gray-400' : 'text-gray-600'
                      }`}
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>

                  {/* Booking Summary */}
                  <div className={`p-4 rounded-lg mb-6 ${
                    theme === 'dark' ? 'bg-gray-700' : 'bg-gray-50'
                  }`}>
                    <h4 className={`font-semibold mb-3 ${
                      theme === 'dark' ? 'text-white' : 'text-gray-800'
                    }`}>
                      Session with {bookingData.therapist.name}
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                          Date & Time:
                        </span>
                        <span className={theme === 'dark' ? 'text-white' : 'text-gray-800'}>
                          {new Date(bookingData.date).toLocaleDateString()} at {bookingData.time}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className={theme === 'dark' ? 'text-gray-400' : 'text-gray-600'}>
                          Amount:
                        </span>
                        <span className="text-green-600 font-semibold">
                          {bookingData.amount} - paid
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Payment Buttons */}
                  <div className="flex space-x-3">
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handleCancelPayment}
                      disabled={isProcessingPayment}
                      className={`flex-1 py-3 rounded-xl font-semibold ${
                        theme === 'dark'
                          ? 'bg-gray-700 text-gray-300 hover:bg-gray-600'
                          : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
                      } disabled:opacity-50`}
                    >
                      Cancel
                    </motion.button>
                    <motion.button
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                      onClick={handlePayment}
                      disabled={isProcessingPayment}
                      className="flex-1 py-3 bg-gradient-to-r from-green-500 to-teal-500 text-white rounded-xl font-semibold hover:from-green-600 hover:to-teal-600 transition-all duration-300 flex items-center justify-center space-x-2 disabled:opacity-50"
                    >
                      {isProcessingPayment ? (
                        <>
                          <motion.div
                            animate={{ rotate: 360 }}
                            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                            className="w-4 h-4 border-2 border-white border-t-transparent rounded-full"
                          />
                          <span>Processing...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard className="w-4 h-4" />
                          <span>Pay {bookingData.amount}</span>
                        </>
                      )}
                    </motion.button>
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

export default BookingPage;