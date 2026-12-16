import React from 'react';
import { StatusBar } from 'expo-status-bar';
import { LoginScreen } from '../../src/features/auth/screens/LoginScreen';

export default function LoginRoute() {
  return (
    <>
      <StatusBar style="light" />
      <LoginScreen />
    </>
  );
}
