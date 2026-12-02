import { Stack } from 'expo-router';

// Authenticated area: add business screens here
export default function AppLayout() {
  return <Stack screenOptions={{ headerShown: false }} />;
}
