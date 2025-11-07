import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  ActivityIndicator,
  Alert,
  RefreshControl,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import {
  ChevronLeft,
  Brain,
  Activity,
  AlertTriangle,
  CheckCircle,
  Zap,
  TrendingUp,
  Shield,
  Heart,
  XCircle,
} from "lucide-react-native";
import Footer from "../components/Footer";
import AsyncStorage from '@react-native-async-storage/async-storage';

export default function AIHealthScreen() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [analysis, setAnalysis] = useState(null);
  const [patientId, setPatientId] = useState("690acfc9169be13506fa910c");

  const loadLatestAnalysis = async (pid = patientId) => {
    try {
      setLoading(true);
      console.log(`📊 Fetching analysis for patient: ${pid}`);
      
      const response = await fetch(`http://172.20.10.2:5000/api/ai/analyze/${pid}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch analysis');
      }

      const data = await response.json();
      console.log("✅ Analysis loaded:", data);
      
      if (data.success) {
        // Transform backend response
        const transformedAnalysis = {
          analysisDate: data.analysisDate,
          dataPoints: data.dataAnalyzed.totalReadings,
          overallHealthScore: calculateHealthScore(data.riskLevel),
          
          // 🎯 DETECTED DISEASES (Main feature)
          detectedDiseases: data.detectedDiseases || [],
          
          riskLevel: data.riskLevel,
          recommendations: data.aiAnalysis?.recommendations || [],
          alertSent: data.emergencyAlert,
          rawAIResponse: data.aiAnalysis,
          detailedAnalysis: data.detailedAnalysis
        };
        
        setAnalysis(transformedAnalysis);
      }
    } catch (error) {
      console.log("❌ Error loading analysis:", error);
      setAnalysis(null);
    } finally {
      setLoading(false);
    }
  };

  // Calculate health score based on risk level
  const calculateHealthScore = (riskLevel) => {
    const scoreMapping = {
      'LOW': 85,
      'MODERATE': 65,
      'HIGH': 40,
      'CRITICAL': 20
    };
    return scoreMapping[riskLevel] || 70;
  };

  const handleRunAnalysis = async () => {
    try {
      setAnalyzing(true);
      console.log(`🤖 Starting AI analysis for patient: ${patientId}`);
      
      // Get location (optional - add your location logic here)
      const location = {
        latitude: 33.5651,
        longitude: 73.0169
      };

      const response = await fetch(`http://172.20.10.2:5000/api/ai/analyze/${patientId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ location })
      });

      const result = await response.json();
      console.log("✅ Analysis completed:", result);

      if (result.success) {
        // Show detected diseases in alert
        const diseasesFound = result.detectedDiseases?.length || 0;
        const diseaseNames = result.detectedDiseases?.map(d => d.name).join(', ') || 'None';
        
        Alert.alert(
          "✅ Analysis Complete!", 
          diseasesFound > 0 
            ? `Detected ${diseasesFound} condition(s): ${diseaseNames}`
            : "No concerning patterns detected. You're healthy!",
          [{ text: "View Details", onPress: () => loadLatestAnalysis() }]
        );

        // Check for emergency
        if (result.emergencyAlert) {
          Alert.alert(
            "🚨 EMERGENCY ALERT",
            "Critical condition detected! Emergency contacts will be notified with your location.",
            [
              { text: "OK", style: "default" },
              { text: "Call 911", onPress: () => {/* Add emergency call */} }
            ]
          );
        }
      } else {
        throw new Error(result.message || 'Analysis failed');
      }
      
    } catch (error) {
      console.log("❌ Analysis failed:", error);
      
      Alert.alert(
        "❌ Analysis Failed", 
        error.message || "Please check if you have vitals data for the last 2 months."
      );
    } finally {
      setAnalyzing(false);
    }
  };

  const handleChangePatient = () => {
    Alert.prompt(
      "Change Patient ID",
      "Enter patient ID:",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "OK",
          onPress: async (text) => {
            if (text) {
              setPatientId(text);
              await AsyncStorage.setItem('patientId', text);
              loadLatestAnalysis(text);
            }
          }
        }
      ],
      'plain-text',
      patientId
    );
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLatestAnalysis();
    setRefreshing(false);
  };

  // Get severity color
  const getSeverityColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case "low": return "#10B981";
      case "moderate": return "#F59E0B";
      case "high": return "#EF4444";
      case "critical": return "#DC2626";
      default: return "#6B7280";
    }
  };

  const getSeverityBgColor = (severity) => {
    switch (severity?.toLowerCase()) {
      case "low": return "#D1FAE5";
      case "moderate": return "#FEF3C7";
      case "high": return "#FEE2E2";
      case "critical": return "#FEE2E2";
      default: return "#F3F4F6";
    }
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#8B5CF6" />
          <Text style={styles.loadingText}>Loading AI Health Analysis...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backButton} onPress={() => router.back()}>
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>AI Health Assistant</Text>
        <TouchableOpacity onPress={handleChangePatient}>
          <Text style={styles.patientIdText}>{patientId.slice(0, 8)}...</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={{ paddingBottom: 120 }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* AI Hero Card */}
        <View style={styles.heroCard}>
          <View style={styles.aiIconLarge}>
            <Brain size={40} color="#FFFFFF" />
          </View>
          <Text style={styles.heroTitle}>AI-Powered Health Analysis</Text>
          <Text style={styles.heroSubtitle}>
            Gemini AI analyzes your last 2 months vitals to detect heart disease risks
          </Text>
        </View>

        {/* Action Button */}
        <View style={styles.actionSection}>
          <TouchableOpacity
            style={[styles.analyzeButton, analyzing && styles.buttonDisabled]}
            onPress={handleRunAnalysis}
            disabled={analyzing}
          >
            {analyzing ? (
              <>
                <ActivityIndicator color="#FFFFFF" size="small" />
                <Text style={styles.buttonText}>Analyzing with AI...</Text>
              </>
            ) : (
              <>
                <Zap size={20} color="#FFFFFF" />
                <Text style={styles.buttonText}>Run AI Risk Analysis</Text>
              </>
            )}
          </TouchableOpacity>

          <Text style={styles.analyzeNote}>
            {analysis 
              ? `Last analyzed: ${new Date(analysis.analysisDate).toLocaleDateString()}`
              : "Click above to run your first AI analysis"}
          </Text>
        </View>

        {/* Analysis Results */}
        {analysis ? (
          <>
            {/* Overall Health Score */}
            <View style={styles.scoreCard}>
              <View style={styles.scoreHeader}>
                <Shield size={24} color="#8B5CF6" />
                <Text style={styles.scoreTitle}>Overall Health Score</Text>
              </View>
              <View style={[
                styles.scoreCircle,
                { borderColor: getSeverityColor(analysis.riskLevel) }
              ]}>
                <Text style={[
                  styles.scoreValue,
                  { color: getSeverityColor(analysis.riskLevel) }
                ]}>
                  {analysis.overallHealthScore}
                </Text>
                <Text style={styles.scoreMax}>/ 100</Text>
              </View>
              <Text style={styles.scoreDescription}>
                Risk Level: {analysis.riskLevel}
              </Text>
            </View>

            {/* 🎯 DETECTED DISEASES - Main Feature */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                🎯 Detected Heart Conditions
              </Text>
              
              {analysis.detectedDiseases && analysis.detectedDiseases.length > 0 ? (
                analysis.detectedDiseases.map((disease, index) => (
                  <View 
                    key={index} 
                    style={[
                      styles.diseaseCard,
                      { 
                        backgroundColor: getSeverityBgColor(disease.severity),
                        borderLeftWidth: 4,
                        borderLeftColor: getSeverityColor(disease.severity)
                      }
                    ]}
                  >
                    {/* Disease Header */}
                    <View style={styles.diseaseHeader}>
                      <View style={styles.diseaseTitleRow}>
                        <Text style={styles.diseaseIcon}>{disease.icon}</Text>
                        <Text style={styles.diseaseName}>{disease.name}</Text>
                      </View>
                      <View style={[
                        styles.severityBadge,
                        { backgroundColor: getSeverityColor(disease.severity) }
                      ]}>
                        <Text style={styles.severityText}>
                          {disease.severity}
                        </Text>
                      </View>
                    </View>

                    {/* Disease Stats */}
                    <View style={styles.diseaseStats}>
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>{disease.percentage}%</Text>
                        <Text style={styles.statLabel}>Affected</Text>
                      </View>
                      <View style={styles.statItem}>
                        <Text style={styles.statValue}>{disease.affectedReadings}</Text>
                        <Text style={styles.statLabel}>Readings</Text>
                      </View>
                    </View>

                    {/* Disease Description */}
                    <Text style={styles.diseaseDescription}>
                      {disease.description}
                    </Text>
                  </View>
                ))
              ) : (
                <View style={styles.noDiseaseCard}>
                  <CheckCircle size={48} color="#10B981" />
                  <Text style={styles.noDiseaseTitle}>All Clear! ✨</Text>
                  <Text style={styles.noDiseaseText}>
                    No heart disease patterns detected in your vitals. Keep up the healthy lifestyle!
                  </Text>
                </View>
              )}
            </View>

            {/* AI Key Findings */}
            {analysis.rawAIResponse?.keyFindings && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>🔍 Key Findings</Text>
                {analysis.rawAIResponse.keyFindings.map((finding, index) => (
                  <View key={index} style={styles.findingCard}>
                    <Text style={styles.findingText}>• {finding}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Recommendations */}
            {analysis.recommendations && analysis.recommendations.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>💡 AI Recommendations</Text>
                {analysis.recommendations.map((rec, index) => (
                  <View key={index} style={styles.recommendationCard}>
                    <View style={styles.recommendationNumber}>
                      <Text style={styles.recommendationNumberText}>
                        {index + 1}
                      </Text>
                    </View>
                    <Text style={styles.recommendationText}>{rec}</Text>
                  </View>
                ))}
              </View>
            )}

            {/* Metadata */}
            <View style={styles.metadataCard}>
              <View style={styles.metadataRow}>
                <Activity size={16} color="#6B7280" />
                <Text style={styles.metadataText}>
                  Data Points: {analysis.dataPoints || "N/A"}
                </Text>
              </View>
              <View style={styles.metadataRow}>
                <TrendingUp size={16} color="#6B7280" />
                <Text style={styles.metadataText}>
                  Analyzed: {new Date(analysis.analysisDate).toLocaleString()}
                </Text>
              </View>
              <View style={styles.metadataRow}>
                <Brain size={16} color="#8B5CF6" />
                <Text style={styles.metadataText}>
                  Powered by: Google Gemini AI
                </Text>
              </View>
              {analysis.alertSent && (
                <View style={styles.alertBadge}>
                  <AlertTriangle size={16} color="#EF4444" />
                  <Text style={styles.alertText}>Emergency Alert Sent 🚨</Text>
                </View>
              )}
            </View>
          </>
        ) : (
          /* Empty State */
          <View style={styles.emptyState}>
            <Brain size={64} color="#D1D5DB" />
            <Text style={styles.emptyTitle}>No Analysis Yet</Text>
            <Text style={styles.emptyText}>
              Run your first AI analysis to detect heart disease risks using Google Gemini
            </Text>
            <Text style={styles.emptyNote}>
              💡 Make sure you have vitals data for the last 2 months
            </Text>
          </View>
        )}
      </ScrollView>

      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F8FAFC" },
  loadingContainer: { flex: 1, justifyContent: "center", alignItems: "center" },
  loadingText: { marginTop: 16, fontSize: 16, color: "#6B7280" },
  
  // Header
  header: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    paddingHorizontal: 16, 
    paddingVertical: 12,
    backgroundColor: "#FFFFFF",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: { width: 40, height: 40, justifyContent: "center", alignItems: "center" },
  headerTitle: { fontSize: 20, fontWeight: "bold", color: "#111827" },
  patientIdText: { fontSize: 12, color: "#8B5CF6", fontWeight: "600" },
  
  scrollView: { flex: 1 },
  
  // Hero Card
  heroCard: { 
    backgroundColor: "#8B5CF6", 
    borderRadius: 16, 
    padding: 24, 
    margin: 16, 
    alignItems: "center",
    shadowColor: "#8B5CF6",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
  },
  aiIconLarge: { 
    width: 80, 
    height: 80, 
    borderRadius: 40, 
    backgroundColor: "rgba(255,255,255,0.2)", 
    justifyContent: "center", 
    alignItems: "center", 
    marginBottom: 16 
  },
  heroTitle: { fontSize: 24, fontWeight: "bold", color: "#FFFFFF", marginBottom: 8 },
  heroSubtitle: { fontSize: 14, color: "#E9D5FF", textAlign: "center", lineHeight: 20 },
  
  // Action Section
  actionSection: { paddingHorizontal: 16, marginBottom: 16 },
  analyzeButton: { 
    flexDirection: "row", 
    alignItems: "center", 
    justifyContent: "center", 
    backgroundColor: "#10B981", 
    paddingVertical: 16, 
    borderRadius: 12, 
    gap: 8,
    shadowColor: "#10B981",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonText: { color: "#FFFFFF", fontSize: 16, fontWeight: "bold" },
  analyzeNote: { fontSize: 12, color: "#6B7280", textAlign: "center", marginTop: 8 },
  
  // Score Card
  scoreCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 16,
    marginBottom: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  scoreHeader: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 20 },
  scoreTitle: { fontSize: 18, fontWeight: "600", color: "#111827" },
  scoreCircle: {
    width: 140,
    height: 140,
    borderRadius: 70,
    backgroundColor: "#F3F4F6",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 16,
    borderWidth: 8,
  },
  scoreValue: { fontSize: 48, fontWeight: "bold" },
  scoreMax: { fontSize: 18, color: "#6B7280", marginTop: -8 },
  scoreDescription: { fontSize: 16, fontWeight: "600", color: "#111827" },
  
  // Section
  section: { paddingHorizontal: 16, marginBottom: 16 },
  sectionTitle: { fontSize: 18, fontWeight: "bold", color: "#111827", marginBottom: 12 },
  
  // 🎯 DISEASE CARD (Main Feature)
  diseaseCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  diseaseHeader: { 
    flexDirection: "row", 
    justifyContent: "space-between", 
    alignItems: "center", 
    marginBottom: 12 
  },
  diseaseTitleRow: { flexDirection: "row", alignItems: "center", gap: 8, flex: 1 },
  diseaseIcon: { fontSize: 24 },
  diseaseName: { fontSize: 16, fontWeight: "700", color: "#111827", flex: 1 },
  severityBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  severityText: { color: "#FFFFFF", fontSize: 12, fontWeight: "bold" },
  diseaseStats: {
    flexDirection: "row",
    gap: 16,
    marginBottom: 12,
  },
  statItem: { alignItems: "center" },
  statValue: { fontSize: 24, fontWeight: "bold", color: "#111827" },
  statLabel: { fontSize: 12, color: "#6B7280", marginTop: 2 },
  diseaseDescription: { fontSize: 14, color: "#374151", lineHeight: 20 },
  
  // No Disease Card
  noDiseaseCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 24,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 3,
  },
  noDiseaseTitle: { fontSize: 20, fontWeight: "bold", color: "#10B981", marginTop: 12 },
  noDiseaseText: { fontSize: 14, color: "#6B7280", textAlign: "center", marginTop: 8, lineHeight: 20 },
  
  // Findings
  findingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 12,
    marginBottom: 8,
    borderLeftWidth: 3,
    borderLeftColor: "#8B5CF6",
  },
  findingText: { fontSize: 14, color: "#374151", lineHeight: 20 },
  
  // Recommendations
  recommendationCard: {
    flexDirection: "row",
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  recommendationNumber: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: "#8B5CF6",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 12,
  },
  recommendationNumberText: { color: "#FFFFFF", fontSize: 14, fontWeight: "bold" },
  recommendationText: { flex: 1, fontSize: 14, color: "#374151", lineHeight: 20 },
  
  // Metadata
  metadataCard: {
    backgroundColor: "#F9FAFB",
    borderRadius: 12,
    padding: 16,
    marginHorizontal: 16,
    marginBottom: 16,
  },
  metadataRow: { flexDirection: "row", alignItems: "center", gap: 8, marginBottom: 8 },
  metadataText: { fontSize: 14, color: "#6B7280" },
  alertBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#FEE2E2",
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    marginTop: 8,
  },
  alertText: { fontSize: 14, fontWeight: "600", color: "#EF4444" },
  
  // Empty State
  emptyState: { alignItems: "center", paddingVertical: 48, paddingHorizontal: 32 },
  emptyTitle: { fontSize: 20, fontWeight: "bold", color: "#111827", marginTop: 16 },
  emptyText: { fontSize: 14, color: "#6B7280", textAlign: "center", marginTop: 8, lineHeight: 20 },
  emptyNote: { fontSize: 12, color: "#8B5CF6", textAlign: "center", marginTop: 12, fontStyle: "italic" },
});