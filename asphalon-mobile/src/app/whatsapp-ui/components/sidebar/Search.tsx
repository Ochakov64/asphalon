import React from 'react';
import { View, TextInput, TouchableOpacity, StyleSheet } from 'react-native';
import { colors } from '../../theme/colors';

type SearchProps = {
  searchLength: number;
  onSearch: (query: string) => void;
  onClear: () => void;
};

export default function Search({ searchLength, onSearch, onClear }: SearchProps) {
  return (
    <View style={styles.container}>
      <View style={styles.inputWrapper}>
        <TextInput
          style={styles.input}
          placeholder="Search chats"
          placeholderTextColor={colors.dark_text_2}
          onChangeText={onSearch}
        />
        {searchLength > 0 && (
          <TouchableOpacity style={styles.clearButton} onPress={onClear}>
            <Text style={styles.clearIcon}>✕</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    backgroundColor: colors.dark_bg_1,
  },
  inputWrapper: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.dark_bg_2,
    borderRadius: 24,
    paddingHorizontal: 14,
  },
  input: {
    flex: 1,
    paddingVertical: 10,
    color: colors.dark_text_1,
    fontSize: 15,
  },
  clearButton: {
    padding: 4,
  },
  clearIcon: {
    fontSize: 18,
    color: colors.dark_text_2,
    fontWeight: 'bold',
  },
});

import { Text } from 'react-native';
