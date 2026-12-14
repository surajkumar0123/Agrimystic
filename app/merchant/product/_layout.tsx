import { Stack } from "expo-router";

export default function ProductLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: false, // hide headers for all screens in this folder
      }}
    />
  );
}
