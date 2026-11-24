import React from 'react';
import { createNativeStackNavigator } from '@react-navigation/native-stack';

import ActivePassDetailsScreen from '../screens/ActivePassDetailsScreen';
import AddPointsScreen from '../screens/AddPointsScreen';
import CardDesignScreen from '../screens/CardDesignScreen';
import MyPackagesScreen from '../screens/MyPackagesScreen';
import OnePassPassesScreen from '../screens/OnePassPassesScreen';
import WalletScreen from '../screens/WalletScreen';
import type { WalletStackParamList } from './WalletStackParamList';

const Stack = createNativeStackNavigator<WalletStackParamList>();

export default function WalletNavigator() {
  return (
    <Stack.Navigator
      screenOptions={{
        headerShown: false,
        animation: 'slide_from_right',
      }}
    >
      <Stack.Screen name="WalletHome" component={WalletScreen} />
      <Stack.Screen name="AddPoints" component={AddPointsScreen} />
      <Stack.Screen name="MyPackages" component={MyPackagesScreen} />
      <Stack.Screen name="OnePassPasses" component={OnePassPassesScreen} />
      <Stack.Screen name="ActivePass" component={ActivePassDetailsScreen} />
      <Stack.Screen name="CardDesign" component={CardDesignScreen} />
    </Stack.Navigator>
  );
}
