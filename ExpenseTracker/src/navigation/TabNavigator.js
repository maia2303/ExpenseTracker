import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import Ionicons from '@expo/vector-icons/Ionicons';
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons';
import ExpensesScreen from '../screens/ExpensesScreen';
import NewExpenseModal from '../screens/NewExpenseModal';
import SettingsScreen from '../screens/SettingsScreen';

const Tab = createBottomTabNavigator();

const AZUL = '#2980B9';
const GRIS = '#7F8C8D';

export default function TabNavigator() {
  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: AZUL,
        tabBarInactiveTintColor: GRIS,
        tabBarLabelStyle: { fontSize: 12, fontWeight: '600' },
      }}
    >
      <Tab.Screen
        name="Gastos"
        component={ExpensesScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <MaterialCommunityIcons name="currency-usd" size={size + 2} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="Nuevo gasto"
        component={NewExpenseModal}
        options={{
          // El + va siempre en azul, esté activa o no la pestaña
          tabBarIcon: ({ size }) => (
            <Ionicons name="add" size={size + 6} color={AZUL} />
          ),
        }}
      />
      <Tab.Screen
        name="Configuración"
        component={SettingsScreen}
        options={{
          tabBarIcon: ({ color, size }) => (
            <Ionicons name="settings-outline" size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}