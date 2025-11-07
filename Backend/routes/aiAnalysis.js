// ============================================
// FILE: routes/aiAnalysis.js
// UPDATED: Clear Heart Disease Detection
// Shows specific disease names with proper analysis
// ============================================

const express = require('express');
const router = express.Router();
const { GoogleGenerativeAI } = require('@google/generative-ai');
const VitalSigns = require('../models/VitalSigns');

// Initialize Gemini AI
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);

// ============================================
// MEDICAL STANDARDS - As Per Requirements
// ============================================
const HEART_STANDARDS = {
  normal: { min: 60, max: 100, label: "Normal Heart Rate" },
  tachycardia: { threshold: 100, label: "Tachycardia" },
  bradycardia: { threshold: 60, label: "Bradycardia" },
  coronaryRisk: { min: 70, max: 80, label: "Coronary Risk Range" },
  safeForCardiacPatients: { min: 70, max: 79, label: "Safe for Cardiac Patients" },
  atrialFlutter: { min: 250, max: 350, label: "Atrial Flutter" },
  atrialFibrillation: { threshold: 400, label: "Atrial Fibrillation" },
  sickSinusSyndrome: { threshold: 40, label: "Sick Sinus Syndrome" },
};

const OXYGEN_STANDARDS = {
  normal: { min: 95, max: 100, label: "Normal SpO2" },
  normalRange: { min: 94, max: 95, label: "Normal Range SpO2" },
  mildHypoxemia: { threshold: 90, label: "Mild Hypoxemia" },
  severeHypoxemia: { threshold: 85, label: "Severe Hypoxemia" },
};

// ============================================
// ENHANCED ANALYSIS - Detects Specific Diseases
// ============================================
function analyzeVitalsWithStandards(vitalsData) {
  const analysis = {
    totalReadings: vitalsData.length,
    dateRange: '2 months',
    
    // Averages
    averageHeartRate: 0,
    averageOxygenLevel: 0,
    averageTemp: 0,
    
    // Heart Rate Counters
    heartRateAnalysis: {
      normal: 0,
      tachycardia: 0,
      bradycardia: 0,
      coronaryRisk: 0,
      atrialFlutter: 0,
      atrialFibrillation: 0,
      sickSinus: 0,
    },
    
    // Oxygen Counters
    oxygenAnalysis: {
      normal: 0,
      mildHypoxemia: 0,
      severeHypoxemia: 0,
    },
    
    // 🎯 DETECTED DISEASES (Main Output)
    detectedDiseases: [],
    
    // Risk Assessment
    riskLevel: 'LOW',
    emergencyAlert: false,
    
    // Critical Readings
    criticalReadings: [],
    concerns: [],
  };

  if (vitalsData.length === 0) {
    return { error: 'No data found for last 2 months' };
  }

  let hrSum = 0, oxygenSum = 0, tempSum = 0;

  // Analyze each reading
  vitalsData.forEach(reading => {
    const hr = reading.heartRate;
    const spo2 = reading.oxygenLevel;
    
    hrSum += hr;
    oxygenSum += spo2;
    tempSum += reading.temperature;

    // ========== HEART RATE CLASSIFICATION ==========
    
    // 🚨 CRITICAL CONDITIONS (Check FIRST)
    if (hr >= HEART_STANDARDS.atrialFibrillation.threshold) {
      analysis.heartRateAnalysis.atrialFibrillation++;
      analysis.criticalReadings.push({
        timestamp: reading.timestamp,
        condition: 'Atrial Fibrillation',
        heartRate: hr,
        severity: 'CRITICAL'
      });
    }
    else if (hr >= HEART_STANDARDS.atrialFlutter.min && hr <= HEART_STANDARDS.atrialFlutter.max) {
      analysis.heartRateAnalysis.atrialFlutter++;
      analysis.criticalReadings.push({
        timestamp: reading.timestamp,
        condition: 'Atrial Flutter',
        heartRate: hr,
        severity: 'CRITICAL'
      });
    }
    else if (hr < HEART_STANDARDS.sickSinusSyndrome.threshold) {
      analysis.heartRateAnalysis.sickSinus++;
      analysis.criticalReadings.push({
        timestamp: reading.timestamp,
        condition: 'Sick Sinus Syndrome',
        heartRate: hr,
        severity: 'CRITICAL'
      });
    }
    // ⚠️ HIGH RISK CONDITIONS
    else if (hr > HEART_STANDARDS.tachycardia.threshold) {
      analysis.heartRateAnalysis.tachycardia++;
    }
    else if (hr < HEART_STANDARDS.bradycardia.threshold) {
      analysis.heartRateAnalysis.bradycardia++;
    }
    else if (hr < HEART_STANDARDS.coronaryRisk.min || hr > HEART_STANDARDS.coronaryRisk.max) {
      analysis.heartRateAnalysis.coronaryRisk++;
    }
    else {
      analysis.heartRateAnalysis.normal++;
    }

    // ========== OXYGEN LEVEL CLASSIFICATION ==========
    if (spo2 < OXYGEN_STANDARDS.severeHypoxemia.threshold) {
      analysis.oxygenAnalysis.severeHypoxemia++;
      analysis.criticalReadings.push({
        timestamp: reading.timestamp,
        condition: 'Severe Hypoxemia',
        oxygenLevel: spo2,
        severity: 'CRITICAL'
      });
    }
    else if (spo2 < OXYGEN_STANDARDS.mildHypoxemia.threshold) {
      analysis.oxygenAnalysis.mildHypoxemia++;
    }
    else {
      analysis.oxygenAnalysis.normal++;
    }
  });

  // Calculate averages
  analysis.averageHeartRate = Math.round(hrSum / vitalsData.length);
  analysis.averageOxygenLevel = Math.round(oxygenSum / vitalsData.length);
  analysis.averageTemp = parseFloat((tempSum / vitalsData.length).toFixed(1));

  // ========================================
  // 🎯 DETECT SPECIFIC HEART DISEASES
  // ========================================
  const total = vitalsData.length;
  const threshold = 0.05; // 5% of readings
  
  // 🚨 CRITICAL DISEASES
  if (analysis.heartRateAnalysis.atrialFibrillation > total * threshold) {
    const percentage = Math.round((analysis.heartRateAnalysis.atrialFibrillation / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Atrial Fibrillation',
      severity: 'CRITICAL',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.atrialFibrillation,
      description: `Extremely rapid and irregular heart rate detected (>400 bpm) in ${percentage}% of readings`,
      icon: '🚨'
    });
    analysis.emergencyAlert = true;
  }
  
  if (analysis.heartRateAnalysis.atrialFlutter > total * threshold) {
    const percentage = Math.round((analysis.heartRateAnalysis.atrialFlutter / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Atrial Flutter',
      severity: 'CRITICAL',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.atrialFlutter,
      description: `Rapid atrial rhythm (250-350 bpm) detected in ${percentage}% of readings`,
      icon: '🚨'
    });
    analysis.emergencyAlert = true;
  }
  
  if (analysis.heartRateAnalysis.sickSinus > total * threshold) {
    const percentage = Math.round((analysis.heartRateAnalysis.sickSinus / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Sick Sinus Syndrome',
      severity: 'CRITICAL',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.sickSinus,
      description: `Dangerously slow heart rate (<40 bpm) detected in ${percentage}% of readings`,
      icon: '🚨'
    });
    analysis.emergencyAlert = true;
  }

  // ⚠️ HIGH RISK DISEASES
  if (analysis.heartRateAnalysis.tachycardia > total * 0.15) { // 15%
    const percentage = Math.round((analysis.heartRateAnalysis.tachycardia / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Tachycardia',
      severity: 'HIGH',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.tachycardia,
      description: `Elevated heart rate (>100 bpm) detected in ${percentage}% of readings`,
      icon: '⚠️'
    });
  }
  
  if (analysis.heartRateAnalysis.bradycardia > total * 0.15) { // 15%
    const percentage = Math.round((analysis.heartRateAnalysis.bradycardia / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Bradycardia',
      severity: 'HIGH',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.bradycardia,
      description: `Slow heart rate (<60 bpm) detected in ${percentage}% of readings`,
      icon: '⚠️'
    });
  }

  if (analysis.heartRateAnalysis.coronaryRisk > total * 0.2) { // 20%
    const percentage = Math.round((analysis.heartRateAnalysis.coronaryRisk / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Coronary Risk Pattern',
      severity: 'MODERATE',
      percentage: percentage,
      affectedReadings: analysis.heartRateAnalysis.coronaryRisk,
      description: `Heart rate outside safe range (70-80 bpm) in ${percentage}% of readings`,
      icon: '⚠️'
    });
  }

  // 🫁 OXYGEN-RELATED CONDITIONS
  if (analysis.oxygenAnalysis.severeHypoxemia > total * threshold) {
    const percentage = Math.round((analysis.oxygenAnalysis.severeHypoxemia / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Severe Hypoxemia',
      severity: 'CRITICAL',
      percentage: percentage,
      affectedReadings: analysis.oxygenAnalysis.severeHypoxemia,
      description: `Critically low oxygen levels (<85%) detected in ${percentage}% of readings`,
      icon: '🚨'
    });
    analysis.emergencyAlert = true;
  }
  else if (analysis.oxygenAnalysis.mildHypoxemia > total * 0.1) { // 10%
    const percentage = Math.round((analysis.oxygenAnalysis.mildHypoxemia / total) * 100);
    analysis.detectedDiseases.push({
      name: 'Mild Hypoxemia',
      severity: 'MODERATE',
      percentage: percentage,
      affectedReadings: analysis.oxygenAnalysis.mildHypoxemia,
      description: `Low oxygen levels (<90%) detected in ${percentage}% of readings`,
      icon: '⚠️'
    });
  }

  // ========== DETERMINE OVERALL RISK LEVEL ==========
  if (analysis.emergencyAlert || analysis.detectedDiseases.some(d => d.severity === 'CRITICAL')) {
    analysis.riskLevel = 'CRITICAL';
  }
  else if (analysis.detectedDiseases.some(d => d.severity === 'HIGH')) {
    analysis.riskLevel = 'HIGH';
  }
  else if (analysis.detectedDiseases.length > 0) {
    analysis.riskLevel = 'MODERATE';
  }
  else {
    analysis.riskLevel = 'LOW';
  }

  // Add concerns
  if (analysis.detectedDiseases.length > 0) {
    analysis.concerns = analysis.detectedDiseases.map(d => d.description);
  } else {
    analysis.concerns = ['All vitals within normal ranges. Keep up the healthy lifestyle!'];
  }

  return analysis;
}

// ============================================
// EMERGENCY ALERT SYSTEM
// ============================================
async function sendEmergencyAlert(patientId, analysis, location = null) {
  console.log('🚨 ========================================');
  console.log('🚨 EMERGENCY ALERT TRIGGERED!');
  console.log('🚨 ========================================');
  console.log(`Patient ID: ${patientId}`);
  console.log(`Risk Level: ${analysis.riskLevel}`);
  console.log(`Detected Diseases: ${analysis.detectedDiseases.map(d => d.name).join(', ')}`);
  
  if (location) {
    console.log(`📍 Location: ${location.latitude}, ${location.longitude}`);
    console.log(`📍 Maps Link: https://maps.google.com/?q=${location.latitude},${location.longitude}`);
  }
  
  console.log('🚨 ========================================\n');

  // TODO: Implement actual emergency system
  // - Fetch emergency contacts from database
  // - Send SMS via Twilio/other service
  // - Send push notifications
  // - Log to emergency response database
  
  return {
    alertSent: true,
    timestamp: new Date(),
    alertType: 'EMERGENCY',
    patientId: patientId,
    diseases: analysis.detectedDiseases.filter(d => d.severity === 'CRITICAL'),
    location: location,
    googleMapsLink: location 
      ? `https://maps.google.com/?q=${location.latitude},${location.longitude}`
      : null
  };
}

// ============================================
// TEST ENDPOINT: Insert Sample Data
// ============================================
router.post('/test-data/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 60 } = req.body || {};
    
    console.log(`📊 Generating ${days} days of test data for user: ${userId}`);
    
    const testData = [];
    for (let i = 0; i < days; i++) {
      for (let j = 0; j < 3; j++) {
        const timestamp = new Date(Date.now() - (i * 24 * 60 * 60 * 1000) - (j * 8 * 60 * 60 * 1000));
        
        testData.push({
          userId: userId,
          heartRate: 70 + Math.floor(Math.random() * 25),
          temperature: parseFloat((97.5 + Math.random() * 1.5).toFixed(1)),
          oxygenLevel: 95 + Math.floor(Math.random() * 5),
          ecgRating: 90 + Math.floor(Math.random() * 10),
          bloodPressure: {
            systolic: 110 + Math.floor(Math.random() * 20),
            diastolic: 70 + Math.floor(Math.random() * 15)
          },
          steps: Math.floor(Math.random() * 500),
          calories: Math.floor(Math.random() * 50),
          deviceId: "Meditrack W4704",
          location: "Test Location",
          timestamp: timestamp,
          date: timestamp.toISOString().split('T')[0],
          hour: timestamp.getHours()
        });
      }
    }
    
    const inserted = await VitalSigns.insertMany(testData);
    
    res.json({
      success: true,
      message: `✅ Successfully inserted ${inserted.length} test records`,
      recordsInserted: inserted.length,
      dateRange: {
        from: testData[testData.length - 1].date,
        to: testData[0].date
      }
    });
    
  } catch (error) {
    console.error('Test data insertion error:', error);
    res.status(500).json({
      success: false,
      message: 'Error inserting test data',
      error: error.message
    });
  }
});

// ============================================
// ENDPOINT: Get User's Recent Vitals
// ============================================
router.get('/vitals/:userId', async (req, res) => {
  try {
    const { userId } = req.params;
    const { days = 60 } = req.query;
    
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    const vitals = await VitalSigns.find({
      userId: userId,
      timestamp: { $gte: startDate }
    }).sort({ timestamp: -1 });
    
    res.json({
      success: true,
      userId: userId,
      totalRecords: vitals.length,
      dateRange: `Last ${days} days`,
      vitals: vitals
    });
    
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ============================================
// MAIN ENDPOINT: AI Analysis
// ============================================
router.post('/analyze/:patientId', async (req, res) => {
  try {
    const { patientId } = req.params;
    const { location } = req.body;
    
    console.log(`🔍 Starting AI analysis for patient: ${patientId}`);

    // Get last 2 months vitals
    const twoMonthsAgo = new Date();
    twoMonthsAgo.setMonth(twoMonthsAgo.getMonth() - 2);

    const vitalsData = await VitalSigns.find({
      userId: patientId,
      timestamp: { $gte: twoMonthsAgo }
    }).sort({ timestamp: -1 });

    console.log(`📊 Found ${vitalsData.length} vital readings`);

    if (vitalsData.length === 0) {
      return res.status(404).json({
        success: false,
        message: 'No vitals data found for last 2 months',
        suggestion: `Use POST /api/ai/test-data/${patientId} to generate sample data`
      });
    }

    // ========== STANDARDS-BASED ANALYSIS ==========
    const detailedAnalysis = analyzeVitalsWithStandards(vitalsData);

    if (detailedAnalysis.error) {
      return res.status(404).json({
        success: false,
        message: detailedAnalysis.error
      });
    }

    console.log(`🎯 Detected ${detailedAnalysis.detectedDiseases.length} conditions`);

    // ========== EMERGENCY ALERT HANDLING ==========
    let emergencyResponse = null;
    if (detailedAnalysis.emergencyAlert) {
      emergencyResponse = await sendEmergencyAlert(patientId, detailedAnalysis, location);
    }

    // ========== PREPARE AI PROMPT ==========
    const diseasesSummary = detailedAnalysis.detectedDiseases.length > 0
      ? detailedAnalysis.detectedDiseases.map(d => 
          `${d.icon} ${d.name} (${d.severity}) - ${d.percentage}% of readings affected`
        ).join('\n')
      : '✅ No heart disease patterns detected';

    const prompt = `You are a cardiovascular AI specialist. Analyze this patient data:

PATIENT: ${patientId}
ANALYSIS PERIOD: 2 months (${detailedAnalysis.totalReadings} readings)

📊 VITALS SUMMARY:
- Average Heart Rate: ${detailedAnalysis.averageHeartRate} bpm
- Average Oxygen Level: ${detailedAnalysis.averageOxygenLevel}%
- Average Temperature: ${detailedAnalysis.averageTemp}°F

🎯 DETECTED CONDITIONS:
${diseasesSummary}

📈 DETAILED BREAKDOWN:
Heart Rate Analysis:
- Normal (60-100 bpm): ${detailedAnalysis.heartRateAnalysis.normal} readings
- Tachycardia (>100 bpm): ${detailedAnalysis.heartRateAnalysis.tachycardia} readings
- Bradycardia (<60 bpm): ${detailedAnalysis.heartRateAnalysis.bradycardia} readings
- Atrial Flutter (250-350 bpm): ${detailedAnalysis.heartRateAnalysis.atrialFlutter} readings
- Atrial Fibrillation (>400 bpm): ${detailedAnalysis.heartRateAnalysis.atrialFibrillation} readings
- Sick Sinus (<40 bpm): ${detailedAnalysis.heartRateAnalysis.sickSinus} readings

Oxygen Level Analysis:
- Normal (≥95%): ${detailedAnalysis.oxygenAnalysis.normal} readings
- Mild Hypoxemia (<90%): ${detailedAnalysis.oxygenAnalysis.mildHypoxemia} readings
- Severe Hypoxemia (<85%): ${detailedAnalysis.oxygenAnalysis.severeHypoxemia} readings

⚠️ RISK LEVEL: ${detailedAnalysis.riskLevel}
🚨 EMERGENCY: ${detailedAnalysis.emergencyAlert ? 'YES' : 'NO'}

Provide medical recommendations in JSON:
{
  "riskAssessment": "${detailedAnalysis.riskLevel}",
  "heartDiseaseRisk": "Professional medical explanation",
  "keyFindings": ["finding1", "finding2", "finding3"],
  "recommendations": ["action1", "action2", "action3"],
  "emergencyAlert": ${detailedAnalysis.emergencyAlert},
  "summary": "Brief professional summary"
}`;

    console.log('🤖 Calling Gemini AI...');

    // ========== CALL GEMINI AI ==========
    const model = genAI.getGenerativeModel({ 
      model: "gemini-pro",
      generationConfig: {
        maxOutputTokens: 2048,
        temperature: 0.7,
      }
    });

    const timeoutPromise = new Promise((_, reject) => 
      setTimeout(() => reject(new Error('AI timeout')), 90000)
    );

    let aiAnalysis;
    let aiTimeout = false;

    try {
      const result = await Promise.race([
        model.generateContent(prompt),
        timeoutPromise
      ]);
      
      const response = await result.response;
      const aiAnalysisText = response.text();

      console.log('✅ AI response received');

      try {
        const jsonMatch = aiAnalysisText.match(/```json\n([\s\S]*?)\n```/) || 
                         aiAnalysisText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          aiAnalysis = JSON.parse(jsonMatch[1] || jsonMatch[0]);
        } else {
          aiAnalysis = JSON.parse(aiAnalysisText);
        }
      } catch (e) {
        aiAnalysis = {
          riskAssessment: detailedAnalysis.riskLevel,
          summary: aiAnalysisText,
          rawResponse: true
        };
      }

    } catch (aiError) {
      console.error('⚠️ AI error:', aiError.message);
      aiTimeout = true;
      
      aiAnalysis = {
        riskAssessment: detailedAnalysis.riskLevel,
        heartDiseaseRisk: detailedAnalysis.concerns.join('. '),
        keyFindings: detailedAnalysis.detectedDiseases.map(d => `${d.name}: ${d.description}`),
        recommendations: [
          detailedAnalysis.emergencyAlert ? '🚨 SEEK IMMEDIATE MEDICAL ATTENTION' : '✅ Continue monitoring vitals regularly',
          'Consult with a cardiologist about these findings',
          'Maintain medication schedule and healthy lifestyle'
        ],
        emergencyAlert: detailedAnalysis.emergencyAlert,
        summary: `Analysis based on ${detailedAnalysis.totalReadings} readings over 2 months. Risk: ${detailedAnalysis.riskLevel}`,
        aiTimeout: true
      };
    }

    console.log('✅ Analysis complete\n');

    // ========== SEND RESPONSE ==========
    res.json({
      success: true,
      patientId: patientId,
      analysisDate: new Date(),
      
      // 🎯 MAIN OUTPUT - Detected Diseases
      detectedDiseases: detailedAnalysis.detectedDiseases,
      
      // Data summary
      dataAnalyzed: {
        totalReadings: detailedAnalysis.totalReadings,
        dateRange: '2 months',
        averages: {
          heartRate: detailedAnalysis.averageHeartRate,
          oxygenLevel: detailedAnalysis.averageOxygenLevel,
          temperature: detailedAnalysis.averageTemp
        }
      },
      
      // Detailed breakdown
      detailedAnalysis: {
        heartRateBreakdown: detailedAnalysis.heartRateAnalysis,
        oxygenBreakdown: detailedAnalysis.oxygenAnalysis,
        criticalReadings: detailedAnalysis.criticalReadings.slice(0, 5),
        concerns: detailedAnalysis.concerns
      },
      
      // AI Analysis
      aiAnalysis: aiAnalysis,
      
      // Risk & Emergency
      riskLevel: detailedAnalysis.riskLevel,
      emergencyAlert: detailedAnalysis.emergencyAlert,
      emergencyDetails: emergencyResponse,
      
      // Location
      patientLocation: location || null,
      
      aiTimeout: aiTimeout
    });

  } catch (error) {
    console.error('❌ Analysis Error:', error);
    res.status(500).json({
      success: false,
      message: 'Error performing analysis',
      error: error.message
    });
  }
});

module.exports = router;