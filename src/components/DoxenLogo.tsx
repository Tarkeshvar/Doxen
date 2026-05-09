import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import Svg, { Rect, Path } from 'react-native-svg';
import { Colors, Typography } from '../constants/theme';

interface DoxenLogoProps {
  size?: number;
  showText?: boolean;
  inverted?: boolean;
}

export default function DoxenLogo({ size = 36, showText = false, inverted = false }: DoxenLogoProps) {
  const bg = inverted ? Colors.background : Colors.primary;
  const fg = inverted ? Colors.primary : Colors.background;
  const radius = size * 0.22;

  return (
    <View style={styles.container}>
      <Svg width={size} height={size} viewBox="0 0 100 100">
        <Rect x="0" y="0" width="100" height="100" rx={radius * (100 / size)} fill={bg} />
        <Path
          d="M28 20 L28 80 L52 80 C68 80 78 68 78 50 C78 32 68 20 52 20 Z M40 32 L50 32 C60 32 66 39 66 50 C66 61 60 68 50 68 L40 68 Z"
          fill={fg}
        />
      </Svg>
      {showText && (
        <Text style={[styles.text, { color: Colors.textPrimary, fontSize: size * 0.55 }]}>
          oxen
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  text: {
    fontFamily: Typography.fontBold,
    letterSpacing: -0.5,
  },
});
