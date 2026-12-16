import React from 'react';
import { Redirect } from 'expo-router';
import { useAuth } from '../src/features/auth/context/AuthContext';

export default function IndexRoute() {
  const { estaAutenticado } = useAuth();

  if (estaAutenticado) {
    return <Redirect href="/(app)" />;
  }

  return <Redirect href="/(auth)/login" />;
}
