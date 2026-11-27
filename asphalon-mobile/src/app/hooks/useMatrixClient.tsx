import React, { createContext, useContext } from 'react';
import { MatrixClient } from 'matrix-js-sdk';

interface MatrixClientContextType {
  client: MatrixClient | null;
}

const MatrixClientContext = createContext<MatrixClientContextType>({
  client: null,
});

export const MatrixClientProvider: React.FC<{
  client: MatrixClient | null;
  children: React.ReactNode;
}> = ({ client, children }) => {
  return (
    <MatrixClientContext.Provider value={{ client }}>
      {children}
    </MatrixClientContext.Provider>
  );
};

export const useMatrixClient = (): MatrixClient | null => {
  const context = useContext(MatrixClientContext);
  return context.client;
};

export default MatrixClientContext;
