// Simple CSV to MongoDB - Only Heart Rate, Temperature & SpO2
// Run: node convertCSV.js

const fs = require('fs');
const csv = require('csv-parser');
const mongoose = require('mongoose');

// MongoDB Connection
mongoose.connect('mongodb://localhost:27017/MediTrack')
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// SIMPLIFIED Vital Schema - Only 3 vitals
const vitalSchema = new mongoose.Schema({
  patientId: {
    type: String,
    required: true
  },
  heartRate: {
    type: Number,
    required: true
  },
  spo2: {
    type: Number,
    required: true
  },
  temperature: {
    type: Number,
    required: true
  },
  timestamp: {
    type: Date,
    default: Date.now
  }
});

const Vital = mongoose.model('Vital', vitalSchema);

// Function to find column (handles different naming styles)
function findColumn(row, possibleNames) {
  for (let name of possibleNames) {
    if (row[name] !== undefined && row[name] !== '') {
      return row[name];
    }
  }
  return null;
}

// Generate realistic SpO2 based on heart rate
function generateSpO2(heartRate) {
  if (heartRate >= 60 && heartRate <= 100) {
    return 95 + Math.floor(Math.random() * 4); // 95-99%
  }
  else if (heartRate > 100) {
    return 88 + Math.floor(Math.random() * 7); // 88-95%
  }
  else {
    return 90 + Math.floor(Math.random() * 8); // 90-98%
  }
}

// Generate 2 MONTHS of data for each patient (ONLY 3 vitals)
function generateWeekData(patientId, baseHeartRate, baseTemp, baseSpO2 = null) {
  const records = [];
  const now = new Date();
  
  // CHANGED: 60 days instead of 7 days
  for (let day = 59; day >= 0; day--) {
    const readingsPerDay = 3; // 3 readings per day
    
    for (let reading = 0; reading < readingsPerDay; reading++) {
      const timestamp = new Date(now);
      timestamp.setDate(timestamp.getDate() - day);
      
      // Set time: 8am, 2pm, 8pm
      const hours = [8, 14, 20][reading];
      timestamp.setHours(hours, 0, 0, 0);
      
      // Add small variations
      const hrVariation = Math.floor(Math.random() * 10) - 5; // ±5
      const tempVariation = (Math.random() * 0.6) - 0.3; // ±0.3
      
      const currentHR = Math.max(40, Math.min(180, baseHeartRate + hrVariation));
      const currentTemp = parseFloat((baseTemp + tempVariation).toFixed(1));
      
      // Use real SpO2 or generate based on heart rate
      let currentSpO2;
      if (baseSpO2) {
        const spo2Variation = Math.floor(Math.random() * 4) - 2; // ±2
        currentSpO2 = Math.max(75, Math.min(100, baseSpO2 + spo2Variation));
      } else {
        currentSpO2 = generateSpO2(currentHR);
      }
      
      records.push({
        patientId: patientId,
        heartRate: currentHR,
        spo2: currentSpO2,
        temperature: currentTemp,
        timestamp: timestamp
      });
    }
  }
  
  return records;
}

// Main function to read CSV and convert
async function convertCSVToMongoDB(csvFilePath) {
  console.log(`📂 Looking for file: ${csvFilePath}\n`);
  
  if (!fs.existsSync(csvFilePath)) {
    console.error('❌ ERROR: CSV file not found!');
    console.log(`Please put "${csvFilePath}" in the Backend folder.\n`);
    process.exit(1);
  }
  
  console.log('✅ File found! Reading CSV...\n');
  
  const allRecords = [];
  let patientCount = 0;
  let firstRow = true;
  
  fs.createReadStream(csvFilePath)
    .pipe(csv())
    .on('data', (row) => {
      // Show columns from first row
      if (firstRow) {
        console.log('📋 CSV Columns found:', Object.keys(row).join(', '));
        console.log('');
        firstRow = false;
      }
      
      // Try to find heart rate column (UPDATED for your CSV)
      const heartRate = findColumn(row, [
        'heart_rate_apache', 'd1_heartrate_max', 'd1_heartrate_min',
        'h1_heartrate_max', 'heart_rate', 'heartrate', 'hr'
      ]);
      
      // Try to find temperature column (UPDATED for your CSV)
      const temp = findColumn(row, [
        'temp_apache', 'd1_temp_max', 'd1_temp_min',
        'temp', 'temperature', 'Temperature'
      ]);
      
      // Try to find SpO2 column (NEW - use real data if available)
      const spo2 = findColumn(row, [
        'd1_spo2_max', 'd1_spo2_min', 'h1_spo2_max',
        'spo2', 'SpO2', 'oxygen'
      ]);
      
      // Only process if heart rate exists
      if (heartRate && !isNaN(heartRate)) {
        patientCount++;
        const patientId = `PAT_${String(patientCount).padStart(3, '0')}`;
        
        // Use real SpO2 if available, otherwise generate
        const baseSpO2 = spo2 && !isNaN(spo2) ? parseInt(spo2) : null;
        
        const weekData = generateWeekData(
          patientId,
          parseInt(heartRate),
          parseFloat(temp) || 36.5, // Default temp if not found
          baseSpO2 // Pass SpO2 to function
        );
        
        allRecords.push(...weekData);
        
        // Show progress every 10 patients
        if (patientCount % 10 === 0) {
          console.log(`✓ Processed ${patientCount} patients...`);
        }
      }
    })
    .on('end', async () => {
      if (allRecords.length === 0) {
        console.error('\n❌ No valid data found in CSV!');
        console.log('\n💡 Make sure your CSV has a "heart_rate" column with numeric values.\n');
        mongoose.connection.close();
        return;
      }
      
      console.log(`\n📊 Summary:`);
      console.log(`   👥 Patients: ${patientCount}`);
      console.log(`   📝 Total Records: ${allRecords.length}`);
      console.log(`   📅 Days per patient: 60 (2 months)`);
      console.log(`   ⏰ Readings per day: 3\n`);
      
      try {
        // Insert into MongoDB
        await Vital.insertMany(allRecords);
        console.log('✅ Data successfully saved to MongoDB!\n');
        
        // Show sample record
        const sample = await Vital.findOne();
        console.log('📝 Sample Record:');
        console.log(`   Patient ID: ${sample.patientId}`);
        console.log(`   Heart Rate: ${sample.heartRate} bpm`);
        console.log(`   SpO2: ${sample.spo2}%`);
        console.log(`   Temperature: ${sample.temperature}°C`);
        console.log(`   Time: ${sample.timestamp}`);
        
        mongoose.connection.close();
        console.log('\n🎉 Done! Your data is ready to use!');
      } catch (error) {
        console.error('\n❌ Error saving to MongoDB:', error.message);
        mongoose.connection.close();
      }
    })
    .on('error', (error) => {
      console.error('❌ Error reading CSV:', error.message);
      mongoose.connection.close();
    });
}

// === CONFIGURATION ===
const csvFilePath = './dataset.csv'; // Change to your CSV filename

console.log('🚀 Starting CSV to MongoDB conversion...\n');
console.log('📌 Only storing: Heart Rate, SpO2, Temperature\n');
console.log('📅 Generating: 2 MONTHS (60 days) of data per patient\n');
convertCSVToMongoDB(csvFilePath);