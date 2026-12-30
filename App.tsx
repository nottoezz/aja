import { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Platform, TouchableOpacity } from 'react-native';
import { useFonts } from 'expo-font';
import { setAudioModeAsync } from 'expo-audio';
import HomeScreen from './src/screens/HomeScreen';
import LetterDetailScreen from './src/screens/LetterDetailScreen';
import SettingsScreen from './src/screens/SettingsScreen';
import SettingsIcon from './src/components/SettingsIcon';
import type { RootStackParamList } from './src/navigation/types';
import { FONTS } from './src/theme';

const Stack = createNativeStackNavigator<RootStackParamList>();

export default function App() {
  // Play songs even when the iPhone's ringer switch is on silent (iOS mutes
  // apps by default), and pause other apps' music while a song plays.
  useEffect(() => {
    setAudioModeAsync({ playsInSilentMode: true, interruptionMode: 'doNotMix' }).catch((error) => {
      if (__DEV__) console.warn('Could not set the audio mode', error);
    });
  }, []);

  const [fontsLoaded] = useFonts({
    [FONTS.regular]: require('./assets/fonts/EduAidSolid.ttf'),
    [FONTS.bold]: require('./assets/fonts/EduAidBold.ttf'),
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerStyle: {
            backgroundColor: '#4A90E2',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
            fontFamily: FONTS.bold,
          },
          headerBackButtonDisplayMode: 'minimal',
        }}
      >
        <Stack.Screen
          name="Home"
          component={HomeScreen}
          options={({ navigation }) => ({
            title: 'Klinkende Klanke',
            headerRight: () => (
              <TouchableOpacity
                onPress={() => navigation.navigate('Settings')}
                accessibilityRole="button"
                accessibilityLabel="Instellings"
                // iOS puts a glass bubble around this: a square with no margin keeps it a circle.
                style={{
                  width: 36,
                  height: 36,
                  alignItems: 'center',
                  justifyContent: 'center',
                  marginRight: Platform.OS === 'ios' ? 0 : 16,
                }}
                hitSlop={8}
              >
                <SettingsIcon size={24} color="#FFFFFF" />
              </TouchableOpacity>
            ),
          })}
        />
        <Stack.Screen
          name="LetterDetail"
          component={LetterDetailScreen}
          options={({ route }) => ({
            title: `Letter ${route.params.letter.toUpperCase()}`,
            // A child tracing or scrolling can swipe back by accident; the back button still works.
            gestureEnabled: false,
          })}
        />
        <Stack.Screen
          name="Settings"
          component={SettingsScreen}
          options={{ title: 'Instellings' }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}
