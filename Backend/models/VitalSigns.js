// models/VitalSigns.js
const mongoose = require("mongoose");

const vitalSignsSchema = new mongoose.Schema({
  userId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true, // For faster queries
  },
  
  // ========== VITAL MEASUREMENTS ==========
  heartRate: {
    type: Number,
    required: true,
    min: 40,
    max: 200,
  },
  
  temperature: {
    type: Number, // in Fahrenheit
    required: true,
    min: 95.0,
    max: 105.0,
  },
  
  oxygenLevel: {
    type: Number, // SpO2 percentage
    required: true,
    min: 70,
    max: 100,
  },
  
  ecgRating: {
    type: Number, // 0-100 score
    default: null,
    min: 0,
    max: 100,
  },
  
  bloodPressure: {
    systolic: {
      type: Number,
      default: null,
      min: 70,
      max: 200,
    },
    diastolic: {
      type: Number,
      default: null,
      min: 40,
      max: 130,
    },
  },
  
  // ========== ACTIVITY DATA (Optional) ==========
  steps: {
    type: Number,
    default: 0,
  },
  
  calories: {
    type: Number,
    default: 0,
  },
  
  // ========== STATUS FLAGS ==========
  isNormal: {
    type: Boolean,
    default: true,
  },
  
  alertLevel: {
    type: String,
    enum: ['normal', 'warning', 'critical'],
    default: 'normal',
  },
  
  // ========== METADATA ==========
  deviceId: {
    type: String,
    default: "Meditrack W4704",
  },
  
  location: {
    type: String,
    default: "N/A",
  },
  
  timestamp: {
    type: Date,
    default: Date.now,
    index: true, // For time-based queries
  },
  
  // ========== AUTO-GENERATED ==========
  date: {
    type: String, // Format: "2024-11-02"
    required: true,
  },
  
  hour: {
    type: Number, // 0-23
    required: true,
  },
  
  createdAt: {
    type: Date,
    default: Date.now,
    // Auto-delete after 90 days (optional - saves storage)
    // expires: 7776000, // 90 days in seconds
  },
});

// ========== INDEXES FOR PERFORMANCE ==========
vitalSignsSchema.index({ userId: 1, timestamp: -1 });
vitalSignsSchema.index({ userId: 1, date: 1 });
vitalSignsSchema.index({ userId: 1, alertLevel: 1 });

// ========== PRE-SAVE MIDDLEWARE ==========
vitalSignsSchema.pre('save', function(next) {
  // Auto-generate date and hour
  const date = new Date(this.timestamp);
  this.date = date.toISOString().split('T')[0]; // "2024-11-02"
  this.hour = date.getHours(); // 0-23
  
  // Determine if vitals are normal
  this.isNormal = this.checkIfNormal();
  this.alertLevel = this.determineAlertLevel();
  
  next();
});

// ========== INSTANCE METHODS ==========

// Check if all vitals are in normal range
vitalSignsSchema.methods.checkIfNormal = function() {
  const normalRanges = {
    heartRate: [60, 100],
    temperature: [97.0, 99.0],
    oxygenLevel: [95, 100],
  };
  
  return (
    this.heartRate >= normalRanges.heartRate[0] &&
    this.heartRate <= normalRanges.heartRate[1] &&
    this.temperature >= normalRanges.temperature[0] &&
    this.temperature <= normalRanges.temperature[1] &&
    this.oxygenLevel >= normalRanges.oxygenLevel[0] &&
    this.oxygenLevel <= normalRanges.oxygenLevel[1]
  );
};

// Determine alert level
vitalSignsSchema.methods.determineAlertLevel = function() {
  // Critical conditions
  if (
    this.heartRate < 40 || this.heartRate > 120 ||
    this.temperature > 101.0 ||
    this.oxygenLevel < 90
  ) {
    return 'critical';
  }
  
  // Warning conditions
  if (
    this.heartRate < 60 || this.heartRate > 100 ||
    this.temperature < 97.0 || this.temperature > 99.5 ||
    this.oxygenLevel < 95
  ) {
    return 'warning';
  }
  
  return 'normal';
};

// ========== STATIC METHODS ==========

// Generate realistic random vitals
vitalSignsSchema.statics.generateRandomVitals = function() {
  // Normal ranges with slight variations
  return {
    heartRate: Math.floor(65 + Math.random() * 25), // 65-90 bpm
    temperature: parseFloat((97.5 + Math.random() * 1.0).toFixed(1)), // 97.5-98.5°F
    oxygenLevel: Math.floor(96 + Math.random() * 4), // 96-100%
    ecgRating: Math.floor(92 + Math.random() * 8), // 92-100
    bloodPressure: {
      systolic: Math.floor(110 + Math.random() * 20), // 110-130
      diastolic: Math.floor(70 + Math.random() * 15), // 70-85
    },
    steps: Math.floor(Math.random() * 500), // Steps in 5 min
    calories: Math.floor(Math.random() * 30), // Calories in 5 min
  };
};

// Get vitals for specific date range
vitalSignsSchema.statics.getVitalsForDateRange = async function(userId, startDate, endDate) {
  return this.find({
    userId: userId,
    timestamp: {
      $gte: startDate,
      $lte: endDate,
    },
  }).sort({ timestamp: 1 });
};

// Get latest vitals
vitalSignsSchema.statics.getLatestVitals = async function(userId) {
  return this.findOne({ userId: userId }).sort({ timestamp: -1 });
};

// Get hourly average for a date
vitalSignsSchema.statics.getHourlyAverage = async function(userId, date) {
  return this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        date: date,
      },
    },
    {
      $group: {
        _id: '$hour',
        avgHeartRate: { $avg: '$heartRate' },
        avgTemperature: { $avg: '$temperature' },
        avgOxygenLevel: { $avg: '$oxygenLevel' },
        count: { $sum: 1 },
      },
    },
    {
      $sort: { _id: 1 },
    },
  ]);
};

// Get daily statistics
vitalSignsSchema.statics.getDailyStats = async function(userId, date) {
  const stats = await this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        date: date,
      },
    },
    {
      $group: {
        _id: null,
        avgHeartRate: { $avg: '$heartRate' },
        minHeartRate: { $min: '$heartRate' },
        maxHeartRate: { $max: '$heartRate' },
        avgTemperature: { $avg: '$temperature' },
        avgOxygenLevel: { $avg: '$oxygenLevel' },
        totalReadings: { $sum: 1 },
        normalReadings: {
          $sum: { $cond: [{ $eq: ['$isNormal', true] }, 1, 0] },
        },
        alerts: {
          $sum: { $cond: [{ $ne: ['$alertLevel', 'normal'] }, 1, 0] },
        },
      },
    },
  ]);
  
  return stats[0] || null;
};

// Get monthly statistics
vitalSignsSchema.statics.getMonthlyStats = async function(userId, year, month) {
  const startDate = new Date(year, month - 1, 1);
  const endDate = new Date(year, month, 0, 23, 59, 59);
  
  const stats = await this.aggregate([
    {
      $match: {
        userId: mongoose.Types.ObjectId(userId),
        timestamp: {
          $gte: startDate,
          $lte: endDate,
        },
      },
    },
    {
      $group: {
        _id: null,
        avgHeartRate: { $avg: '$heartRate' },
        avgTemperature: { $avg: '$temperature' },
        avgOxygenLevel: { $avg: '$oxygenLevel' },
        totalReadings: { $sum: 1 },
        normalReadings: {
          $sum: { $cond: [{ $eq: ['$isNormal', true] }, 1, 0] },
        },
        alerts: {
          $sum: { $cond: [{ $ne: ['$alertLevel', 'normal'] }, 1, 0] },
        },
      },
    },
  ]);
  
  return stats[0] || null;
};

module.exports = mongoose.model("VitalSigns", vitalSignsSchema);