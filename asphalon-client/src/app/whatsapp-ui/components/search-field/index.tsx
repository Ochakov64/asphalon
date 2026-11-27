import React, { useState } from 'react';
import { SearchWrapper, InputWrapper, IconContainer, Input } from './styles';
import Icon from '../icons';

type SearchFieldProps = {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
};

export default function SearchField({
  value,
  onChange,
  placeholder = 'Search or start a new chat',
}: SearchFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <SearchWrapper>
      <InputWrapper>
        <IconContainer $focused={focused}>
          {focused ? (
            <Icon id="back" />
          ) : (
            <Icon id="search" />
          )}
        </IconContainer>
        <Input
          type="text"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
        />
      </InputWrapper>
    </SearchWrapper>
  );
}
