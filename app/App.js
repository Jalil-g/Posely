import { NavigationContainer, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useFonts } from 'expo-font';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import CameraScreen from './src/screens/CameraScreen';
import HomeScreen from './src/screens/HomeScreen';
import { fonts, useTheme } from './src/theme';

const Stack = createNativeStackNavigator();

export default function App() {
  const theme = useTheme();
  // Only the one weight the app uses is bundled.
  const [fontsLoaded, fontError] = useFonts({
    [fonts.sign]: require('@expo-google-fonts/big-shoulders/800ExtraBold/BigShoulders_800ExtraBold.ttf'),
  });
  // If the font fails to load, carry on with the system face rather than block.
  if (!fontsLoaded && !fontError) return null;

  const navTheme = {
    ...DarkTheme,
    colors: { ...DarkTheme.colors, background: theme.booth, primary: theme.accent },
  };

  return (
    <SafeAreaProvider>
      <NavigationContainer theme={navTheme}>
        <Stack.Navigator screenOptions={{ headerShown: false }}>
          <Stack.Screen name="Home" component={HomeScreen} />
          <Stack.Screen
            name="Camera"
            component={CameraScreen}
            options={{ animation: 'slide_from_bottom', contentStyle: { backgroundColor: theme.chrome } }}
          />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
