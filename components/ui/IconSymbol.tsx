// import { Platform } from "react-native";
// import MaterialIcons from "@expo/vector-icons/MaterialIcons";
// import { SFSymbol, SymbolWeight, SymbolView } from "expo-symbols";
// import React from "react";
// import { StyleProp, ViewStyle } from "react-native";

// // Mapping SF Symbols (iOS) to Material Icons (Android/Web)
// const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>["name"]> = {
//   "house.fill": "home",
//   "cart.fill": "shopping-cart",
//   "questionmark.circle.fill": "help-outline",
//   "person.3.fill": "group",
//   "leaf.fill": "eco",
// };

// interface IconSymbolProps {
//   name: keyof typeof ICON_MAP;
//   size?: number;
//   color: string;
//   style?: StyleProp<ViewStyle>;
//   weight?: SymbolWeight;
// }

// // Cross-platform icon component
// export function IconSymbol({ name, size = 28, color, style, weight }: IconSymbolProps) {
//   if (Platform.OS === "ios") {
//     return (
//       <SymbolView
//         name={name as SFSymbol}
//         size={size}
//         color={color}
//         weight={weight}
//         style={style}
//       />
//     );
//   } else {
//     return <MaterialIcons name={ICON_MAP[name]} size={size} color={color} style={style} />;
//   }
// }

import { Platform } from "react-native";
import MaterialIcons from "@expo/vector-icons/MaterialIcons";
import React from "react";
import { StyleProp, ViewStyle } from "react-native";

// Only import expo-symbols on iOS to avoid crash
let SymbolView: any;
let SFSymbol: any;
let SymbolWeight: any;

if (Platform.OS === "ios") {
  const symbols = require("expo-symbols");
  SymbolView = symbols.SymbolView;
  SFSymbol = symbols.SFSymbol;
  SymbolWeight = symbols.SymbolWeight;
}

// Mapping SF Symbols (iOS) to Material Icons (Android/Web)
const ICON_MAP: Record<string, React.ComponentProps<typeof MaterialIcons>["name"]> = {
  "house.fill": "home",
  "cart.fill": "shopping-cart",
  "questionmark.circle.fill": "help-outline",
  "person": "person",
  "leaf.fill": "eco",
};

interface IconSymbolProps {
  name: keyof typeof ICON_MAP;
  size?: number;
  color: string;
  style?: StyleProp<ViewStyle>;
  weight?: typeof SymbolWeight;
}

// Cross-platform icon component
export function IconSymbol({ name, size = 28, color, style, weight }: IconSymbolProps) {
  if (Platform.OS === "ios" && SymbolView) {
    return (
      <SymbolView
        name={name as typeof SFSymbol}
        size={size}
        color={color}
        weight={weight}
        style={style}
      />
    );
  } else {
    return <MaterialIcons name={ICON_MAP[name]} size={size} color={color}/>;
  }
}

