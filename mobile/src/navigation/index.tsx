import React from 'react';
import { NavigationContainer, DefaultTheme, DarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { View } from 'react-native';
import { Home, LayoutGrid, ClipboardList, Wrench, UserRound, ShoppingBag } from 'lucide-react-native';

import { useApp } from '../context/AppContext';
import { fonts } from '../theme';

import HomeScreen from '../screens/HomeScreen';
import CatalogScreen from '../screens/CatalogScreen';
import ProductScreen from '../screens/ProductScreen';
import CartScreen from '../screens/CartScreen';
import CheckoutScreen from '../screens/CheckoutScreen';
import OrdersScreen from '../screens/OrdersScreen';
import OrderDetailScreen from '../screens/OrderDetailScreen';
import ServiceScreen from '../screens/ServiceScreen';
import ServiceNewScreen from '../screens/ServiceNewScreen';
import ProfileScreen from '../screens/ProfileScreen';
import NotificationsScreen from '../screens/NotificationsScreen';
import AddressFormScreen from '../screens/AddressFormScreen';
import LoginScreen from '../screens/LoginScreen';
import RegisterScreen from '../screens/RegisterScreen';
import WelcomeScreen from '../screens/WelcomeScreen';

export type RootStack = {
  Welcome: undefined;
  Login: { role?: 'dealer' } | undefined;
  Register: { role?: 'dealer' } | undefined;
  Tabs: undefined;
  Product: { id: string };
  Cart: undefined;
  Checkout: undefined;
  OrderDetail: { id: string };
  ServiceNew: { productId?: string } | undefined;
  Notifications: undefined;
  AddressForm: { edit?: any } | undefined;
};

const Stack = createNativeStackNavigator<RootStack>();
const Tab = createBottomTabNavigator();

const icons = {
  Home,
  Shop: LayoutGrid,
  Orders: ClipboardList,
  Service: Wrench,
  Profile: UserRound,
};

function Tabs() {
  const { theme, cartCount, user } = useApp();
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: theme.copper,
        tabBarInactiveTintColor: theme.muted,
        tabBarStyle: {
          height: 68,
          paddingBottom: 10,
          paddingTop: 8,
          backgroundColor: theme.tabBar,
          borderTopColor: theme.line,
          borderTopWidth: 1,
        },
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 10.5, letterSpacing: 0.2 },
        tabBarIcon: ({ color, focused }) => {
          const Icon = icons[route.name as keyof typeof icons] || Home;
          return (
            <View style={{ alignItems: 'center' }}>
              <Icon size={20} color={color} strokeWidth={focused ? 2.2 : 1.8} />
              {route.name === 'Shop' && cartCount > 0 ? (
                <View style={{
                  position: 'absolute', top: -4, right: -8, width: 6, height: 6, borderRadius: 3,
                  backgroundColor: theme.copper,
                }} />
              ) : null}
            </View>
          );
        },
      })}
    >
      <Tab.Screen name="Home" component={HomeScreen} options={{ title: user?.role === 'dealer' ? 'Wholesale' : 'Home' }} />
      <Tab.Screen name="Shop" component={CatalogScreen} />
      <Tab.Screen name="Orders" component={OrdersScreen} />
      <Tab.Screen name="Service" component={ServiceScreen} />
      <Tab.Screen name="Profile" component={ProfileScreen} />
    </Tab.Navigator>
  );
}

export default function Navigation() {
  const { theme, mode, user, ready } = useApp();

  const navTheme = {
    ...(mode === 'dark' ? DarkTheme : DefaultTheme),
    colors: {
      ...(mode === 'dark' ? DarkTheme.colors : DefaultTheme.colors),
      background: theme.bg,
      card: theme.surface,
      text: theme.ink,
      primary: theme.copper,
      border: theme.line,
    },
  };

  if (!ready) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;

  return (
    <NavigationContainer theme={navTheme}>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
          animation: 'slide_from_right',
        }}
      >
        {!user ? (
          <Stack.Screen name="Welcome" component={WelcomeScreen} options={{ animation: 'fade' }} />
        ) : null}
        <Stack.Screen name="Tabs" component={Tabs} options={{ animation: 'fade' }} />
        <Stack.Screen name="Product" component={ProductScreen} />
        <Stack.Screen name="Cart" component={CartScreen} />
        <Stack.Screen name="Checkout" component={CheckoutScreen} />
        <Stack.Screen name="OrderDetail" component={OrderDetailScreen} />
        <Stack.Screen name="ServiceNew" component={ServiceNewScreen} />
        <Stack.Screen name="Notifications" component={NotificationsScreen} />
        <Stack.Screen name="AddressForm" component={AddressFormScreen} />
        <Stack.Screen name="Login" component={LoginScreen} options={{ presentation: 'modal' }} />
        <Stack.Screen name="Register" component={RegisterScreen} options={{ presentation: 'modal' }} />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

export const go = (navigation: any, screen: string, params?: object) => navigation.navigate(screen, params);
export const TAB_ICONS = { Home, LayoutGrid, ClipboardList, Wrench, UserRound, ShoppingBag };
