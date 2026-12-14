import { Tabs } from "expo-router";
import React from "react";
import { Text } from "react-native";
import { HapticTab } from "@/components/HapticTab";
import { IconSymbol } from "@/components/ui/IconSymbol";
import Icon from "@expo/vector-icons/MaterialIcons";

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarStyle: {
          backgroundColor: "#C5E8CA",
          borderTopLeftRadius: 20,
          borderTopRightRadius: 20,
          overflow: "hidden",
          position: "absolute",
          left: 0,
          right: 0,
          bottom: 0,
          height: 70,
          borderTopWidth: 0,
        },
        headerShown: false,
        tabBarButton: HapticTab,
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          tabBarIcon: ({ focused }) => (
            <IconSymbol
              size={28}
              name="house.fill"
              color={focused ? "#1A9317" : "#6B86B340"}
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? "#1A9317" : "rgba(43, 103, 71, 0.5)", fontSize: 11 }}>
              Home
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="shop"
        options={{
          tabBarIcon: ({ focused }) => (
            <IconSymbol
              size={28}
              name="cart.fill"
              color={focused ? "#1A9317" : "#6B86B340"}
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? "#1A9317" : "rgba(43, 103, 71, 0.5)", fontSize: 11 }}>
              Shop
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="help"
        options={{
          tabBarIcon: ({ focused }) => (
            <IconSymbol
              size={28}
              name="questionmark.circle.fill"
              color={focused ? "#1A9317" : "#6B86B340"}
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? "#1A9317" : "rgba(43, 103, 71, 0.5)", fontSize: 11 }}>
              Help
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="crop"
        options={{
          tabBarIcon: ({ focused }) => (
            <IconSymbol
              size={28}
              name="leaf.fill"
              color={focused ? "#1A9317" : "#6B86B340"}
            />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? "#1A9317" : "rgba(43, 103, 71, 0.5)", fontSize: 11 }}>
            Crop
            </Text>
          ),
        }}
      />
      <Tabs.Screen
        name="community"
        options={{
          tabBarIcon: ({ focused }) => (
            <Icon name="groups" size={28} color={focused ? "#1A9317" : "#6B86B340"} />
          ),
          tabBarLabel: ({ focused }) => (
            <Text style={{ color: focused ? "#1A9317" : "rgba(43, 103, 71, 0.5)", fontSize: 11 }}>
              Community
            </Text>
          ),
        }}
      />
    </Tabs>
  );
}
