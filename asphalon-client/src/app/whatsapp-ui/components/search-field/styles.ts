import styled from 'styled-components';

export const SearchWrapper = styled.div`
  display: flex;
  align-items: center;
  height: 49px;
  padding: 7px 10px;
  background-color: ${({ theme }) => theme.sidebar.bg};
`;

export const InputWrapper = styled.div`
  position: relative;
  flex: 1;
  display: flex;
  align-items: center;
`;

export const IconContainer = styled.div<{ $focused?: boolean }>`
  position: absolute;
  left: 12px;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  color: ${({ $focused, theme }) =>
    $focused ? theme.common.tertiaryColor : theme.common.subHeadingColor};
  transition: all 0.3s;

  ${({ $focused }) =>
    $focused &&
    `transform: translateY(-50%) rotate(0deg);`}

  svg {
    width: 18px;
    height: 18px;
  }
`;

export const Input = styled.input`
  width: 100%;
  padding: 7px 10px 7px 50px;
  border-radius: 8px;
  border: none;
  outline: none;
  font-size: 0.9rem;
  background-color: ${({ theme }) => theme.search.inputBg};
  color: ${({ theme }) => theme.common.mainHeadingColor};

  &::placeholder {
    color: ${({ theme }) => theme.common.subHeadingColor};
  }
`;
