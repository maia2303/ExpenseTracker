import { useExpenses } from '../context/ExpensesContext';
import { darkTheme, lightTheme } from '../theme/themes';

// Devuelve la paleta según el switch de Configuración
export function useTheme() {
  const { darkModeEnabled } = useExpenses();
  return darkModeEnabled ? darkTheme : lightTheme;
}