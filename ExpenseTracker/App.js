import React from 'react';
import { ExpensesProvider } from './src/context/ExpensesContext';
import AppContent from './src/components/AppContent';

export default function App() {
  return (
    <ExpensesProvider>
      <AppContent />
    </ExpensesProvider>
  );
}
// app envuelve la aplicacion con expensesProvider. 
//appContentx espera a que carguen los datos y luego muestra un indicador o la navegacion. 
//appConrext sigue siendo hijo de expensesProvider; eso es necesario para que useEexpenses() pueda acceder al contexto.
//AppContent es un componente hijo del Provider, por eso puede usar useExpenses(). Cuando isLoaded sea false, la navegación espera y muestra el indicador; cuando termine la carga, aparece la app.