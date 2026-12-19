import { createContext, useContext, useState } from 'react';

const CityContext = createContext(null);

export function CityProvider({ children }) {
  const [city, setCity] = useState(() => localStorage.getItem('selectedCity') || 'Guwahati');

  const selectCity = (newCity) => {
    localStorage.setItem('selectedCity', newCity);
    setCity(newCity);
  };

  return (
    <CityContext.Provider value={{ city, selectCity }}>
      {children}
    </CityContext.Provider>
  );
}

export function useCity() {
  return useContext(CityContext);
}

