// app/Screens/Vitals/Vitals.jsx
import React, { useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  StatusBar,
  Dimensions,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  ChevronLeft,
  Heart,
  Thermometer,
  Wind,
  Activity,
  TrendingUp,
} from "lucide-react-native";
import { useRouter } from 'expo-router';
import Footer from "../components/Footer";

const { width } = Dimensions.get("window");

export default function Vitals() {
  const router = useRouter();
  const [currentTime, setCurrentTime] = useState(new Date());
  const [vitals, setVitals] = useState({
    heartRate: 77,
    temperature: 98.6,
    oxygenLevel: 99,
    ecgRating: 98,
  });

  const [heartRateData, setHeartRateData] = useState([
    { time: 0, value: 75 },
    { time: 1, value: 78 },
    { time: 2, value: 76 },
    { time: 3, value: 79 },
    { time: 4, value: 77 },
  ]);

  // Simulate real-time vitals update
  useEffect(() => {
    const interval = setInterval(() => {
      setVitals((prev) => ({
        heartRate: Math.max(
          60,
          Math.min(100, prev.heartRate + (Math.random() - 0.5) * 4)
        ),
        temperature: Math.max(
          97,
          Math.min(99.5, prev.temperature + (Math.random() - 0.5) * 0.1)
        ),
        oxygenLevel: Math.max(
          95,
          Math.min(100, prev.oxygenLevel + (Math.random() - 0.5) * 1)
        ),
        ecgRating: Math.max(
          90,
          Math.min(100, prev.ecgRating + (Math.random() - 0.5) * 2)
        ),
      }));

      // Update heart rate chart data
      setHeartRateData((prev) => {
        const newData = [...prev.slice(-9), { time: prev.length, value: vitals.heartRate }];
        return newData;
      });
    }, 2000);

    return () => clearInterval(interval);
  }, [vitals.heartRate]);

  // Update time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const formatTime = () => {
    return currentTime.toLocaleTimeString("en-US", {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#F8FAFC" />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => router.back()}
        >
          <ChevronLeft size={24} color="#111827" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Live Vitals</Text>
        <View style={styles.placeholder} />
      </View>

      <ScrollView
        style={styles.scrollView}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        {/* ECG Monitor Card */}
        <View style={styles.ecgCard}>
          <View style={styles.ecgHeader}>
            <View style={styles.ecgTitleRow}>
              <Activity size={20} color="#10B981" />
              <Text style={styles.ecgTitle}>ECG Monitor</Text>
            </View>
            <View style={styles.liveIndicator}>
              <View style={styles.liveDot} />
              <Text style={styles.liveText}>Live</Text>
            </View>
          </View>

          {/* ECG Wave Animation */}
          <View style={styles.ecgGraphContainer}>
            <View style={styles.ecgGrid}>
              {[...Array(10)].map((_, i) => (
                <View key={i} style={styles.gridLine} />
              ))}
            </View>
            <View style={styles.ecgWaveContainer}>
              {heartRateData.map((point, index) => {
                const height = ((point.value - 60) / 40) * 100;
                return (
                  <View
                    key={index}
                    style={[
                      styles.ecgBar,
                      {
                        height: `${height}%`,
                        backgroundColor: height > 70 ? "#10B981" : height > 50 ? "#F59E0B" : "#EF4444",
                      },
                    ]}
                  />
                );
              })}
            </View>
          </View>

          {/* Heart Rate Display */}
          <View style={styles.heartRateDisplay}>
            <Heart size={24} color="#EF4444" />
            <Text style={styles.heartRateValue}>{Math.round(vitals.heartRate)}</Text>
            <Text style={styles.heartRateUnit}>BPM</Text>
          </View>
        </View>

        {/* Vital Stats Grid */}
        <View style={styles.statsGrid}>
          {/* Temperature Card */}
          <View style={[styles.statCard, { backgroundColor: "#FEF3C7" }]}>
            <View style={styles.statIconContainer}>
              <Thermometer size={24} color="#F59E0B" />
            </View>
            <Text style={styles.statValue}>{vitals.temperature.toFixed(1)}°</Text>
            <Text style={styles.statLabel}>Temperature</Text>
            <View style={styles.statBadge}>
              <Text style={styles.statBadgeText}>Normal</Text>
            </View>
          </View>

          {/* Oxygen Level Card */}
          <View style={[styles.statCard, { backgroundColor: "#DBEAFE" }]}>
            <View style={styles.statIconContainer}>
              <Wind size={24} color="#3B82F6" />
            </View>
            <View style={styles.oxygenDisplay}>
              <Text style={styles.statValue}>{Math.round(vitals.oxygenLevel)}</Text>
              <Text style={styles.percentSymbol}>%</Text>
            </View>
            <Text style={styles.statLabel}>Oxygen Level</Text>
            <View style={[styles.progressBar, { backgroundColor: "#93C5FD" }]}>
              <View
                style={[
                  styles.progressFill,
                  {
                    width: `${vitals.oxygenLevel}%`,
                    backgroundColor: "#3B82F6",
                  },
                ]}
              />
            </View>
          </View>
        </View>

        {/* ECG Rating Card */}
        <View style={styles.ecgRatingCard}>
          <View style={styles.ecgRatingHeader}>
            <View style={styles.ecgRatingLeft}>
              <Activity size={24} color="#8B5CF6" />
              <View>
                <Text style={styles.ecgRatingTitle}>ECG Rating</Text>
                <Text style={styles.ecgRatingSubtitle}>Heart rhythm analysis</Text>
              </View>
            </View>
            <View style={styles.ecgRatingValue}>
              <Text style={styles.ecgRatingNumber}>{Math.round(vitals.ecgRating)}</Text>
              <Text style={styles.ecgRatingScore}>/100</Text>
            </View>
          </View>

          {/* Rating Bar */}
          <View style={styles.ratingBarContainer}>
            <View style={styles.ratingBar}>
              <View
                style={[
                  styles.ratingBarFill,
                  {
                    width: `${vitals.ecgRating}%`,
                    backgroundColor: vitals.ecgRating > 90 ? "#10B981" : "#F59E0B",
                  },
                ]}
              />
            </View>
            <TrendingUp size={16} color="#10B981" />
          </View>
        </View>

        {/* Status Card */}
        <View style={styles.statusCard}>
          <View style={styles.statusIcon}>
            <Heart size={32} color="#10B981" />
          </View>
          <Text style={styles.statusTitle}>All Vital Normal</Text>
          <Text style={styles.statusSubtitle}>Last updated {formatTime()}</Text>
        </View>
      </ScrollView>

      {/* Footer */}
      <Footer />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#F8FAFC",
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: "#F8FAFC",
    borderBottomWidth: 1,
    borderBottomColor: "#E5E7EB",
  },
  backButton: {
    width: 40,
    height: 40,
    justifyContent: "center",
    alignItems: "center",
  },
  headerTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#111827",
  },
  placeholder: {
    width: 40,
  },
  scrollView: {
    flex: 1,
  },
  ecgCard: {
    backgroundColor: "#1F2937",
    borderRadius: 16,
    padding: 20,
    margin: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 6,
    elevation: 4,
  },
  ecgHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  ecgTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  ecgTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#FFFFFF",
  },
  liveIndicator: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: "#10B981",
  },
  liveText: {
    fontSize: 12,
    fontWeight: "600",
    color: "#10B981",
  },
  ecgGraphContainer: {
    height: 120,
    backgroundColor: "#111827",
    borderRadius: 12,
    padding: 12,
    marginBottom: 16,
    position: "relative",
  },
  ecgGrid: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingHorizontal: 12,
  },
  gridLine: {
    width: 1,
    height: "100%",
    backgroundColor: "#374151",
    opacity: 0.3,
  },
  ecgWaveContainer: {
    flex: 1,
    flexDirection: "row",
    alignItems: "flex-end",
    justifyContent: "space-between",
    gap: 4,
  },
  ecgBar: {
    flex: 1,
    borderRadius: 2,
    minHeight: 4,
  },
  heartRateDisplay: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  heartRateValue: {
    fontSize: 48,
    fontWeight: "bold",
    color: "#FFFFFF",
  },
  heartRateUnit: {
    fontSize: 16,
    fontWeight: "600",
    color: "#9CA3AF",
  },
  statsGrid: {
    flexDirection: "row",
    paddingHorizontal: 16,
    gap: 12,
    marginBottom: 12,
  },
  statCard: {
    flex: 1,
    borderRadius: 16,
    padding: 16,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statIconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: "rgba(255,255,255,0.5)",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statValue: {
    fontSize: 32,
    fontWeight: "bold",
    color: "#111827",
  },
  statLabel: {
    fontSize: 12,
    color: "#6B7280",
    marginTop: 4,
    marginBottom: 8,
  },
  statBadge: {
    backgroundColor: "rgba(255,255,255,0.7)",
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statBadgeText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#10B981",
  },
  oxygenDisplay: {
    flexDirection: "row",
    alignItems: "flex-start",
  },
  percentSymbol: {
    fontSize: 20,
    fontWeight: "600",
    color: "#111827",
    marginLeft: 2,
  },
  progressBar: {
    width: "100%",
    height: 6,
    borderRadius: 3,
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: 3,
  },
  ecgRatingCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 16,
    padding: 20,
    marginHorizontal: 16,
    marginBottom: 12,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  ecgRatingHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 16,
  },
  ecgRatingLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ecgRatingTitle: {
    fontSize: 16,
    fontWeight: "600",
    color: "#111827",
  },
  ecgRatingSubtitle: {
    fontSize: 12,
    color: "#6B7280",
  },
  ecgRatingValue: {
    flexDirection: "row",
    alignItems: "baseline",
  },
  ecgRatingNumber: {
    fontSize: 36,
    fontWeight: "bold",
    color: "#8B5CF6",
  },
  ecgRatingScore: {
    fontSize: 16,
    fontWeight: "600",
    color: "#9CA3AF",
    marginLeft: 2,
  },
  ratingBarContainer: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
  },
  ratingBar: {
    flex: 1,
    height: 12,
    backgroundColor: "#F3F4F6",
    borderRadius: 6,
    overflow: "hidden",
  },
  ratingBarFill: {
    height: "100%",
    borderRadius: 6,
  },
  statusCard: {
    backgroundColor: "#D1FAE5",
    borderRadius: 16,
    padding: 24,
    marginHorizontal: 16,
    marginBottom: 12,
    alignItems: "center",
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
  },
  statusIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: "#FFFFFF",
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 12,
  },
  statusTitle: {
    fontSize: 20,
    fontWeight: "bold",
    color: "#10B981",
    marginBottom: 4,
  },
  statusSubtitle: {
    fontSize: 12,
    color: "#6B7280",
  },
});