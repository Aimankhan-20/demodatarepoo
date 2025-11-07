import { View, Text, StyleSheet, TouchableOpacity, Animated } from 'react-native';
import { useRouter } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef } from 'react';

export default function WelcomeScreen() {
  const router = useRouter();
  
  // Animation values
  const titleAnim = useRef(new Animated.Value(0)).current;
  const heartScale = useRef(new Animated.Value(0)).current;
  const heartBeat = useRef(new Animated.Value(1)).current;
  const button1Anim = useRef(new Animated.Value(0)).current;
  const button2Anim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // Title animation with glow effect
    Animated.timing(titleAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();

    // Heart scale in animation
    Animated.spring(heartScale, {
      toValue: 1,
      delay: 300,
      tension: 50,
      friction: 7,
      useNativeDriver: true,
    }).start(() => {
      // Start heartbeat animation
      Animated.loop(
        Animated.sequence([
          Animated.timing(heartBeat, {
            toValue: 1.1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.timing(heartBeat, {
            toValue: 1,
            duration: 400,
            useNativeDriver: true,
          }),
          Animated.delay(200),
        ])
      ).start();
    });

    // Button animations
    Animated.timing(button1Anim, {
      toValue: 1,
      delay: 600,
      duration: 500,
      useNativeDriver: true,
    }).start();

    Animated.timing(button2Anim, {
      toValue: 1,
      delay: 800,
      duration: 500,
      useNativeDriver: true,
    }).start();
  }, []);

  return (
    <View style={styles.container}>
      {/* Main Content */}
      <View style={styles.content}>
        <Animated.Text 
          style={[
            styles.title,
            {
              opacity: titleAnim,
              transform: [{ scale: titleAnim }]
            }
          ]}
        >
          Welcome to Medi Track
        </Animated.Text>
        
        {/* Heart Icon with animation */}
        <Animated.View 
          style={[
            styles.iconContainer,
            {
              transform: [
                { scale: Animated.multiply(heartScale, heartBeat) }
              ]
            }
          ]}
        >
          <Ionicons name="heart" size={120} color="#E53935" />
        </Animated.View>
        
        {/* Buttons with animation */}
        <Animated.View
          style={{
            width: '100%',
            opacity: button1Anim,
            transform: [{ translateY: button1Anim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0]
            })}]
          }}
        >
          <TouchableOpacity 
            style={styles.signInButton}
            onPress={() => router.push('/Screens/SignIn/SignIn')}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>Sign In</Text>
          </TouchableOpacity>
        </Animated.View>
        
        <Animated.View
          style={{
            width: '100%',
            opacity: button2Anim,
            transform: [{ translateY: button2Anim.interpolate({
              inputRange: [0, 1],
              outputRange: [20, 0]
            })}]
          }}
        >
          <TouchableOpacity 
            style={styles.signUpButton}
            onPress={() => router.push('/Screens/SignUp/SignUp')}
            activeOpacity={0.7}
          >
            <Text style={styles.buttonText}>Sign Up</Text>
          </TouchableOpacity>
        </Animated.View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
  },
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 30,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 60,
    textAlign: 'center',
  },
  iconContainer: {
    marginBottom: 80,
  },
  signInButton: {
    backgroundColor: '#5B7FDB',
    width: '100%',
    paddingVertical: 15,
    borderRadius: 25,
    marginBottom: 15,
    alignItems: 'center',
    shadowColor: '#5B7FDB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  signUpButton: {
    backgroundColor: '#5B7FDB',
    width: '100%',
    paddingVertical: 15,
    borderRadius: 25,
    alignItems: 'center',
    shadowColor: '#5B7FDB',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 5,
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});